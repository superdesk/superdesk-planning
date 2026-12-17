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

# AI use is logged in ``ai_events`` now. ``extra`` is sent to subscribers, so the old stamp goes.


class DataUpdate(BaseDataUpdate):
    resource = "unified_planning"
    use_async_resources: bool = True

    async def forwards(self, collection: AsyncIOMotorCollection, database: AsyncIOMotorDatabase):
        await collection.update_many(
            {"extra.ai_provenance": {"$exists": True}},
            {"$unset": {"extra.ai_provenance": ""}},
        )
        await collection.update_many(
            {"subject.scheme": "ai_provenance"},
            {"$pull": {"subject": {"scheme": "ai_provenance"}}},
        )

        # Copies kept of what was published
        published = database["published_planning"]
        await published.update_many(
            {"published_item.extra.ai_provenance": {"$exists": True}},
            {"$unset": {"published_item.extra.ai_provenance": ""}},
        )
        await published.update_many(
            {"published_item.subject.scheme": "ai_provenance"},
            {"$pull": {"published_item.subject": {"scheme": "ai_provenance"}}},
        )

        # Copies of the stamp kept in the item history
        await database["planning_history"].update_many(
            {"update.extra.ai_provenance": {"$exists": True}},
            {"$unset": {"update.extra.ai_provenance": ""}},
        )
        await database["planning_history"].update_many(
            {"update.subject.scheme": "ai_provenance"},
            {"$pull": {"update.subject": {"scheme": "ai_provenance"}}},
        )

    async def backwards(self, collection: AsyncIOMotorCollection, database: AsyncIOMotorDatabase):
        raise NotImplementedError()
