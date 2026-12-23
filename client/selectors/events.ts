import {createSelector} from 'reselect';
import {get, sortBy} from 'lodash';

import {appConfig} from 'appConfig';
import {
    IEventItem,
    IEventOrPlanningItem,
    IEventState,
    IEventTemplate,
    IPlanningAppState,
    IPlanningItem,
    GROUP_LIST_BY,
    JUMP_INTERVAL
} from '../interfaces';

import {currentPlanning, storedPlannings} from './planning';
import {agendas, userPreferences} from './general';
import {currentItem, currentItemModal} from './forms';
import {eventUtils, getSearchDateRange} from '../utils';
import {getDefaultInterval, savedFilterHasDates} from '../utils/listDefaults';
import {pickRelatedEventsForPlanning} from '../utils/planning';
import {EVENTS, MAIN, SPIKED_STATE} from '../constants';

function getCurrentListGrouping(state?: IPlanningAppState) {
    return state?.main?.groupListBy ?? GROUP_LIST_BY.DATE;
}

function getCurrentViewInterval(state?: IPlanningAppState): JUMP_INTERVAL {
    return state?.main?.search?.EVENTS?.jumpInterval ?? getDefaultInterval(currentFilterHasDates(state));
}

export const storedEvents = (state) => get(state, 'events.events', {});
export const eventIdsInList = (state) => get(state, 'events.eventsInList', []);
export const eventHistory = (state) => get(state, 'events.eventHistoryItems');
export const currentSearch = (state) => get(state, 'main.search.EVENTS.currentSearch');
export const fullText = (state) => get(state, 'main.search.EVENTS.fulltext', '');
export const eventTemplates = (state:IEventState) => state.events.eventTemplates;
export const recentTemplates = (state:IEventState) => state.events.recentEventTemplates;
export const currentEventFilterId = (state: IPlanningAppState) => state?.events?.currentFilterId;
const currentFilterHasDates = (state: IPlanningAppState) => savedFilterHasDates(state, currentEventFilterId(state));
const isEventsView = (state) => get(state, 'main.filter', '') === MAIN.FILTERS.EVENTS;

/** Used for the events list */
export const eventsInList = createSelector(
    [storedEvents, eventIdsInList],
    (events, eventIds) => (
        eventIds.map((eventId) => events[eventId])
    )
);

/**
* Will produce an array of days, which contain the day date and
* the associated events.
*/
export const orderedEvents = createSelector(
    [eventsInList, currentSearch, getCurrentListGrouping, getCurrentViewInterval, currentFilterHasDates],
    (events, search, groupListBy, viewInterval, filterHasDates) => {
        if (!events?.length) {
            return [];
        } else if (groupListBy === GROUP_LIST_BY.NOT_GROUPED) {
            return [{
                date: null,
                events: events,
            }];
        }

        const dateRange = getSearchDateRange(search, appConfig.start_of_week, viewInterval, filterHasDates);

        return eventUtils.getEventsByDate(events, dateRange.startDate, dateRange.endDate);
    }
);

export const orderedEventsList = createSelector(
    [storedEvents, eventIdsInList],
    (events: {[key: string]: IEventItem}, eventIds: Array<IEventItem['_id']>) => (
        eventIds.map((eventId) => events[eventId])
    )
);

export const flattenedEventsInList = createSelector(
    [eventsInList, currentSearch, currentFilterHasDates],
    (events, search, filterHasDates) => {
        const dateRange = getSearchDateRange(search, appConfig.start_of_week, undefined, filterHasDates);

        return eventUtils.getFlattenedEventsByDate(events, dateRange.startDate, dateRange.endDate);
    }
);

export const previewId = (state) => get(state, 'main.previewId', null);

export const getEventPreviewRelatedDetails = createSelector(
    [previewId, storedEvents, storedPlannings, agendas],
    (itemId, events, plannings, agendas) => {
        const event = get(events, itemId) || null;

        if (event === null) {
            return null;
        }

        if (event) {
            return {
                ...event,
                _plannings: get(event, 'planning_ids', []).map((id) => ({
                    ...plannings[id],
                    _agendas: !get(plannings[id], 'agendas') ? [] :
                        plannings[id].agendas.map((id) =>
                            agendas.find(((agenda) => agenda._id === id))),
                })),
            };
        }
    }
);

const getRelatedPlanningsForEvent = (itemId, events, plannings, agendas) => {
    const event = get(events, itemId) || null;

    if (event === null) {
        return [];
    }

    if (event) {
        return get(event, 'planning_ids', []).map((id) => ({
            ...plannings[id],
            _agendas: !get(plannings[id], 'agendas') ? [] :
                plannings[id].agendas.map((id) =>
                    agendas.find(((agenda) => agenda._id === id))),
        }));
    }
};

export const editId = (state) => get(state, 'forms.editors.panel.itemId', null);
export const getRelatedPlannings = createSelector(
    [editId, storedEvents, storedPlannings, agendas],
    (itemId, events, plannings, agendas) => getRelatedPlanningsForEvent(itemId, events, plannings, agendas)
);

export const editIdModal = (state) => get(state, 'forms.editors.modal.itemId', null);
export const getRelatedPlanningsForModalEvent = createSelector(
    [editIdModal, storedEvents, storedPlannings, agendas],
    (itemId, events, plannings, agendas) => getRelatedPlanningsForEvent(itemId, events, plannings, agendas)
);

export const getRelatedEventsForPlanning = createSelector<
    IPlanningAppState,
    IPlanningItem | null,
    {[eventId: string]: IEventItem},
    Array<IEventItem> | null
>(
    [currentPlanning, storedEvents],
    (item, events) => {
        if (item == null) {
            return null;
        }

        const pickedEvents = pickRelatedEventsForPlanning(item, Object.values(events ?? {}), 'display');

        return pickedEvents.length < 1 ? null : pickedEvents;
    }
);

export const planningEditAssociatedEvents = createSelector<
    IPlanningAppState,
    IEventOrPlanningItem | null,
    {[eventId: string]: IEventItem},
    Array<IEventItem> | null
>(
    [currentItem, storedEvents],
    (item, events) => {
        if (item == null || item.type === 'event') {
            return null;
        }

        const pickedEvents = pickRelatedEventsForPlanning(item, Object.values(events ?? {}), 'logic');

        return pickedEvents.length < 1 ? null : pickedEvents;
    }
);

export const planningEditAssociatedEventsModal = createSelector<
    IPlanningAppState,
    IEventOrPlanningItem | null,
    {[eventId: string]: IEventItem},
    Array<IEventItem> | null
>(
    [currentItemModal, storedEvents],
    (item, events) => {
        if (item == null || item.type === 'event') {
            return null;
        }

        const pickedEvents = pickRelatedEventsForPlanning(item, Object.values(events ?? {}), 'logic');

        return pickedEvents.length < 1 ? null : pickedEvents;
    }
);

export const currentCalendarId = (state) => get(state, 'events.currentCalendarId');
export const calendars = (state) => get(state, 'events.calendars', []);

export const currentCalendar = createSelector(
    [calendars, currentCalendarId],
    (items, calendarId) => {
        if (calendarId === EVENTS.FILTER.NO_CALENDAR_ASSIGNED || calendarId === EVENTS.FILTER.ALL_CALENDARS) {
            return {qcode: calendarId};
        }
        return items.find((calendar) => calendar.qcode === calendarId) || {};
    }
);

export const enabledCalendars = createSelector(
    [calendars],
    (items) =>
        sortBy(
            items.filter((calendar) => !!get(calendar, 'is_active', false)),
            'name'
        )
);

export const disabledCalendars = createSelector(
    [calendars],
    (items) =>
        sortBy(
            items.filter((calendar) => !get(calendar, 'is_active', false)),
            'name'
        )
);

export const getEventFilterParams = createSelector(
    [currentCalendarId, currentSearch, fullText, currentEventFilterId],
    (calendarId, currentSearch, fullText, filterId) => {
        let calendars = null;

        if (calendarId &&
            calendarId !== EVENTS.FILTER.NO_CALENDAR_ASSIGNED &&
            calendarId !== EVENTS.FILTER.ALL_CALENDARS
        ) {
            calendars = [{qcode: calendarId}];
        }

        return {
            noCalendarAssigned: calendarId === EVENTS.FILTER.NO_CALENDAR_ASSIGNED,
            calendars: calendars,
            advancedSearch: get(currentSearch, 'advancedSearch', {}),
            spikeState: get(currentSearch, 'spikeState', SPIKED_STATE.NOT_SPIKED),
            fulltext: fullText,
            filter_id: filterId,
            page: 1,
        };
    }
);

export const usersDefaultCalendar = createSelector(
    [calendars, userPreferences],
    (items, preferences) => {
        const defaultCalendarCode = get(preferences, 'planning:calendar.calendar.qcode');

        return items.find((calendar) => calendar.qcode === defaultCalendarCode) || null;
    }
);

export const defaultCalendarValue = createSelector(
    [usersDefaultCalendar, currentCalendar, isEventsView],
    (defaultCalendar, current, eventsOnlyView) => {
        if (eventsOnlyView &&
            current.qcode !== EVENTS.FILTER.ALL_CALENDARS &&
            current.qcode !== EVENTS.FILTER.NO_CALENDAR_ASSIGNED &&
            get(current, 'is_active', false)
        ) {
            return [current];
        } else if (get(defaultCalendar, 'is_active', false)) {
            return [defaultCalendar];
        }

        return [];
    }
);

export const defaultCalendarFilter = createSelector(
    [usersDefaultCalendar],
    (calendar) => calendar || {qcode: EVENTS.FILTER.DEFAULT}
);


export const getRecentTemplatesSelector = createSelector<
    IEventState,
    Array<IEventTemplate['_id']>,
    IEventState,
    Array<IEventTemplate>>([recentTemplates, eventTemplates],
        (recentTemplatesId, eventTemplates) => {
            if (recentTemplatesId && recentTemplatesId.length !== 0) {
                return eventTemplates.filter((template) =>
                    recentTemplatesId.includes(template._id)
                ).sort(
                    (a, b) => recentTemplatesId.indexOf(a._id) - recentTemplatesId.indexOf(b._id)
                );
            }
            return [];
        }
    );
