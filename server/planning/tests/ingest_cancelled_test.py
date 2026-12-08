from unittest import mock

from flask import request

from superdesk import get_resource_service
from superdesk.tests import utils as test_utils, fixtures
from superdesk.flask import g

from planning.tests import TestCase, fixtures as planning_fixtures
from planning.common import update_post_item


class IngestCancelledTestCase(TestCase):
    async def test_ingest_cancelled_event(self):
        await test_utils.post_items("users", fixtures.users.all_users())
        g.user = fixtures.users.admin().to_dict()
        await planning_fixtures.publish_config.configure_planning_publishing()
        assert not request, request

        assignments = [
            {"planning_item": "p1", "coverage_item": "c1"},
        ]

        self.app.data.insert("assignments", assignments)
        planning = {
            "_id": "p1",
            "name": "planning item",
            "type": "planning",
            "dates": {"start": "2026-01-20T00:00:00+0000"},
            "coverages": [
                {
                    "coverage_id": "c1",
                    "news_coverage_status": {
                        "qcode": "ncostat:int",
                        "name": "coverage intended",
                        "label": "Planned",
                    },
                    "planning": {},
                    "assigned_to": {
                        "assignment_id": assignments[0]["_id"],
                    },
                },
            ],
        }

        assignment_service = get_resource_service("assignments")
        with mock.patch.object(
            assignment_service,
            "_send_assignment_creation_notification",
            new_callable=mock.AsyncMock,
        ) as send_assignment_notification:
            await self.app.data.insert_async("planning", [planning])
            send_assignment_notification.assert_not_awaited()

        await update_post_item({"pubstatus": "cancelled"}, planning)

        cursor, count = self.app.data.find("assignments", req=None, lookup={})
        assert count == 0
