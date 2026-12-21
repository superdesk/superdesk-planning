import logging
from copy import deepcopy
from typing import Any

from superdesk.flask import request
from superdesk.resource_fields import ID_FIELD
from superdesk.default_settings import strtobool

from apps.item_lock.components.item_lock import LOCK_ACTION

from planning.types import UnifiedPlanningHistoryResource, UnifiedPlanningResource, PlanningItemType
from planning.types.unified import RelatedEventLinkType
from planning.types.enums import AssignmentHistoryActions, AssignmentWorkflowState, ItemActions, WorkflowState
from planning.utils import (
    get_related_event_links_for_planning,
    is_coverage_planning_modified,
    is_coverage_assignment_modified,
)
from planning.unified.common import get_related_events

from .base_service import HistoryAsyncService

logger = logging.getLogger(__name__)
update_item_actions = ["assign_agenda", "add_featured", "remove_featured", "convert_recurring"]


class UnifiedPlanningHistoryService(HistoryAsyncService[UnifiedPlanningHistoryResource]):
    """Async service to manage asynchronous history operations for planning items."""

    async def on_item_created(self, items: list[dict[str, Any]], operation=None):
        # First split the list of items based on their type
        planning: list[dict] = []
        events: list[dict] = []
        for item in items:
            if item.get("type") == "event":
                events.append(item)
            elif item.get("type") == "planning":
                planning.append(item)
            else:
                logger.warning(
                    "Received an incorrect type for UnifiedPlanningHistory",
                    extra=dict(item_id=item.get("_id"), item_type=item.get("type")),
                )

        # Process Planning history items
        if len(planning):
            add_to_planning = False
            if request and hasattr(request, "args"):
                add_to_planning = strtobool(request.args.get("add_to_planning", "false"))
            await super().on_item_created(planning, "add_to_planning" if add_to_planning else None)

        # Process Event history items
        if len(events):
            created_from_planning = []
            regular_events = []
            for item in events:
                planning_item_id = item.get("_planning_item")
                if planning_item_id:
                    item["created_from_planning"] = planning_item_id
                    created_from_planning.append(item)
                else:
                    regular_events.append(item)

            await super().on_item_created(created_from_planning, "created_from_planning")
            await super().on_item_created(regular_events)

    async def on_item_deleted(self, doc: dict):
        await self.delete_many(lookup={"item_id": doc[ID_FIELD]})

    async def _save_history(self, item, update: dict[str, Any], operation: str | None = None):
        user = self.get_user_id()
        if operation == AssignmentHistoryActions.CONFIRM.value and user is None:
            assigned_to = update.get("assigned_to")
            if assigned_to is not None:
                user = update.get(
                    "proxy_user",
                    assigned_to.get("assignor_user", assigned_to.get("assignor_desk")),
                )
        history = {
            "item_id": item[ID_FIELD],
            "item_type": item.get("type"),
            "user_id": user,
            "operation": operation,
            "update": update,
        }

        if not history.get("item_type"):
            logger.warning(
                "Received an invalid history entry, unable to determine 'item_type'", extra=dict(item_id=item[ID_FIELD])
            )
            return

        # a post action is recorded as a special case
        if operation == "update":
            if "scheduled" == update.get("state", ""):
                history["operation"] = "post"
            elif "canceled" == update.get("state", ""):
                history["operation"] = "unpost"
        elif operation == "create" and update.get("state", "") == "ingested":
            history["operation"] = "ingested"

        # On create the item holds its id and type only, so the rest comes from the update. Elsewhere the
        # update can be a coverage, whose own fields (``profile``...) are not the item's.
        created = not set(item) - {ID_FIELD, "type"}
        await self._tag_agent_edit(history, {**(update or {}), **item} if created else item, update, user)

        logger.debug(
            "planning:history_save operation=%s item_id=%s item_type=%s user_id=%s update_keys=%s",
            history.get("operation"),
            history.get("item_id"),
            history.get("item_type"),
            history.get("user_id"),
            sorted(list((history.get("update") or {}).keys())),
        )

        await self.create([history])

    async def on_item_updated(self, updates: dict[str, Any], original: dict[str, Any], operation: str | None = None):
        item = deepcopy(original)
        if list(item.keys()) == ["_id"]:
            diff = self._remove_unwanted_fields(updates)
        else:
            diff = await self._changes(original, updates)
            diff.pop("coverages", None)
            if updates:
                item.update(updates)

        diff_keys = list(diff.keys())
        if len(diff_keys) > 0:
            operation = operation or "edited"
            lock_action = original.get(LOCK_ACTION)

            if operation not in {"planning_created", "reschedule"} and lock_action in update_item_actions:
                operation = lock_action
                if lock_action == "assign_agenda":
                    diff["agendas"] = [a for a in diff.get("agendas", []) if a not in original.get("agendas", [])]

            if len(get_related_event_links_for_planning(diff, "primary")):
                operation = "create_event"

            if operation == "edited" and diff_keys == ["duplicate_to"]:
                # No need to add an entry here, as we should already have a "duplicate" entry already
                return

            await self._save_history(item, diff, operation)

        await self._save_coverage_history(updates, original)

    async def on_cancel(self, updates: dict[str, Any], original: dict[str, Any]):
        await self.on_item_updated(
            updates,
            original,
            "planning_cancel" if original.get("lock_action") in ["planning_cancel", "edit"] else "events_cancel",
        )

    async def _get_coverage_diff(self, updates: dict[str, Any], original: dict[str, Any]):
        """Function to compute the difference between the original and updated coverage details."""
        diff = {"coverage_id": original.get("coverage_id")}
        cov_plan_diff = await self._changes(original.get("planning", {}), updates.get("planning", {}))

        if cov_plan_diff:
            diff["planning"] = cov_plan_diff

        if original.get("news_coverage_status") != updates.get("news_coverage_status"):
            diff["news_coverage_status"] = updates.get("news_coverage_status")

        return diff

    async def _save_coverage_history(self, updates: dict[str, Any], original: dict[str, Any]):
        """Function to save the history of changes to coverages associated with a planning item."""
        item = deepcopy(original)
        original_coverages = {c.get("coverage_id"): c for c in (original or {}).get("coverages") or []}
        updates_coverages = {c.get("coverage_id"): c for c in (updates or {}).get("coverages") or []}
        added, deleted, updated = [], [], []
        if request and hasattr(request, "args"):
            add_to_planning = strtobool(request.args.get("add_to_planning", "false"))
        else:
            add_to_planning = False

        for coverage_id, coverage in updates_coverages.items():
            original_coverage = original_coverages.get(coverage_id)
            if not original_coverage:
                added.append(coverage)
            elif is_coverage_planning_modified(coverage, original_coverage) or is_coverage_assignment_modified(
                coverage, original_coverage
            ):
                updated.append(coverage)

        deleted = [coverage for cid, coverage in original_coverages.items() if cid not in updates_coverages]

        for cov in added:
            if (cov.get("assigned_to") or {}).get("state") == AssignmentWorkflowState.ASSIGNED.value:
                diff = {"coverage_id": cov.get("coverage_id")}
                diff.update(cov)
                await self._save_history(
                    item,
                    diff,
                    "coverage_created_content" if add_to_planning else "coverage_created",
                )
                await self._save_history(item, diff, "reassigned")
                await self._save_history(item, diff, "add_to_workflow")
            else:
                await self._save_history(item, cov, "coverage_created")

        for cov in updated:
            original_coverage = original_coverages.get(cov.get("coverage_id"), {})
            diff = await self._get_coverage_diff(cov, original_coverage)
            if len(diff.keys()) > 1:
                logger.info(
                    "planning:coverage_history_edited item_id=%s item_type=%s coverage_id=%s diff_keys=%s",
                    item.get(ID_FIELD),
                    item.get("item_type"),
                    cov.get("coverage_id"),
                    sorted(list(diff.keys())),
                )
                await self._save_history(item, diff, "coverage_edited")

            if original_coverage is not None:
                if (
                    cov.get("workflow_status") == WorkflowState.CANCELLED.value
                    and original_coverage.get("workflow_status") != WorkflowState.CANCELLED.value
                ):
                    operation = "coverage_cancelled"
                    diff = {
                        "coverage_id": cov.get("coverage_id"),
                        "workflow_status": cov["workflow_status"],
                    }
                    if not original.get(LOCK_ACTION):
                        operation = "events_cancel"
                    elif (
                        original.get(LOCK_ACTION) == ItemActions.PLANNING_CANCEL.value
                        or updates.get("state") == WorkflowState.CANCELLED.value
                    ):
                        operation = "planning_cancel"

                    await self._save_history(item, diff, operation)

                if (cov.get("assigned_to") or {}).get("assignment_id") and not (
                    original_coverage.get("assigned_to") or {}
                ).get("assignment_id"):
                    diff = {
                        "coverage_id": cov.get("coverage_id"),
                        "assigned_to": cov["assigned_to"],
                    }
                    await self._save_history(item, diff, "coverage_assigned")

        for cov in deleted:
            await self._save_history(item, {"coverage_id": cov.get("coverage_id")}, "coverage_deleted")

    async def on_spike(self, updates: dict[str, Any], original: dict[str, Any]):
        await super().on_spike(updates, original)

    async def on_unspike(self, updates: dict[str, Any], original: dict[str, Any]):
        await super().on_unspike(updates, original)

    async def on_duplicate(self, parent: UnifiedPlanningResource, duplicate: UnifiedPlanningResource):
        """Function to save a history entry when a planning item is duplicated."""

        await self._save_history(
            {ID_FIELD: parent.id, "type": parent.item_type},
            {"duplicate_id": duplicate.id},
            "duplicate",
        )

        new_plan = duplicate.to_dict()
        new_plan["duplicate_id"] = parent.id
        await self._save_history({ID_FIELD: duplicate.id, "type": duplicate.item_type}, new_plan, "duplicate_from")

        # Update any Event history as well
        item_service = UnifiedPlanningResource.get_service()
        for original_event in await get_related_events(parent, RelatedEventLinkType.PRIMARY):
            await item_service.system_update(
                original_event.id,
                {
                    "expiry": None,
                    # Event hasn't actually been updated
                    # So we leave these version dates alone
                    "_updated": original_event.updated,
                    "versioncreated": original_event.versioncreated,
                },
            )
            await self.on_item_updated({"planning_id": duplicate.id}, original_event.to_dict(), "planning_created")

    async def on_update_repetitions(self, updates: dict[str, Any], event_id: str, operation: str | None = None):
        await self.on_item_updated(
            updates, {"_id": event_id, "type": PlanningItemType.EVENT}, operation or "update_repetitions"
        )

    async def on_update_time(self, updates: dict[str, Any], original: dict[str, Any]):
        await self.on_item_updated(updates, original, "update_time")

    async def get_user_updated_keys(self, item_id: str) -> set[str]:
        cursor = await self.find({"item_id": item_id})
        updated_keys: set[str] = set()
        async for update in cursor:
            if update.operation == "ingested" or not update.user_id:
                continue
            elif update.update:
                updated_keys.update(update.update.keys())
        return updated_keys
