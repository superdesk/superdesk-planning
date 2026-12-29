import {get, cloneDeep, has, find, every, take} from 'lodash';

import {planningApi, superdeskApi} from '../../superdeskApi';
import {
    ISearchSpikeState,
    IEventSearchParams,
    IEventItem,
    IFile,
    IPlanningItem,
    IEventTemplate,
    IEventUpdateMethod,
    IPlanningRelatedEventLinkType,
} from '../../interfaces';
import {appConfig} from 'appConfig';

import {
    EVENTS,
    POST_STATE,
    MAIN,
    TO_BE_CONFIRMED_FIELD,
} from '../../constants';
import * as selectors from '../../selectors';
import {
    eventUtils,
    getErrorMessage,
    isExistingItem,
    isValidFileInput,
    isPublishedItemId,
    gettext,
} from '../../utils';
import {uploadFileWithRetry} from '../../utils/upload';

import planningApis from '../planning/api';
import eventsUi from './ui';
import main from '../main';
import {eventParamsToSearchParams} from '../../utils/search';
import {applyConfiguredStartDate, savedFilterHasDates} from '../../utils/listDefaults';
import {getRelatedEventIdsForPlanning} from '../../utils/planning';
import {planning} from '../../api/planning';
import {areEmbeddedItemsDirty} from '../../components/editor-standalone/utils';

/**
 * Action dispatcher to load a series of recurring events into the local store.
 * This does not update the list of visible Events
 * @param {string} rid
 * @param {string} spikeState
 * @param {int} page - The page number to fetch
 * @param {int} maxResults - The number to events per page
 * @param {boolean} loadToStore - To load events into store
 */
const loadEventsByRecurrenceId = (
    rid: string,
    spikeState: ISearchSpikeState = 'both',
    page: number = 1,
    maxResults: number = 25,
    loadToStore: boolean = true
) => (
    (dispatch) => (
        planningApi.events.search({
            recurrence_id: rid,
            spike_state: spikeState,
            page: page,
            max_results: maxResults,
            only_future: false,
            include_killed: true,
        })
            .then((items) => {
                if (loadToStore) {
                    dispatch(self.receiveEvents(items));
                }

                return Promise.resolve(items);
            }, (error) => (
                Promise.reject(error)
            ))
    )
);

/**
 * Action dispatcher to mark an Event as spiked using the API.
 * @param {Array} events - An Array of Events to be spiked
 */
const spike = (events) => (
    (dispatch, getState, {api}) => {
        let eventsToSpike = (Array.isArray(events) ? events : [events]);

        return Promise.all(
            eventsToSpike.map((event) => {
                event.update_method = get(event, 'update_method.value', EVENTS.UPDATE_METHODS[0].value);
                return api.update(
                    'events_spike',
                    event,
                    {update_method: event.update_method}
                );
            })
        )
            .then(
                () => Promise.resolve(eventsToSpike),
                (error) => (Promise.reject(error))
            );
    }
);

const unspike = (events) => (
    (dispatch, getState, {api}) => {
        let eventsToUnspike = (Array.isArray(events) ? events : [events]);

        return Promise.all(
            eventsToUnspike.map((event) => {
                event.update_method = get(event, 'update_method.value', EVENTS.UPDATE_METHODS[0].value);
                return api.update(
                    'events_unspike',
                    event,
                    {update_method: event.update_method}
                );
            })
        )
            .then(
                () => Promise.resolve(eventsToUnspike),
                (error) => (Promise.reject(error))
            );
    }
);

// Action Dispatcher for query the api for events
function query(
    params: IEventSearchParams = {},
    storeTotal = false
) {
    return (dispatch, getState) => {
        let itemIds = [];

        if (params.ids) {
            const chunkSize = EVENTS.FETCH_IDS_CHUNK_SIZE;

            if (params.ids.length <= chunkSize) {
                itemIds = params.ids;
            } else {
                // chunk the requests
                const requests = [];

                for (let i = 0; i < Math.ceil(params.ids.length / chunkSize); i++) {
                    const args = {
                        // eslint-disable-next-line no-undef
                        ...params,
                        ids: params.ids.slice(i * chunkSize, (i + 1) * chunkSize),
                    };

                    requests.push(dispatch(self.query(args)));
                }
                // flatten responses and return a response-like object
                return Promise.all(requests).then((responses) => (
                    Array.prototype.concat.apply([], responses)
                ));
            }
        }

        const filterId = params.filter_id || selectors.main.currentSearchFilterId(getState());

        return planningApi.events.search(eventParamsToSearchParams({
            ...applyConfiguredStartDate(params, savedFilterHasDates(getState(), filterId)),
            itemIds: itemIds,
            filter_id: filterId,
        }))
            .then((response) => {
                if (storeTotal) {
                    dispatch(main.setTotal(MAIN.FILTERS.EVENTS, response._meta?.total ?? 0));
                }

                return response._items;
            }, (error) => Promise.reject(error));
    };
}

/**
 * Action Dispatcher to re-fetch the current list of events
 * It achieves this by performing a fetch using the params from
 * the store value `events.lastRequestParams`
 */
const refetch = (skipEvents = []) => (
    (dispatch, getState) => {
        const prevParams = selectors.main.lastRequestParams(getState());
        const promises = [];

        for (let i = 1; i <= prevParams.page; i++) {
            const params = {
                ...prevParams,
                page: i,
            };

            dispatch(eventsUi.requestEvents(params));
            promises.push(dispatch(self.query(params, true)));
        }

        return Promise.all(promises)
            .then((responses) => {
                let events = Array.prototype.concat.apply([], responses);

                dispatch(self.receiveEvents(events, skipEvents));
                return Promise.resolve(events);
            }, (error) => (Promise.reject(error)));
    }
);

function loadEventDataForAction(
    event: IEventItem,
    loadPlanning: boolean = true,
    post: boolean = false,
    loadEvents: boolean = true,
    loadEveryRecurringPlanning: boolean = false
): Promise<IEventItem & {
    _recurring: Array<IEventItem>;
    _post: boolean;
    _events: Array<IEventItem>;
    _originalEvent: IEventItem;
    _plannings: Array<IPlanningItem>;
    _relatedPlannings: Array<IPlanningItem>;
}> {
    return planningApi.combined.getRecurringEventsAndPlanningItems(event, loadPlanning, loadEvents)
        .then((items) => ({
            ...event,
            _recurring: items.events,
            _post: post,
            _events: [],
            _originalEvent: event,
            _plannings: items.plannings,
            _relatedPlannings: loadEveryRecurringPlanning ?
                items.plannings :
                items.plannings.filter(
                    (item) => getRelatedEventIdsForPlanning(item, 'primary').includes(event._id)
                ),
        }));
}

/**
 * Action dispatcher to load all Planning items associated with an Event
 * @param {object} event - The Event to load Planning items for
 * @return Array of Planning items loaded
 */
const loadAssociatedPlannings = (event) => (
    (dispatch) => {
        if (get(event, 'planning_ids.length', 0) === 0) {
            return Promise.resolve([]);
        }

        return dispatch(planningApis.loadPlanningByEventId(event._id));
    }
);

/**
 * Action dispatcher to get a single Event
 * If the Event is already stored in the Redux store, then return that
 * Otherwise fetch the Event from the server and optionally
 * save the Event in the Redux store
 * @param {string} eventId - The ID of the Event to retrieve
 * @param {boolean} saveToStore - If true, save the Event in the Redux store
 */
function getEvent(eventId: IEventItem['_id'], saveToStore: boolean = true) {
    return (dispatch, getState) => {
        const events = selectors.events.storedEvents(getState());

        if (events?.[eventId] != undefined) {
            return Promise.resolve(events[eventId]);
        }

        return dispatch(self.silentlyFetchEventsById([eventId], 'both', saveToStore))
            .then((items) => items[0]);
    };
}

/**
 * Action to receive the list of Events and store them in the store
 * @param {Array} events - An array of Event items
 * @return object
 */
const receiveEvents = (events, skipEvents: Array<any> = []) => ({
    type: EVENTS.ACTIONS.ADD_EVENTS,
    payload: get(skipEvents, 'length', 0) > 0 ?
        events.filter((e) => !skipEvents.includes(e._id)) : events,
    receivedAt: Date.now(),
});

/**
 * Action Dispatcher to fetch events from the server,
 * and add them to the store without adding them to the events list
 * @param {Array, string} ids - Either an array of Event IDs or a single Event ID to fetch
 * @param {string} spikeState - Event's spiked state (SPIKED, NOT_SPIKED or BOTH)
 * @param {boolean} saveToStore - If true, save the Event in the Redux store
 * @return arrow function
 */
function silentlyFetchEventsById(
    ids: Array<IEventItem['_id']>,
    spikeState: ISearchSpikeState = 'draft',
    saveToStore: boolean = true
) {
    return (dispatch) => (
        planningApi.events.getByIds(
            ids.filter((v, i, a) => (a.indexOf(v) === i)),
            spikeState
        )
            .then((items) => {
                if (saveToStore && items.length > 0) {
                    dispatch(self.receiveEvents(items));
                }

                return items;
            })
    );
}

/**
 * Action Dispatcher to fetch a single event using its ID
 * and add or update the Event in the Redux Store
 * @param {string} eventId - The ID of the Event to fetch
 * @param {boolean} force - Force using the API instead of Redux store
 * @param {boolean} saveToStore - If true, save the Event item in the Redux store
 * @param {boolean} loadPlanning - If true, load associated Planning items as well
 */
const fetchById = (eventId, {force = false, saveToStore = true, loadPlanning = true} = {}) => (
    (dispatch, getState) => {
        // Test if the Event item is already loaded into the store
        // If so, return that instance instead
        const storedEvents = selectors.events.storedEvents(getState());
        let promise;

        if (isPublishedItemId(eventId)) {
            return Promise.resolve({});
        }

        if (has(storedEvents, eventId) && !force) {
            promise = Promise.resolve(storedEvents[eventId]);
        } else {
            promise = planningApi.events.getById(eventId, force ? {cache: false} : undefined)
                .then((event) => {
                    if (saveToStore) {
                        dispatch(self.receiveEvents([event]));
                    }

                    return Promise.resolve(event);
                }, (error) => Promise.reject(error));
        }

        return promise.then((event) => {
            if (loadPlanning) {
                return dispatch(self.loadAssociatedPlannings(event))
                    .then((plannings) => {
                        return Promise.resolve({
                            ...event,
                            associated_plannings: plannings,
                        });
                    })
                    .catch((error) => Promise.reject(error));
            }

            return Promise.resolve(event);
        }, (error) => Promise.reject(error));
    }
);

const cancelEvent = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.update(
            'events_cancel',
            original,
            {
                update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
                reason: get(updates, 'reason', undefined),
            }
        )
    )
);

const rescheduleEvent = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.update(
            'events_reschedule',
            original,
            {
                ...(has(updates, TO_BE_CONFIRMED_FIELD) ? {
                    [TO_BE_CONFIRMED_FIELD]: updates[TO_BE_CONFIRMED_FIELD],
                } : {}),
                update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
                dates: updates.dates,
                reason: get(updates, 'reason', null),
            }
        )
    )
);

const postponeEvent = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.update(
            'events_postpone',
            original,
            {
                update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
                reason: get(updates, 'reason', undefined),
            }
        )
    )
);

/**
 * Set event.pubstatus usable and post event.
 *
 * @param {Object} original - The original event item
 * @param {Object} updates - The updates to the item
 */
const post = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.save('events_post', {
            event: original._id,
            etag: original._etag,
            pubstatus: get(updates, 'pubstatus', POST_STATE.USABLE),
            update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
            failed_planning_ids: get(updates, 'failed_planning_ids', []),
        }).then(
            (data) => Promise.all([
                dispatch(self.fetchById(original._id, {force: true})),
                {failedPlanningIds: data?.failed_planning_ids}
            ]),
            (error) => Promise.reject(error)
        )
    )
);

/**
 * Set event.pubstatus canceled and post event.
 *
 * @param {Object} original - The original event item
 * @param {Object} updates - The updates to the item
 */
const unpost = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.save('events_post', {
            event: original._id,
            etag: original._etag,
            pubstatus: get(updates, 'pubstatus', POST_STATE.CANCELLED),
            update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
        }).then(
            () => dispatch(self.fetchById(original._id, {force: true})),
            (error) => Promise.reject(error)
        )
    )
);

const updateEventTime = (original, updates) => (
    (dispatch, getState, {api}) => {
        if (get(updates, TO_BE_CONFIRMED_FIELD)) {
            return dispatch(main.saveAndUnlockItem(original, {
                [TO_BE_CONFIRMED_FIELD]: true,
                update_method: get(updates, 'update_method'),
            }, true));
        }

        return api.update(
            'events_update_time',
            original,
            {
                update_method: get(updates, 'update_method.value', EVENTS.UPDATE_METHODS[0].value),
                dates: {
                    ...updates.dates,
                    no_end_time: updates.dates?.no_end_time === true,
                    all_day: updates.dates?.all_day === true,
                },
                [TO_BE_CONFIRMED_FIELD]: false,
            }
        );
    }
);

const markEventCancelled = (eventId, etag, reason, occurStatus, cancelledItems, actionedDate) => ({
    type: EVENTS.ACTIONS.MARK_EVENT_CANCELLED,
    payload: {
        event_id: eventId,
        etag: etag,
        reason: reason,
        occur_status: occurStatus,
        cancelled_items: cancelledItems,
        actionedDate: actionedDate,
    },
});

function markEventPostponed(event: IEventItem, reason: string, actionedDate: string) {
    return (dispatch) => {
        planningApi.locks.setItemAsUnlocked({
            item: event._id,
            type: event.type,
            recurrence_id: event.recurrence_id,
            etag: event._etag,
            from_ingest: false,
            user: event.lock_user,
            lock_session: event.lock_session,
        });
        dispatch({
            type: EVENTS.ACTIONS.MARK_EVENT_POSTPONED,
            payload: {
                event: event,
                reason: reason,
                actionedDate: actionedDate,
            },
        });
    };
}

const setEventPlannings = (event_id, planning_ids) => ({
    type: EVENTS.ACTIONS.SET_EVENT_PLANNINGS,
    payload: {
        event_id,
        planning_ids,
    },
});

/**
 * Action Dispatcher to fetch event history from the server
 * This will add the history of action on that event in event history list
 * @param {object} eventId - Query parameters to send to the server
 * @return arrow function
 */
const fetchEventHistory = (eventId) => (
    (dispatch, getState, {api}) => (
        // Query the API and sort by created
        api('planning_history').query({
            where: {item_id: eventId, item_type: 'event'},
            max_results: 200,
            sort: '[(\'_created\', 1)]',
        })
            .then((data) => (Promise.resolve(data._items))
            )
    ));

const uploadFiles = (event) => (
    (dispatch, getState, {upload}) => {
        const clonedEvent = cloneDeep(event);

        // If no files, do nothing
        if (get(clonedEvent, 'files.length', 0) === 0) {
            return Promise.resolve([]);
        }

        // Calculate the files to upload
        const filesToUpload = clonedEvent.files.filter(
            (f) => isValidFileInput(f)
        );

        if (filesToUpload.length < 1) {
            return Promise.resolve([]);
        }

        return Promise.all(filesToUpload.map((file) => (
            uploadFileWithRetry<IFile>(
                upload,
                '/events_files/',
                file,
                {retries: 2},
            )
        )))
            .then((results) => {
                const files = results;

                if (get(files, 'length', 0) > 0) {
                    dispatch({
                        type: 'RECEIVE_FILES',
                        payload: files,
                    });
                }
                return Promise.resolve(files);
            }, (error) => Promise.reject(error));
    }
);

function updateLinkedPlanningsForEvent(
    eventId: IEventItem['_id'],

    /**
     * these must be final values
     * missing items will be linked, extra items unlinked
     */
    associatedPlannings: Array<IPlanningItem>,

    linkTypeMap: Map<string, IPlanningRelatedEventLinkType>,
): Promise<Array<IPlanningItem>> {
    return planningApi.events.getLinkedPlanningItems(eventId).then((currentlyLinked) => {
        const currentLinkedIds = new Set(currentlyLinked.map((item) => item._id));
        const toLink: Array<IPlanningItem> = associatedPlannings
            .filter(({_id}) => currentLinkedIds.has(_id) !== true);
        const toUnlink: Array<IPlanningItem> = currentlyLinked
            .filter((item) => associatedPlannings.find(({_id}) => _id === item._id) == null);
        const associatedPlanningIds = associatedPlannings.map(({_id}) => _id);

        return planningApi.planning.getByIds(associatedPlanningIds, undefined)
            .then((allPlanningItems) => Promise.all([
                ...toLink.map((oldPlanning) => {
                    const planningItem = allPlanningItems.find((x) => x._id === oldPlanning._id);
                    // TODO: does not handle one primary many secondary
                    const linkType = oldPlanning._temporary?.link_type ?? linkTypeMap.get(oldPlanning._id);

                    const patch: Partial<IPlanningItem> = {
                        related_events: [
                            ...(planningItem.related_events ?? []),
                            {_id: eventId, link_type: linkType},
                        ],
                    };

                    return planning.update(planningItem, patch);
                }),
                ...toUnlink.map((planningItem) => {
                    const patch: Partial<IPlanningItem> = {
                        related_events: (planningItem.related_events ?? [])
                            .filter((item) => item._id !== eventId),
                    };

                    return planning.update(planningItem, patch);
                }),
            ]).then((updatedPlanningItems) => {
                planningApi.redux.store.dispatch<any>(planningApis.receivePlannings(updatedPlanningItems));

                if (associatedPlanningIds.length > 0) {
                    const updatedPlanningIds = updatedPlanningItems.map((x) => x._id);

                    // In cases there's no new links, we still want to return all
                    // related planning items. Existing link data doesn't change here
                    // (besides new links and ones to be removed), // but this result is used to update the UI.
                    return [
                        ...associatedPlannings.filter((x) => !updatedPlanningIds.includes(x._id)),
                        ...updatedPlanningItems.filter((x) => associatedPlanningIds.includes(x._id)),
                    ];
                }
            }));
    });
}

const save = (original, updates) => (
    (dispatch) => {
        let promise;

        if (original) {
            promise = Promise.resolve(original);
        } else if (isExistingItem(updates)) {
            promise = dispatch(
                self.fetchById(updates._id, {saveToStore: false, loadPlanning: false})
            );
        } else {
            promise = Promise.resolve({});
        }

        return promise.then((originalEvent) => {
            const originalItem = eventUtils.modifyForServer(cloneDeep(originalEvent), true);
            const eventUpdates = eventUtils.getEventDiff(originalItem, updates);

            eventUpdates.update_method = eventUpdates.update_method == null
                ? EVENTS.UPDATE_METHODS[0].value as IEventUpdateMethod
                : eventUpdates.update_method ?? eventUpdates.update_method;

            const createOrUpdatePromise = originalEvent?._id != null
                ? planningApi.events.update(originalItem, eventUpdates)
                : planningApi.events.create(eventUpdates);

            return createOrUpdatePromise.then(([updatedEvent]: Array<IEventItem>) => {
                const haveLinksChanged = updatedEvent?._id
                    ? areEmbeddedItemsDirty(
                        originalEvent,
                        // `embedded_planning` is returned from server. In the UI we interact with associated_plannings.
                        // to keep `areEmbeddedItemsDirty` reusable we convert the updatedEvent
                        // to the expected input of the function
                        {
                            ...updatedEvent,
                            associated_plannings: (updatedEvent.embedded_planning ?? []).map((x) =>
                                ({_id: x.planning_id})
                            ),
                        } satisfies IEventItem,
                    )
                    : false;

                if (!haveLinksChanged) {
                    return [updatedEvent];
                } else {
                    // Build a map of planning IDs to their link types for new links
                    const linkTypeMap = new Map<string, IPlanningRelatedEventLinkType>();
                    const originalPlanningIds = new Set(
                        (originalEvent.associated_plannings ?? []).map((p) => p._id)
                    );

                    // Only calculate link type for newly added planning items
                    let primaryCount = 0;

                    (updates.associated_plannings ?? []).forEach((planning) => {
                        const isNewLink = !originalPlanningIds.has(planning._id);

                        if (isNewLink) {
                            // For methods that support primary links, make the first new one primary
                            if ((appConfig.planning_event_link_method === 'one_primary' ||
                                appConfig.planning_event_link_method === 'one_primary_many_secondary') &&
                                primaryCount === 0) {
                                linkTypeMap.set(planning._id, 'primary');
                                primaryCount++;
                            } else {
                                linkTypeMap.set(planning._id, 'secondary');
                            }
                        }
                    });

                    return updateLinkedPlanningsForEvent(
                        updatedEvent._id,
                        updates.associated_plannings,
                        linkTypeMap,
                    ).then((updatedPlannings) => {
                        // Update associated events, so if a link has been added/removed etags are updated
                        // after the change in planning items
                        updatedEvent.associated_plannings = updatedPlannings;

                        return [updatedEvent];
                    });
                }
            });
        });
    }
);

const updateRepetitions = (original, updates) => (
    (dispatch, getState, {api}) => (
        api.update(
            'events_update_repetitions',
            original,
            {dates: updates.dates}
        )
    )
);

const fetchEventFiles = (event) => (
    (dispatch, getState, {api}) => {
        if (!eventUtils.shouldFetchFilesForEvent(event)) {
            return Promise.resolve();
        }

        const filesInStore = selectors.general.files(getState());

        if (every(event.files, (f) => f in filesInStore)) {
            return Promise.resolve();
        }

        return api('events_files').query(
            {
                where: {$and: [{_id: {$in: event.files}}]},
            }
        )
            .then((data) => {
                if (get(data, '_items.length')) {
                    dispatch({
                        type: 'RECEIVE_FILES',
                        payload: get(data, '_items'),
                    });
                }
                return Promise.resolve();
            });
    }
);

const removeFile = (file) => (
    (dispatch, getState, {api, notify}) => (
        api('events_files').remove(file)
            .then(() => {
                dispatch({
                    type: 'REMOVE_FILE',
                    payload: file._id,
                });
            }, (err) => {
                notify.error(
                    getErrorMessage(err, gettext('Failed to remove the file from event.'))
                );
                return Promise.reject(err);
            })
    )
);

const fetchCalendars = () => (
    (dispatch, getState, {vocabularies}) => (
        vocabularies.getVocabularies()
            .then((vocabularies) => {
                const vocab = find(vocabularies, {_id: 'event_calendars'});
                const calendars = get(vocab, 'items') || [];

                dispatch(self.receiveCalendars(calendars));

                return Promise.resolve(calendars);
            }, (error) => Promise.reject(error))
    )
);

const receiveCalendars = (calendars) => ({
    type: EVENTS.ACTIONS.RECEIVE_CALENDARS,
    payload: calendars,
});

const fetchEventTemplates = () => (dispatch, getState, {api}) => {
    api('recent_events_template').query()
        .then((res) => {
            dispatch({type: EVENTS.ACTIONS.RECEIVE_EVENT_TEMPLATES, payload: res._items});
        });
};

const createEventTemplate = (item: IEventItem) => (dispatch, getState, {api, modal, notify}) => {
    modal.prompt(gettext('Template name')).then((templateName) => {
        api('events_template').query({
            where: {
                template_name: {
                    $regex: templateName,
                    $options: 'i',
                },
            },
        })
            .then((res) => {
                const doSave = () => {
                    api('events_template').save({
                        template_name: templateName,
                        based_on_event: item._id,
                        data: {
                            embedded_planning: item.associated_plannings.map((planning) => ({
                                coverages: planning.coverages.map((coverage) => ({
                                    coverage_id: coverage.coverage_id,
                                    g2_content_type: coverage.planning.g2_content_type,
                                    desk: coverage.assigned_to?.desk,
                                    user: coverage.assigned_to?.user,
                                    language: coverage.planning.language,
                                    news_coverage_status: coverage.news_coverage_status.qcode,
                                    scheduled: coverage.planning.scheduled,
                                    genre: coverage.planning.genre?.qcode,
                                    slugline: coverage.planning.slugline,
                                    ednote: coverage.planning.ednote,
                                    internal_note: coverage.planning.internal_note,
                                })),
                            })),
                        },
                    })
                        .then(() => {
                            dispatch(fetchEventTemplates());
                            dispatch(getEventsRecentTemplates());
                        }, (error) => {
                            notify.error(
                                getErrorMessage(error, gettext('Failed to save the event template'))
                            );
                            return Promise.reject(error);
                        });
                };

                const templateAlreadyExists = res._meta.total !== 0;

                if (templateAlreadyExists) {
                    modal.confirm(gettext(
                        'Template already exists. Do you want to overwrite it?'
                    ))
                        .then(() => {
                            api.remove(res._items[0], {}, 'events_template').then(doSave);
                        });
                } else {
                    doSave();
                }
            });
    });
};

const RECENT_EVENTS_TEMPLATES_KEY = 'events_templates:recent';

const addEventRecentTemplate = (field: string, templateId: IEventTemplate['_id']) => (
    (dispatch, getState, {preferencesService}) => preferencesService.get()
        .then((result = {}) => {
            result[RECENT_EVENTS_TEMPLATES_KEY] = result[RECENT_EVENTS_TEMPLATES_KEY] || {};
            result[RECENT_EVENTS_TEMPLATES_KEY][field] = result[RECENT_EVENTS_TEMPLATES_KEY][field] || [];
            result[RECENT_EVENTS_TEMPLATES_KEY][field] = result[RECENT_EVENTS_TEMPLATES_KEY][field].filter(
                (i) => i !== templateId);
            result[RECENT_EVENTS_TEMPLATES_KEY][field].unshift(templateId);
            return preferencesService.update(result);
        })
);

const getEventsRecentTemplates = () => (
    (dispatch, getState, {preferencesService}) => preferencesService.get()
        .then((result) => {
            const templates = take(result?.[RECENT_EVENTS_TEMPLATES_KEY]?.['templates'], 5);

            dispatch({type: EVENTS.ACTIONS.EVENT_RECENT_TEMPLATES, payload: templates});
        })
);

// eslint-disable-next-line consistent-this
const self = {
    loadEventsByRecurrenceId,
    spike,
    unspike,
    query,
    refetch,
    receiveEvents,
    silentlyFetchEventsById,
    cancelEvent,
    markEventCancelled,
    setEventPlannings,
    rescheduleEvent,
    updateEventTime,
    markEventPostponed,
    postponeEvent,
    loadEventDataForAction,
    getEvent,
    loadAssociatedPlannings,
    post,
    fetchEventHistory,
    unpost,
    uploadFiles,
    save,
    fetchById,
    updateRepetitions,
    fetchCalendars,
    receiveCalendars,
    fetchEventFiles,
    removeFile,
    fetchEventTemplates,
    createEventTemplate,
    addEventRecentTemplate,
    getEventsRecentTemplates,
};

export default self;
