import asyncio
from datetime import datetime, timezone
from unittest import mock

from planning.tests import TestCase
from planning.history.assignments import AssignmentsHistoryService
from superdesk import get_resource_service
from superdesk.eve_async.service import AsyncBaseService
from superdesk.flask import g
from bson import ObjectId
from planning.types.unified import UnifiedPlanningResource
from planning.planning_notifications import PlanningNotifications
from planning.utils import get_first_event_item_for_planning_id
from icalendar import Calendar


class AssignmentsTestCase(TestCase):
    users = [{"_id": ObjectId(), "username": "u1", "user_type": "administrator"}, {"_id": ObjectId(), "username": "u2"}]
    desks = [{"_id": ObjectId(), "name": "desk1", "members": [{"user": users[0]["_id"]}]}]
    stages = [{"_id": ObjectId(), "name": "working stage", "desk": desks[0]["_id"]}]

    auth = [
        {"_id": ObjectId(), "user": users[0]["_id"]},
        {"_id": ObjectId(), "user": users[1]["_id"]},
    ]

    archive_item = {
        "_id": "item1",
        "guid": "item1",
        "event_id": "abcd123",
        "type": "text",
        "headline": "test headline",
        "slugline": "test slugline",
        "task": {"desk": desks[0]["_id"], "stage": stages[0]["_id"], "user": users[0]["_id"]},
        "assignment_id": ObjectId("5b20652a1d41c812e24aa49e"),
        "state": "in_progress",
        "version": 1,
    }

    assignment_item = {
        "_id": ObjectId("5b20652a1d41c812e24aa49e"),
        "guid": "as1",
        "planning_item": "plan1",
        "coverage_item": "cov1",
        "assigned_to": {
            "state": "in_progress",
            "user": users[0]["_id"],
            "desk": desks[0]["_id"],
        },
        "lock_user": users[0]["_id"],
        "lock_session": auth[0]["_id"],
        "lock_action": "remove_assignment",
    }

    planning_item = {
        "_id": "plan1",
        "guid": "plan1",
        "planning_date": "2032-07-03T14:00:00+0000",
        "coverages": [
            {
                "coverage_id": "cov1",
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {"g2_content_type": "text"},
            }
        ],
        "lock_user": users[0]["_id"],
        "lock_session": auth[0]["_id"],
        "lock_action": "remove_assignment",
    }

    delivery_item = {
        "_id": "del1",
        "planning_id": "plan1",
        "coverage_id": "cov1",
        "assignment_id": ObjectId("5b20652a1d41c812e24aa49e"),
        "item_id": "item1",
    }

    async def asyncSetUp(self):
        await super().asyncSetUp()
        self.app.data.insert("users", self.users)
        self.app.data.insert("desks", self.desks)
        self.app.data.insert("stages", self.stages)
        self.app.data.insert("auth", self.auth)
        self.app.data.insert("archive", [self.archive_item])
        self.app.data.insert("assignments", [self.assignment_item])
        await self.app.data.insert_async("planning", [self.planning_item])
        self.app.data.insert("delivery", [self.delivery_item])

        g.user = self.users[0]
        g.auth = self.auth[0]

    async def test_planning_notification_suppression_is_task_local(self):
        assignment_service = get_resource_service("assignments")
        post_started = asyncio.Event()
        continue_post = asyncio.Event()
        parent_assignment = {"_id": "parent-assignment"}
        unrelated_assignment = {"_id": "unrelated-assignment"}

        async def post_assignments(docs):
            post_started.set()
            await continue_post.wait()
            await assignment_service.on_created_async([parent_assignment])
            return []

        with (
            mock.patch.object(assignment_service, "post_async", side_effect=post_assignments),
            mock.patch.object(
                assignment_service, "_send_assignment_creation_notification", new_callable=mock.AsyncMock
            ) as send_creation_notification,
            mock.patch.object(
                assignment_service, "_update_planning_coverages_from_assignment", new_callable=mock.AsyncMock
            ),
            mock.patch.object(AssignmentsHistoryService, "on_item_created", new_callable=mock.AsyncMock),
        ):
            post_task = asyncio.create_task(assignment_service.post_from_planning([]))
            try:
                await post_started.wait()
                await assignment_service.on_created_async([unrelated_assignment])
                send_creation_notification.assert_awaited_once_with(unrelated_assignment)
            finally:
                continue_post.set()
                await post_task

            send_creation_notification.assert_awaited_once_with(unrelated_assignment)

    async def test_system_update_does_not_clear_parent_notification_suppression(self):
        assignment_service = get_resource_service("assignments")
        post_started = asyncio.Event()
        continue_post = asyncio.Event()
        parent_assignment = {"_id": "parent-assignment"}

        async def post_assignments(docs):
            post_started.set()
            await continue_post.wait()
            await assignment_service.on_created_async([parent_assignment])
            return []

        with (
            mock.patch.object(assignment_service, "post_async", side_effect=post_assignments),
            mock.patch.object(
                assignment_service, "_send_assignment_creation_notification", new_callable=mock.AsyncMock
            ) as send_creation_notification,
            mock.patch.object(
                assignment_service, "_update_planning_coverages_from_assignment", new_callable=mock.AsyncMock
            ),
            mock.patch.object(AssignmentsHistoryService, "on_item_created", new_callable=mock.AsyncMock),
            mock.patch.object(AsyncBaseService, "system_update_async", new_callable=mock.AsyncMock, return_value={}),
        ):
            post_task = asyncio.create_task(assignment_service.post_from_planning([]))
            try:
                await post_started.wait()
                await assignment_service.system_update_async("assignment-id", {}, {}, skip_planning_sync=False)
            finally:
                continue_post.set()
                await post_task

            send_creation_notification.assert_not_awaited()

    async def test_system_update_suppresses_activation_notification_when_parent_owns_sync(self):
        assignment_service = get_resource_service("assignments")
        updates = {"assigned_to": {"state": "assigned"}}
        original = {"assigned_to": {"state": "draft"}}

        with (
            mock.patch.object(
                assignment_service, "_send_assignment_creation_notification", new_callable=mock.AsyncMock
            ) as send_creation_notification,
            mock.patch.object(
                AssignmentsHistoryService, "on_item_add_to_workflow", new_callable=mock.AsyncMock
            ) as add_to_workflow,
            mock.patch.object(AsyncBaseService, "system_update_async", new_callable=mock.AsyncMock, return_value={}),
        ):
            await assignment_service.system_update_async("assignment-id", updates, original, skip_planning_sync=True)
            send_creation_notification.assert_not_awaited()
            add_to_workflow.assert_awaited_once_with(updates, original)

            await assignment_service.system_update_async("assignment-id", updates, original, skip_planning_sync=False)
            send_creation_notification.assert_awaited_once_with({**original, **updates})
            self.assertEqual(add_to_workflow.await_count, 2)

    async def test_delivery_record_deleted(self):
        delivery_service = get_resource_service("delivery")
        assignment_service = get_resource_service("assignments")

        self.assertIsNotNone(await delivery_service.find_one_async(req=None, item_id="item1"))
        await assignment_service.delete_action_async(lookup={"_id": ObjectId("5b20652a1d41c812e24aa49e")})
        self.assertIsNone(delivery_service.find_one(req=None, item_id="item1"))

    async def test_get_archive_links_for_assignments_excludes_body(self):
        assignment_service = get_resource_service("assignments")
        cursor = await assignment_service.get_archive_links_for_assignments([self.assignment_item["_id"]])

        # Test that aggregations were not generated
        self.assertNotIn("aggregations", cursor.hits)

        # Test that the item only contains the expected fields
        self.assertEqual(await cursor.count(), 1)
        item = await cursor.next()
        self.assertEqual(
            item,
            {
                "_id": self.archive_item["guid"],
                "guid": self.archive_item["guid"],
                "_type": "archive",
                "event_id": self.archive_item["event_id"],
                "assignment_id": self.assignment_item["_id"],
            },
        )

    async def test_get_first_event_item_for_event_with_direct_coverage(self):
        event = (
            await UnifiedPlanningResource.get_service().create(
                [
                    {
                        "type": "event",
                        "dates": {
                            "start": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                            "end": datetime(2032, 7, 3, 15, tzinfo=timezone.utc),
                        },
                        "coverages": [
                            {
                                "coverage_id": "event-coverage",
                                "news_coverage_status": {
                                    "qcode": "ncostat:int",
                                    "name": "Coverage intended",
                                    "label": "Planned",
                                },
                                "planning": {
                                    "scheduled": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                                    "slugline": "event coverage",
                                },
                            }
                        ],
                    }
                ]
            )
        )[0]

        event_item = await get_first_event_item_for_planning_id(event.id, "primary")

        self.assertEqual(event_item["_id"], event.id)
        self.assertEqual(event_item["type"], "event")

        with mock.patch("planning.assignments.assignments.push_notification") as push_notification:
            await get_resource_service("assignments").notify(
                "assignments:updated",
                {
                    "_id": ObjectId(),
                    "planning_item": event.id,
                    "assigned_to": {"state": "assigned"},
                },
                {},
            )

        self.assertEqual(push_notification.call_args.kwargs["planning_type"], "event")

    async def test_event_metadata_update_notifies_direct_event_coverages(self):
        event = (
            await UnifiedPlanningResource.get_service().create(
                [
                    {
                        "type": "event",
                        "dates": {
                            "start": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                            "end": datetime(2032, 7, 3, 15, tzinfo=timezone.utc),
                        },
                        "coverages": [
                            {
                                "coverage_id": "event-coverage",
                                "news_coverage_status": {
                                    "qcode": "ncostat:int",
                                    "name": "Coverage intended",
                                    "label": "Planned",
                                },
                                "planning": {
                                    "scheduled": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                                    "slugline": "event coverage",
                                    "g2_content_type": "text",
                                },
                                "assigned_to": {"state": "assigned"},
                            }
                        ],
                    }
                ]
            )
        )[0]

        with (
            mock.patch(
                "planning.assignments.assignments.PlanningNotifications.notify_assignment",
                new_callable=mock.AsyncMock,
            ) as notify_assignment,
        ):
            await get_resource_service("assignments").on_events_updated(
                {"location": [{"name": "Updated location"}]},
                event,
            )

        notify_assignment.assert_awaited_once()
        self.assertEqual(notify_assignment.await_args.kwargs["slugline"], "event coverage")

    async def test_event_coverage_is_synced_before_assignment_update_notification(self):
        planning_service = UnifiedPlanningResource.get_service()
        event = (
            await planning_service.create(
                [
                    {
                        "type": "event",
                        "dates": {
                            "start": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                            "end": datetime(2032, 7, 3, 15, tzinfo=timezone.utc),
                        },
                        "coverages": [
                            {
                                "coverage_id": "event-coverage",
                                "workflow_status": "active",
                                "news_coverage_status": {
                                    "qcode": "ncostat:int",
                                    "name": "Coverage intended",
                                    "label": "Planned",
                                },
                                "planning": {
                                    "scheduled": datetime(2032, 7, 3, 14, tzinfo=timezone.utc),
                                    "slugline": "event coverage",
                                },
                                "assigned_to": {
                                    "desk": self.desks[0]["_id"],
                                    "user": self.users[0]["_id"],
                                },
                            }
                        ],
                    }
                ]
            )
        )[0]
        assignment_id = event.coverages[0].assigned_to.assignment_id
        assignment_service = get_resource_service("assignments")
        notify = assignment_service.notify

        async def check_coverage_before_notification(*args, **kwargs):
            updated_event = await planning_service.find_by_id_raw(event.id)
            assigned_to = updated_event["coverages"][0]["assigned_to"]
            self.assertEqual(assigned_to["user"], self.users[1]["_id"])
            self.assertEqual(assigned_to["state"], "in_progress")
            await notify(*args, **kwargs)

        with mock.patch.object(
            assignment_service, "notify", side_effect=check_coverage_before_notification
        ) as notification:
            await assignment_service.patch_async(
                assignment_id,
                {"assigned_to": {"user": self.users[1]["_id"], "state": "in_progress"}},
            )

        notification.assert_awaited_once()

    async def test_initial_event_assignment_email_includes_event_metadata(self):
        self.app.config["ASSIGNMENT_MAIL_ICAL_USE_EVENT_DATES"] = True
        recipient_id = self.app.data.insert(
            "users",
            [
                {
                    "username": "event_email_recipient",
                    "email": "event_recipient@example.com",
                    "user_preferences": {"email:notification": {"enabled": True}},
                }
            ],
        )[0]
        contact_id = self.app.data.insert(
            "contacts",
            [{"first_name": "Event contact", "public": True, "contact_email": ["contact@example.com"]}],
        )[0]
        start = datetime(2032, 7, 3, 14, tzinfo=timezone.utc)
        end = datetime(2032, 7, 3, 15, tzinfo=timezone.utc)
        planning_service = UnifiedPlanningResource.get_service()
        assignment_service = get_resource_service("assignments")
        send_creation_notification = assignment_service._send_assignment_creation_notification

        async def check_persisted_parent(assignment):
            event = await planning_service.find_by_id_raw(assignment["planning_item"])
            self.assertIsNotNone(event)
            self.assertEqual(event["coverages"][0]["assigned_to"]["assignment_id"], assignment["_id"])
            await send_creation_notification(assignment)

        with (
            self.app.mail.record_messages() as outbox,
            mock.patch.object(
                assignment_service, "_send_assignment_creation_notification", side_effect=check_persisted_parent
            ) as creation_notification,
            mock.patch(
                "planning.assignments.assignments.PlanningNotifications.notify_assignment",
                wraps=PlanningNotifications().notify_assignment,
            ) as notification,
        ):
            await UnifiedPlanningResource.get_service().create(
                [
                    {
                        "type": "event",
                        "dates": {"start": start, "end": end},
                        "location": [{"name": "Event venue"}],
                        "event_contact_info": [contact_id],
                        "coverages": [
                            {
                                "workflow_status": "active",
                                "news_coverage_status": {
                                    "qcode": "ncostat:int",
                                    "name": "Coverage intended",
                                    "label": "Planned",
                                },
                                "planning": {
                                    "scheduled": datetime(2032, 7, 3, 16, tzinfo=timezone.utc),
                                    "slugline": "event coverage",
                                },
                                "assigned_to": {"user": recipient_id, "desk": self.desks[0]["_id"]},
                            }
                        ],
                    }
                ]
            )

        self.assertEqual(len(outbox), 1)
        self.assertEqual(outbox[0].recipients, "event_recipient@example.com")
        attachment = next(outbox[0].iter_attachments())
        calendar = Calendar.from_ical(attachment.get_payload(decode=True))
        calendar_event = calendar.walk("VEVENT")[0]
        self.assertEqual(calendar_event.decoded("DTSTART"), start)
        self.assertEqual(calendar_event.decoded("DTEND"), end)
        self.assertEqual(str(calendar_event["LOCATION"]), "Event venue")
        notification.assert_awaited_once()
        creation_notification.assert_awaited_once()
        notification_data = notification.await_args.kwargs
        self.assertEqual(notification_data["contacts"][0]["name"], "Event contact")
        self.assertEqual(notification_data["event"]["dates"]["start"], start)
        self.assertEqual(notification_data["event"]["dates"]["end"], end)

    async def test_recurring_event_assignments_notify_after_each_parent_is_saved(self):
        planning_service = UnifiedPlanningResource.get_service()
        assignment_service = get_resource_service("assignments")
        notify = assignment_service._send_assignment_creation_notification

        async def check_persisted_parent(assignment):
            event = await planning_service.find_by_id_raw(assignment["planning_item"])
            self.assertIsNotNone(event)
            self.assertEqual(event["coverages"][0]["assigned_to"]["assignment_id"], assignment["_id"])
            await notify(assignment)

        with mock.patch.object(
            assignment_service, "_send_assignment_creation_notification", side_effect=check_persisted_parent
        ) as creation_notification:
            events = await planning_service.create(
                [
                    {
                        "type": "event",
                        "dates": {
                            "start": "2032-07-03T14:00:00+0000",
                            "end": "2032-07-03T15:00:00+0000",
                            "tz": "UTC",
                            "recurring_rule": {
                                "frequency": "DAILY",
                                "interval": 1,
                                "count": 3,
                                "end_repeat_mode": "count",
                            },
                        },
                        "coverages": [
                            {
                                "workflow_status": "active",
                                "news_coverage_status": {
                                    "qcode": "ncostat:int",
                                    "name": "Intended",
                                    "label": "Planned",
                                },
                                "planning": {"scheduled": "2032-07-03T16:00:00+0000"},
                                "assigned_to": {"desk": self.desks[0]["_id"]},
                            }
                        ],
                    }
                ]
            )

        self.assertEqual(len(events), 3)
        self.assertEqual(creation_notification.await_count, 3)
        self.assertEqual(
            {call.args[0]["planning_item"] for call in creation_notification.await_args_list},
            {event.id for event in events},
        )
