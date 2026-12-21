import importlib

from planning.tests import TestCase
from planning.types import UnifiedPlanningResource

data_update = importlib.import_module("planning.data_updates.00040_20261216-140000_unified_planning")


class RemoveProvenanceDataUpdateTestCase(TestCase):
    async def test_forwards_removes_the_stamp_and_the_tag(self):
        db = self.async_app.mongo.get_db_async(data_update.DataUpdate.resource)
        stamped = {
            "extra": {"ai_provenance": {"created": True}, "kept": "yes"},
            "subject": [{"scheme": "ai_provenance", "qcode": "ai"}, {"scheme": "topics", "qcode": "news"}],
        }
        await db["unified_planning"].insert_one({"_id": "event-1", "type": "event", **stamped})
        elastic = UnifiedPlanningResource.get_service().elastic
        await elastic.insert([{"_id": "event-1", "type": "event", **stamped}])
        await db["published_planning"].insert_one({"_id": "pub-1", "item_id": "event-1", "published_item": stamped})
        await db["planning_history"].insert_one({"_id": "history-1", "item_id": "event-1", "update": stamped})

        await data_update.DataUpdate().forwards(db["unified_planning"], db)

        item = await db["unified_planning"].find_one({"_id": "event-1"})
        published = (await db["published_planning"].find_one({"_id": "pub-1"}))["published_item"]
        history = (await db["planning_history"].find_one({"_id": "history-1"}))["update"]
        searched = await elastic.find_by_id("event-1")
        for doc in (item, published, history, searched):
            self.assertEqual(doc["extra"], {"kept": "yes"})
            self.assertEqual(doc["subject"], [{"scheme": "topics", "qcode": "news"}])
