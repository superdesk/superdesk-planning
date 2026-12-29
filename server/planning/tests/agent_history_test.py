import json
from unittest.mock import patch

from bson import ObjectId
from superdesk.ai.agents import parse_agent_header

from planning.history.assignments import AssignmentsHistoryService
from planning.history.planning import UnifiedPlanningHistoryService
from planning.tests import TestCase

AGENT = parse_agent_header(
    json.dumps({"agent": "superdesk-mcp", "tool": "update_event", "client": "Claude Desktop", "model": "claude-x"})
)

EVENT = {"_id": "event-1", "type": "event", "name": "Council meeting", "language": "en"}
PLANNING = {"_id": "plan-1", "type": "planning", "slugline": "council", "language": "en", "profile": "planning"}


class AgentHistoryTestCase(TestCase):
    """A planning item change made while the agent header is on the request"""

    async def asyncSetUp(self):
        await super().asyncSetUp()
        self.service = UnifiedPlanningHistoryService()
        await self.async_app.mongo.get_collection_async("unified_planning").insert_many([dict(EVENT), dict(PLANNING)])

    async def _histories(self):
        return await self.async_app.mongo.get_collection_async("planning_history").find({}).to_list(None)

    async def _events(self):
        return await self.async_app.mongo.get_collection_async("ai_events").find({}).to_list(None)

    async def test_an_event_created_by_an_agent_is_logged_and_tagged(self):
        with patch("planning.history.base_service.get_request_agent", return_value=AGENT):
            await self.service.on_item_created([dict(EVENT)])

        events = await self._events()
        self.assertEqual(len(events), 1)
        event = events[0]
        self.assertEqual(event["kind"], "agent_edit")
        self.assertEqual(event["item_type"], "event")
        self.assertEqual(event["item_id"], "event-1")
        self.assertEqual(event["operation"], "create")
        self.assertEqual(event["item_fields"], ["language", "name"])
        self.assertEqual(event["language"], "en")
        self.assertEqual(event["tool"], "update_event")
        self.assertEqual(event["source"], "mcp")
        self.assertNotIn("Council meeting", json.dumps(event, default=str))

        histories = await self._histories()
        self.assertEqual(len(histories), 1)
        self.assertEqual(histories[0]["operation"], "create")
        self.assertEqual(histories[0]["ai"]["kind"], "agent_edit")
        self.assertEqual(histories[0]["ai"]["event_id"], str(event["_id"]))
        self.assertEqual(histories[0]["ai"]["client"], "Claude Desktop")

    async def test_a_planning_item_edited_by_an_agent_is_logged_and_tagged(self):
        with patch("planning.history.base_service.get_request_agent", return_value=AGENT):
            await self.service.on_item_updated({"slugline": "budget"}, dict(PLANNING))

        event = (await self._events())[0]
        self.assertEqual(event["item_type"], "planning")
        self.assertEqual(event["operation"], "edited")
        self.assertEqual(event["item_fields"], ["slugline"])

        history = (await self._histories())[0]
        self.assertEqual(history["operation"], "edited")
        self.assertEqual(history["ai"]["agent"], "superdesk-mcp")

    async def test_a_coverage_added_by_an_agent_is_logged_and_tagged(self):
        coverage = {"coverage_id": "cov-1", "planning": {"g2_content_type": "text"}, "profile": "coverage"}
        with patch("planning.history.base_service.get_request_agent", return_value=AGENT):
            await self.service._save_history(dict(PLANNING), {"coverage_id": "cov-1", **coverage}, "coverage_created")

        [event] = await self._events()
        self.assertEqual(event["item_type"], "planning")
        self.assertEqual(event["operation"], "coverage_created")
        self.assertEqual(event["content_profile"], "planning")
        self.assertEqual(event["item_fields"], ["coverage_id", "planning", "profile"])

        [history] = await self._histories()
        self.assertEqual(history["update"]["coverage_id"], "cov-1")
        self.assertEqual(history["ai"]["event_id"], str(event["_id"]))

    async def test_a_change_made_by_a_person_is_not_tagged(self):
        with patch("planning.history.base_service.get_request_agent", return_value=None):
            await self.service.on_item_updated({"slugline": "budget"}, dict(PLANNING))

        self.assertEqual(await self._events(), [])
        self.assertIsNone((await self._histories())[0].get("ai"))


class AgentAssignmentHistoryTestCase(TestCase):
    async def test_a_new_assignment_logs_the_desk_it_is_assigned_to(self):
        desk_id = ObjectId()
        assignment = {"_id": ObjectId(), "type": "assignment", "assigned_to": {"desk": desk_id, "state": "draft"}}
        await self.async_app.mongo.get_collection_async("assignments").insert_one(dict(assignment))

        with patch("planning.history.base_service.get_request_agent", return_value=AGENT):
            await AssignmentsHistoryService().on_item_created([dict(assignment)])

        [event] = await self.async_app.mongo.get_collection_async("ai_events").find({}).to_list(None)
        self.assertEqual(event["operation"], "create")
        self.assertEqual(event["desk_id"], str(desk_id))

    async def test_an_assignment_reassigned_by_an_agent_is_logged_and_tagged(self):
        desk_id = ObjectId()
        assignment = {"_id": ObjectId(), "assigned_to": {"desk": desk_id, "state": "assigned"}, "planning": {}}
        await self.async_app.mongo.get_collection_async("assignments").insert_one(assignment)

        with patch("planning.history.base_service.get_request_agent", return_value=AGENT):
            await AssignmentsHistoryService().on_item_updated(
                {"assigned_to": {"desk": desk_id, "user": ObjectId(), "state": "assigned"}},
                dict(assignment),
                "reassigned",
            )

        [event] = await self.async_app.mongo.get_collection_async("ai_events").find({}).to_list(None)
        self.assertEqual(event["item_type"], "assignment")
        self.assertEqual(event["item_id"], str(assignment["_id"]))
        self.assertEqual(event["operation"], "reassigned")
        self.assertEqual(event["desk_id"], str(desk_id))

        [history] = await self.async_app.mongo.get_collection_async("assignments_history").find({}).to_list(None)
        self.assertEqual(history["ai"]["event_id"], str(event["_id"]))
