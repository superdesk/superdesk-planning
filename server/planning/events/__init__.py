# -*- coding: utf-8; -*-
#
# This file is part of Superdesk.
#
#  Copyright 2013, 2014 Sourcefabric z.u. and contributors.
#
# For the full copyright and license information, please see the
# AUTHORS and LICENSE files distributed with this source code, or
# at https://www.sourcefabric.org/superdesk/license

import superdesk
from quart_babel import lazy_gettext

from superdesk.eve_async.eve_to_pydantic_datalayer import EveToPydanticDataLayer

from planning import signals
from planning.history.planning import UnifiedPlanningHistoryService
from .events import EventsResource, EventsService
from planning.files import EventsFilesResource, FilesAsyncService


def init_app(app):
    """Initialize events

    :param app: superdesk app
    """

    events_search_service = EventsService(
        EventsResource.endpoint_name, backend=EveToPydanticDataLayer("unified_planning")
    )
    EventsResource(EventsResource.endpoint_name, app=app, service=events_search_service)

    files_service = FilesAsyncService("events_files", backend=superdesk.get_backend())
    EventsFilesResource("events_files", app=app, service=files_service)

    events_history_service = UnifiedPlanningHistoryService()

    history_listeners = (
        (signals.event_time_updated, events_history_service.on_update_time),
        (signals.event_spiked, events_history_service.on_spike),
        (signals.event_unspiked, events_history_service.on_unspike),
        (signals.event_postponed, events_history_service.on_postpone),
        (signals.event_cancel, events_history_service.on_cancel),
        (signals.event_reschedule, events_history_service.on_reschedule),
        (signals.event_rescheduled, events_history_service.on_reschedule),
    )
    for signal, listener in history_listeners:
        signal.connect(listener)

    def disconnect_history_listeners(async_app):
        for signal, listener in history_listeners:
            try:
                signal.disconnect(listener)
            except KeyError:
                pass

    app.async_app.on_app_shutdown.connect(disconnect_history_listeners)

    app.on_deleted_item_events += events_history_service.on_item_deleted
    app.on_updated_events_reschedule += events_history_service.on_reschedule

    # Privileges
    superdesk.privilege(
        name="planning_event_management",
        label=lazy_gettext("Planning - Event Management"),
        description=lazy_gettext("Ability to create and modify Events"),
    )

    superdesk.privilege(
        name="planning_event_spike",
        label=lazy_gettext("Planning - Spike Event Items"),
        description=lazy_gettext("Ability to spike an Event"),
    )

    superdesk.privilege(
        name="planning_event_unspike",
        label=lazy_gettext("Planning - Unspike Event Items"),
        description=lazy_gettext("Ability to unspike an Event"),
    )

    superdesk.privilege(
        name="planning_event_post",
        label=lazy_gettext("Planning - Post Event Items"),
        description=lazy_gettext("Ability to post an Event"),
    )

    superdesk.privilege(
        name="planning_event_unpost",
        label=lazy_gettext("Planning - Unpost Event Items"),
        description=lazy_gettext("Ability to unpost an Event"),
    )

    superdesk.privilege(
        name="planning_event_templates",
        label=lazy_gettext("Planning - Event Templates"),
        description=lazy_gettext("Ability to create and manage Event templates"),
    )

    superdesk.register_default_user_preference("events_templates:recent", {})
