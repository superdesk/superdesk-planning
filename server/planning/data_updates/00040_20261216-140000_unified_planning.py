# -*- coding: utf-8; -*-
# This file is part of Superdesk.
# For the full copyright and license information, please see the
# AUTHORS and LICENSE files distributed with this source code, or
# at https://www.sourcefabric.org/superdesk/license
#
# Author  : Brian Mwangi
# Creation: 2026-12-16 14:00

from motor.motor_asyncio import AsyncIOMotorCollection, AsyncIOMotorDatabase

from superdesk.commands.data_updates import BaseDataUpdate

from planning.types import UnifiedPlanningResource

# AI use is logged in ``ai_events`` now. ``extra`` is sent to subscribers, so the old stamp goes.


def stamped(prefix: str = "") -> dict:
    """Documents carrying the stamp or its subject tag, at their root or under ``prefix``"""
    return {
        "$or": [
            {f"{prefix}extra.ai_provenance": {"$exists": True}},
            {f"{prefix}subject.scheme": "ai_provenance"},
        ]
    }


async def remove_stamp(collection: AsyncIOMotorCollection, prefix: str = "") -> None:
    await collection.update_many(
        {f"{prefix}extra.ai_provenance": {"$exists": True}},
        {"$unset": {f"{prefix}extra.ai_provenance": ""}},
    )
    await collection.update_many(
        {f"{prefix}subject.scheme": "ai_provenance"},
        {"$pull": {f"{prefix}subject": {"scheme": "ai_provenance"}}},
    )


class DataUpdate(BaseDataUpdate):
    resource = "unified_planning"
    use_async_resources: bool = True

    async def forwards(self, collection: AsyncIOMotorCollection, database: AsyncIOMotorDatabase):
        ids = [doc["_id"] async for doc in collection.find(stamped(), projection={"_id": 1})]
        await remove_stamp(collection)

        # Events and planning items are searched in Elastic: send it the cleaned documents. An update would
        # merge ``extra`` and keep the stamp, so each document is replaced whole.
        elastic = UnifiedPlanningResource.get_service().elastic
        async for doc in collection.find({"_id": {"$in": ids}}):
            await elastic.replace(str(doc["_id"]), doc)

        # Copies kept of what was published, and of each change in the item history
        await remove_stamp(database["published_planning"], "published_item.")
        await remove_stamp(database["planning_history"], "update.")

    async def backwards(self, collection: AsyncIOMotorCollection, database: AsyncIOMotorDatabase):
        raise NotImplementedError()
