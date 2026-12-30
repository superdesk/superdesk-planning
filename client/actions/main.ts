import {cloneDeep, get, isEmpty, isEqual, isNil, omit} from 'lodash';
import moment from 'moment';

import {appConfig} from 'appConfig';

import {IUser} from 'superdesk-api';
import {planningApi, superdeskApi} from '../superdeskApi';
import {
    EDITOR_TYPE,
    ICombinedEventOrPlanningSearchParams,
    IEditorAction,
    IEventOrPlanningItem,
    IItemUrlParams,
    ISearchFilter,
    ISearchParams,
    GROUP_LIST_BY,
    PLANNING_VIEW,
    IWebsocketMessageData,
    ITEM_TYPE,
    IEventTemplate,
    IEventItem,
} from '../interfaces';

import {
    AGENDA,
    EVENTS,
    MAIN,
    MODALS,
    PLANNING,
    POST_STATE,
    QUEUE_ITEM_PREFIX,
    WORKFLOW_STATE,
    WORKSPACE,
} from '../constants';
import {activeFilter, lastRequestParams} from '../selectors/main';
import planningUi from './planning/ui';
import planningApis from './planning/api';
import eventsUi from './events/ui';
import eventsApi from './events/api';
import autosave from './autosave';
import {
    actionUtils,
    eventUtils,
    generateTempId,
    getAutosaveItem,
    getErrorMessage,
    getItemId,
    getItemType,
    getItemTypeString,
    gettext,
    isExistingItem,
    isItemKilled,
    isItemSameAsAutosave,
    isItemSpiked,
    isPublishedItemId,
    isTemporaryId,
    lockUtils,
    modifyForClient,
    notifyError,
    planningUtils,
    shouldLockItemForEdit,
    shouldUnLockItem,
    timeUtils
} from '../utils';
import {hideModal, showModal} from './';
import {fetchSelectedAgendaPlannings} from './agenda';
import eventsPlanningUi from './eventsPlanning/ui';

import * as selectors from '../selectors';
import {validateItem} from '../validators';
import {searchParamsToOld} from '../utils/search';
import {searchAndStore} from '../api/combined';

function openForEdit(item: IEventOrPlanningItem, updateUrl: boolean = true, modal: boolean = false) {
    return (dispatch, getState) => {
        if (!isExistingItem(item)) {
            return dispatch(
                self.openEditorAction(item, 'create', updateUrl, modal)
            );
        }

        const currentSession = selectors.general.session(getState());
        const lockedItems = selectors.locks.getLockedItems(getState());
        const privileges = selectors.general.privileges(getState());
        const shouldLockItem = shouldLockItemForEdit(item, lockedItems, privileges);
        const lockedInThisSession = lockUtils.isItemLockedInThisSession(
            item,
            currentSession,
            lockedItems
        );
        const lockAction = lockUtils.getLockAction(item, lockedItems);
        const lockedForEditing = ['edit', 'add_to_planning'].indexOf(lockAction) >= 0;

        const action = (shouldLockItem || (lockedInThisSession && lockedForEditing)) ?
            'edit' :
            'read';

        dispatch(
            self.openEditorAction(item, action, updateUrl, modal)
        );
    };
}

function openEditorAction(
    item: IEventOrPlanningItem,
    action: IEditorAction,
    updateUrl: boolean = true,
    modal: boolean = false
) {
    return (dispatch, getState) => {
        const state = getState();
        const itemId = getItemId(item);
        const itemType = getItemType(item);

        const currentItemId = modal ?
            selectors.forms.currentItemIdModal(state) :
            selectors.forms.currentItemId(state);
        const currentItemType = modal ?
            selectors.forms.currentItemTypeModal(state) :
            selectors.forms.currentItemType(state);
        const currentAction = modal ?
            selectors.forms.currentItemActionModal(state) :
            selectors.forms.currentItemAction(state);

        // If the item being edited is currently opened in the Preview panel
        // then close the preview panel
        if (selectors.main.previewId(state) === itemId) {
            dispatch(self.closePreview());
        }

        // If the panel editor is currently open, then close it
        // This reset's the Editor's states, bookmarks, groups and DOM refs
        if (!modal && (
            currentItemId !== itemId ||
            currentItemType !== itemType ||
            currentAction !== action
        )) {
            dispatch(closeEditor());
        }

        dispatch({
            type: MAIN.ACTIONS.OPEN_FOR_EDIT,
            payload: {item, action, modal},
        });

        if (modal) {
            if (selectors.forms.currentItemId(getState()) === itemId) {
                dispatch(self.closeEditor());
            }
        } else if (updateUrl) {
            // Update the URL
            const {urlParams} = superdeskApi.browser.location;

            urlParams.setJson<IItemUrlParams>('edit', {
                id: itemId,
                type: itemType,
            });
        }
    };
}

const changeEditorAction = (action, modal = false) => ({
    type: MAIN.ACTIONS.CHANGE_EDITOR_ACTION,
    payload: {action, modal},
});

/**
 * Open the Editor for creating a new item, creating an Autosave entry if item values are provided
 * @param {String} itemType - The type of item to create
 * @param {Object} item - Values to add to the default values for the item
 * @param {Boolean} updateUrl - If true updates the url params
 * @param {Boolean} modal - If true, create this item in the modal editor
 */
const createNew = (itemType, item = null, updateUrl = true, modal = false) => (
    self.openEditorAction({
        _id: generateTempId(),
        type: itemType,
        ...item,
    }, 'create', updateUrl, modal)
);

function getEventsAssociatedItems(template: IEventTemplate): IEventItem['associated_plannings'] | [] {
    const embeddedPlanning = template.data?.embedded_planning;

    return embeddedPlanning
        ? embeddedPlanning.map((embedded) => ({
            _id: generateTempId(),
            slugline: template.data?.slugline,
            language: template.data?.language,
            coverages: embedded.coverages.map((coverage) => ({
                coverage_id: coverage.coverage_id,
                planning: {
                    g2_content_type: coverage.g2_content_type,
                    scheduled: coverage.scheduled,
                    language: coverage.language,
                    genre: coverage.genre ? {qcode: coverage.genre} : undefined,
                    slugline: coverage.slugline,
                    ednote: coverage.ednote,
                    internal_note: coverage.internal_note,
                },
                assigned_to: {
                    desk: coverage.desk,
                    user: coverage.user,
                },
                news_coverage_status: {
                    qcode: coverage.news_coverage_status,
                },
            })),
        }))
        : [];
}

// The dates in a template are from the original Event. Leave them empty here,
// so they can default from the dates of the new Event
function getEventCoveragesFromTemplate(template: IEventTemplate): IEventItem['coverages'] {
    const removeDueDate = <T extends {planning: any}>(item: T): T => ({
        ...item,
        planning: omit(item.planning, ['scheduled', '_scheduledTime']),
    });

    return cloneDeep(template.data.coverages).map((coverage) => ({
        ...removeDueDate(coverage),
        ...(coverage.scheduled_updates == null ? {} : {
            scheduled_updates: coverage.scheduled_updates.map(removeDueDate),
        }),
    }));
}

function createEventFromTemplate(template: IEventTemplate) {
    return self.createNew(ITEM_TYPE.EVENT, {
        ...template.data,
        ...(template.data.coverages == null ? {} : {
            coverages: getEventCoveragesFromTemplate(template),
        }),
        dates: {
            tz: template.data.dates?.tz
        },
        associated_plannings: self.getEventsAssociatedItems(template)
    });
}

const unlockAndCancel = (item, ignoreSession = false) => (
    (dispatch, getState) => {
        const state = getState();
        const itemId = getItemId(item);
        const itemType = getItemType(item);
        let promise = Promise.resolve();

        // If the item exists and is locked in this session
        // then unlock the item
        if (shouldUnLockItem(
            item,
            selectors.general.session(state),
            selectors.general.currentWorkspace(state),
            selectors.locks.getLockedItems(state),
            ignoreSession
        )) {
            promise = planningApi.locks.unlockItem(item);
            if (isExistingItem(item)) {
                promise.then(
                    () => dispatch(autosave.removeById(itemType, itemId))
                );
            }
        } else if (!isExistingItem(item)) {
            promise = dispatch(autosave.removeById(itemType, itemId));
        }

        if (itemType === ITEM_TYPE.EVENT) {
            dispatch(eventsUi.onEventEditUnlock(item));
        }

        if (selectors.forms.currentItemId(state) === itemId) {
            dispatch(self.closeEditor(false));
        } else if (selectors.forms.currentItemIdModal(state) === itemId) {
            dispatch(self.closeEditor(true));
        }

        return promise;
    }
);

const save = (original, updates, withConfirmation = true) => (
    (dispatch, getState, {notify}) => {
        const itemId = getItemId(updates);
        const itemType = getItemType(updates);
        const existingItem = !isTemporaryId(itemId);

        if (!existingItem) {
            // If this is a new item being created, then we do not need
            // the temporary ID generated, along with the lock information
            delete updates._id;
            delete updates.lock_action;
            delete updates.lock_user;
            delete updates.lock_session;
            delete updates.lock_time;
        }

        let promise;
        let confirmation = withConfirmation;

        switch (itemType) {
        case ITEM_TYPE.EVENT:
            promise = dispatch(eventsUi.save(original, updates, confirmation));
            confirmation = false;
            break;
        case ITEM_TYPE.PLANNING:
            confirmation = false;
            promise = dispatch(planningUi.save(original, updates));
            break;
        default:
            promise = Promise.reject(
                gettext(
                    'Failed to save, could not find the item {{itemType}}!',
                    {itemType: itemType}
                )
            );
            break;
        }

        return promise
            .then((savedItems) => {
                // This occurs during an 'Ignore/Cancel/Save' from ModalEditor
                // And the user clicks on 'Cancel'
                if (!savedItems) {
                    return Promise.resolve();
                }

                let savedItem = Array.isArray(savedItems) ? savedItems[0] : savedItems;

                savedItem = modifyForClient(savedItem);

                if (!confirmation && [ITEM_TYPE.EVENT, ITEM_TYPE.PLANNING].indexOf(itemType) >= 0) {
                    const typeString = getItemTypeString(savedItem);

                    if (existingItem) {
                        notify.success(
                            gettext(
                                'The {{ itemType }} has been saved',
                                {itemType: typeString}
                            )
                        );
                    } else {
                        notify.success(
                            gettext(
                                '{{ itemType }} created',
                                {itemType: typeString}
                            )
                        );
                    }
                }

                switch (itemType) {
                case ITEM_TYPE.EVENT:
                    dispatch(
                        eventsApi.receiveEvents([savedItem])
                    );
                    break;
                case ITEM_TYPE.PLANNING:
                    dispatch(
                        planningApis.receivePlannings([savedItem])
                    );
                    break;
                }

                return Promise.resolve(savedItem);
            }, (error) => {
                notify.error(
                    getErrorMessage(
                        error,
                        gettext(
                            'Failed to save the {{itemType}}!',
                            {itemType: getItemTypeString(original)}
                        )
                    )
                );

                return Promise.reject(error);
            });
    }
);

const unpost = (original, updates = {}, withConfirmation = true) => (
    (dispatch, getState, {notify}) => {
        let promise;
        let confirmation = withConfirmation;

        updates.pubstatus = POST_STATE.CANCELLED;

        switch (getItemType(original)) {
        case ITEM_TYPE.EVENT:
            confirmation = withConfirmation &&
                (get(original, 'recurrence_id') || eventUtils.eventHasPlanning(original));
            promise = dispatch(confirmation ?
                eventsUi.postWithConfirmation(original, updates, false) :
                eventsApi.unpost(original, updates)
            );
            break;
        case ITEM_TYPE.PLANNING:
            confirmation = false;
            promise = dispatch(planningApis.unpost(original, updates));
            break;
        default:
            promise = Promise.reject(
                gettext('Failed to unpost, could not find the item type!')
            );
        }

        const typeString = getItemTypeString(original);

        return promise
            .then(
                (rtn) => {
                    if (!confirmation) {
                        notify.success(
                            gettext(
                                'The {{ itemType }} has been unposted',
                                {itemType: typeString}
                            )
                        );
                    }
                    return Promise.resolve(rtn);
                },
                (error) => {
                    notifyError(
                        notify,
                        error,
                        gettext(
                            'Failed to unpost the {{ itemType }}',
                            {itemType: typeString}
                        )
                    );
                    return Promise.reject(error);
                }
            );
    }
);

const post = (original, updates = {}, withConfirmation = true) => (
    (dispatch, getState, {notify}) => {
        let promise;
        let confirmation = withConfirmation;

        updates.pubstatus = POST_STATE.USABLE;

        switch (getItemType(original)) {
        case ITEM_TYPE.EVENT:
            confirmation = withConfirmation && get(original, 'recurrence_id');
            promise = dispatch(confirmation ?
                eventsUi.postWithConfirmation(original, updates, true) :
                eventsApi.post(original, updates)
            );
            break;
        case ITEM_TYPE.PLANNING:
            confirmation = false;
            promise = dispatch(eventsUi.openEventPostModal(
                original,
                updates,
                true,
                null,
                {},
                original,
                planningApis.post.bind(null, original, updates)));
            break;
        default:
            promise = Promise.reject(
                gettext('Failed to post, could not find the item type!')
            );
            break;
        }

        const typeString = getItemTypeString(original);

        return promise
            .then(
                (rtn) => {
                    let failedPlanningIds, item;

                    if (Array.isArray(rtn) && rtn.length === 2) {
                        [item, {failedPlanningIds}] = rtn;
                    } else {
                        item = rtn;
                        failedPlanningIds = [];
                    }

                    if (!confirmation && item) {
                        notify.success(
                            gettext(
                                'The {{ itemType }} has been posted',
                                {itemType: typeString}
                            )
                        );
                    }
                    failedPlanningIds?.map((failedItem) => notifyError(
                        notify,
                        failedItem,
                        gettext('Some related planning item post validation failed')));

                    return Promise.resolve(item);
                },
                (error) => {
                    notifyError(
                        notify,
                        error,
                        gettext(
                            'Failed to post the {{ itemType }}',
                            {itemType: typeString}
                        )
                    );
                    return Promise.reject(error);
                }
            );
    }
);

const openConfirmationModal = ({title, body, okText, showIgnore, action, ignore, autoClose}) => (
    (dispatch) => (
        dispatch(showModal({
            modalType: MODALS.CONFIRMATION,
            modalProps: {
                title,
                body,
                okText,
                showIgnore,
                action,
                ignore,
                autoClose,
            },
        }))
    )
);

const saveAutosave = (item, withConfirmation = true, updateMethod) => (
    (dispatch, getState) => {
        const itemType = getItemType(item);
        const autosaveData = getAutosaveItem(
            selectors.forms.autosaves(getState()),
            itemType,
            getItemId(item)
        );

        if (!autosaveData) {
            return Promise.resolve(item);
        }

        const updatedItem = {
            ...item,
            ...autosaveData,
        };

        if (itemType === ITEM_TYPE.EVENT) {
            updatedItem.update_method = updateMethod;
        }

        return dispatch(self.save(
            item,
            updatedItem,
            withConfirmation
        ));
    }
);

const isItemValid = (diff) => (
    (dispatch, getState) => {
        const profileName = getItemType(diff);
        const formProfiles = selectors.forms.profiles(getState());
        const errors = {};
        const messages = [];

        dispatch(validateItem({
            profileName,
            diff,
            formProfiles,
            errors,
            messages,
        }));

        return isEqual(errors, {});
    }
);

const openActionModalFromEditor = (original, title, action) => (
    (dispatch, getState) => {
        const lockedItems = selectors.locks.getLockedItems(getState());
        const itemLock = lockUtils.getLock(original, lockedItems);

        const itemId = getItemId(original);
        const itemType = getItemType(original);
        const autosaveData = getAutosaveItem(
            selectors.forms.autosaves(getState()),
            itemType,
            itemId
        );

        const isOpenInEditor = selectors.forms.currentItemId(getState()) === itemId;
        const isOpenInModal = selectors.forms.currentItemIdModal(getState()) === itemId;

        // Unlock the item and change the Editor to read-only (if it's currently open)
        // This helps to clear the Editor states before performing the action
        const unlockAndSetEditorReadOnly = (itemToUnlock) => (
            Promise.all([
                planningApi.locks.unlockItem(itemToUnlock),
                (isOpenInEditor || isOpenInModal) ?
                    dispatch(self.changeEditorAction('read', isOpenInModal)) :
                    Promise.resolve(),
            ])
                .then((results) => modifyForClient(results[0]))
        );

        if (!itemLock) {
            return action(original, itemLock, isOpenInEditor, isOpenInModal);
        } else if (!autosaveData || isItemSameAsAutosave(
            original,
            autosaveData,
            selectors.events.storedEvents(getState()),
            selectors.planning.storedPlannings(getState())
        )) {
            return unlockAndSetEditorReadOnly(original)
                .then((unlockedItem) => action(
                    unlockedItem,
                    itemLock,
                    isOpenInEditor,
                    isOpenInModal
                ));
        }

        // Check if item has errors
        const isOpenForEditing = isOpenInEditor || isOpenInModal;
        const isKilled = isItemKilled(original);
        const hasErrors = !dispatch(self.isItemValid({
            ...original,
            ...autosaveData,
        }));

        const unlockAndRunAction = (updatedItem, removeAutosave = false) => (
            unlockAndSetEditorReadOnly(updatedItem)
                .then((unlockedItem) => {
                    if (autosaveData && removeAutosave) {
                        dispatch(autosave.remove(autosaveData));
                    }

                    dispatch(hideModal());
                    return action(
                        unlockedItem,
                        itemLock,
                        isOpenInEditor,
                        isOpenInModal
                    );
                })
        );

        const onGoTo = !isOpenForEditing ?
            () => {
                dispatch(hideModal());
                return dispatch(self.openForEdit(
                    original,
                    !isOpenInModal,
                    isOpenInModal
                ));
            } :
            null;

        const onSave = isOpenForEditing && (!isKilled && !hasErrors) ?
            (withConfirmation, updateMethod) =>
                dispatch(self.saveAutosave(original, withConfirmation, updateMethod))
                    .then(unlockAndRunAction) :
            null;

        const onSaveAndPost = isOpenForEditing && (isKilled && !hasErrors) ?
            (withConfirmation, updateMethod) =>
                dispatch(self.saveAutosave(
                    {
                        ...original,
                        state: WORKFLOW_STATE.SCHEDULED,
                        pubstatus: POST_STATE.USABLE,
                    },
                    withConfirmation,
                    updateMethod
                ))
                    .then(unlockAndRunAction) :
            null;

        return dispatch(self.openIgnoreCancelSaveModal({
            itemId: itemId,
            itemType: itemType,
            onCancel: () => dispatch(hideModal()),
            onIgnore: unlockAndRunAction.bind(null, original, true),
            onGoTo: onGoTo,
            onSave: onSave,
            onSaveAndPost: onSaveAndPost,
            autoClose: false,
            title: title,
        }));
    }
);

interface IOpenIgnoreCancelSaveModalProps {
    itemId: IEventOrPlanningItem['_id'];
    itemType: IEventOrPlanningItem['type'];
    onCancel?(): void;
    onIgnore(): void;
    onSave?(): void;
    onGoTo(): void;
    onSaveAndPost?(): void;
    title?: string;
    autoClose?: boolean;
}

const openIgnoreCancelSaveModal = ({
    itemId,
    itemType,
    onCancel,
    onIgnore,
    onSave,
    onGoTo,
    onSaveAndPost,
    title,
    autoClose = true,
}: IOpenIgnoreCancelSaveModalProps) => (
    (dispatch, getState) => {
        const autosaveData = getAutosaveItem(
            selectors.forms.autosaves(getState()),
            itemType,
            itemId
        ) || {};

        if (
            itemId
            && isItemSameAsAutosave(
                {
                    _id: itemId,
                    type: itemType,
                },
                autosaveData,
                selectors.events.storedEvents(getState()),
                selectors.planning.storedPlannings(getState()),
            )
        ) {
            return onIgnore();
        }

        const storedItems = itemType === ITEM_TYPE.EVENT ?
            selectors.events.storedEvents(getState()) :
            selectors.planning.storedPlannings(getState());
        const item = storedItems[itemId] ?? {};

        if (!isExistingItem(item)) {
            delete item._id;
        }

        let promise = Promise.resolve(item);

        if (itemType === ITEM_TYPE.EVENT && eventUtils.isEventRecurring(item)) {
            promise = searchAndStore({
                recurrence_id: item.recurrence_id,
                max_results: appConfig.max_recurrent_events,
                only_future: false,
            }).then((relatedEvents) => ({
                ...item,
                _recurring: relatedEvents.filter((item) => item.type === 'event') ?? [item],
                _events: [],
                _originalEvent: item,
            }));
        }

        return promise.then((itemWithAssociatedData) => (
            dispatch(showModal({
                modalType: MODALS.IGNORE_CANCEL_SAVE,
                modalProps: {
                    item: itemWithAssociatedData,
                    updates: autosaveData,
                    onCancel: onCancel,
                    onIgnore: onIgnore,
                    onSave: onSave,
                    onGoTo: onGoTo,
                    onSaveAndPost: onSaveAndPost,
                    title: title,
                    autosaveData: autosaveData,
                    autoClose: autoClose,
                },
            }))
        ));
    }
);

const closePreviewAndEditorForItems = (items, actionMessage = null, field = '_id', unlock = false) => (
    (dispatch, getState, {notify}) => {
        const previewId = selectors.main.previewId(getState());
        const editId = selectors.forms.currentItemId(getState());

        if (previewId && items.find((i) => get(i, field) === previewId)) {
            dispatch(self.closePreview());

            if (actionMessage != null && actionMessage.length > 0) {
                notify.warning(actionMessage);
            }
        }

        if (editId) {
            const itemInEditor = items.find((i) => get(i, field) === editId);

            if (itemInEditor) {
                if (!unlock) {
                    dispatch(self.closeEditor());
                } else {
                    dispatch(self.unlockAndCancel(itemInEditor));
                }
            }

            if (actionMessage != null && actionMessage.length > 0) {
                notify.warning(actionMessage);
            }
        }

        items.forEach((item) => {
            const itemType = (get(item, field) in selectors.planning.storedPlannings(getState())) ?
                ITEM_TYPE.PLANNING : ITEM_TYPE.EVENT;
            const autoSaves = selectors.forms.autosaves(getState());

            if (getAutosaveItem(autoSaves, itemType, item[field])) {
                dispatch(autosave.removeLocalAutosave({
                    _id: item[field],
                    type: itemType,
                }));
            }
        });

        return Promise.resolve();
    }
);

// Action to fetch data from events, planning or both.
function filter(ftype?: PLANNING_VIEW) {
    return (dispatch, getState) => {
        const {urlParams} = superdeskApi.browser.location;
        const isNewSearch = urlParams.getBoolean('isNewSearch', false);
        const groupListBy = (urlParams.getString('groupListBy') as GROUP_LIST_BY) ||
            GROUP_LIST_BY.DATE;
        const filterType = ftype ||
            (urlParams.getString('filter') as PLANNING_VIEW) ||
            activeFilter(getState());

        // Set the Redux/URL params for `filter`
        dispatch({
            type: MAIN.ACTIONS.FILTER,
            payload: filterType,
        });
        urlParams.setString('filter', filterType);

        // Set the Redux/URL params for `groupListBy`
        dispatch({
            type: MAIN.ACTIONS.SET_LIST_GROUP_BY,
            payload: groupListBy,
        });
        urlParams.setString('groupListBy', groupListBy);

        const previousParams = omit(lastRequestParams(getState()) || {}, 'page');
        const searchParams = omit(urlParams.getJson('searchParams', {}), 'page');
        let params = previousParams;

        if (filterType === urlParams.getString('filter') && isEmpty(previousParams) || isNewSearch) {
            params = searchParams;
        }

        if (get(params, 'advancedSearch.dates')) {
            params.advancedSearch = eventUtils.modifyForClient(get(params, 'advancedSearch'));
        }


        return dispatch(self._filter(filterType, params));
    };
}

/**
 * Action to fetch data from events, planning or both.
 * @param {string} filterType - type of filter
 * @param {Object} params - Search params from advanced search
 * @return {Object} - returns Promise
 */
function _filter(filterType: PLANNING_VIEW, params: ICombinedEventOrPlanningSearchParams = {}) {
    return (dispatch, getState, {$location, notify}) => {
        const {urlParams} = superdeskApi.browser.location;
        let promise = Promise.resolve();
        const lastParams = selectors.main.lastRequestParams(getState());
        const currentFilterId: ISearchFilter['_id'] = urlParams.getString('eventsPlanningFilter');

        if (currentFilterId != undefined || filterType === PLANNING_VIEW.COMBINED) {
            promise = planningApi.ui.list.changeFilterId(currentFilterId, params);
        } else if (filterType === PLANNING_VIEW.EVENTS) {
            const calendar = $location.search().calendar ||
                get(lastParams, 'calendars[0]', null) ||
                (get(lastParams, 'noCalendarAssigned', false) ?
                    {qcode: EVENTS.FILTER.NO_CALENDAR_ASSIGNED} :
                    {qcode: EVENTS.FILTER.ALL_CALENDARS}
                );

            promise = planningApi.ui.list.changeCalendarId(
                calendar.qcode,
                params
            );
        } else if (filterType === PLANNING_VIEW.PLANNING) {
            const searchAgenda = $location.search().agenda ||
                get(lastParams, 'agendas[0]', null) ||
                (get(lastParams, 'noAgendaAssigned', false) ?
                    AGENDA.FILTER.NO_AGENDA_ASSIGNED :
                    AGENDA.FILTER.ALL_PLANNING
                );

            promise = planningApi.ui.list.changeAgendaId(
                searchAgenda,
                params
            );
        }

        return promise.catch((error) => {
            notify.error(gettext('Failed to run the query'));
            return Promise.reject(error);
        });
    };
}

const loadMore = (filterType) => (
    (dispatch, getState, {notify}) => {
        if (!filterType) {
            const errMessage = gettext('Cannot load more data as filter type is not selected.');

            notify.error(errMessage);
            return Promise.reject(errMessage);
        }

        let promise = Promise.resolve();

        dispatch(self.setUnsetLoadingIndicator(true));
        if (filterType === MAIN.FILTERS.EVENTS) {
            promise = dispatch(eventsUi.loadMore());
        } else if (filterType === MAIN.FILTERS.PLANNING) {
            promise = dispatch(planningUi.loadMore());
        } else if (filterType === MAIN.FILTERS.COMBINED) {
            promise = dispatch(eventsPlanningUi.loadMore());
        }

        return promise
            .then(
                (results) => Promise.resolve(results),
                (error) => {
                    notify.error(gettext('Cannot load more data. Failed to run the query.'));
                    return Promise.reject(error);
                }
            )
            .finally(() => {
                dispatch(self.setUnsetLoadingIndicator(false));
            });
    }
);

/**
 * Action to search based on the search parameters
 * @param {string} fulltext - Fulltext search
 * @param {Object} currentSearch - Search params from advanced search
 * @return {Object} - returns Promise
 */
const search = (fulltext, currentSearch = undefined) => (
    (dispatch, getState, {notify}) => {
        let filterType = activeFilter(getState());

        if (!filterType) {
            const errMessage = gettext('Cannot search as filter type is not selected.');

            notify.error(errMessage);
            return Promise.reject(errMessage);
        }

        const previousParams = lastRequestParams(getState());
        const advancedSearch = currentSearch || previousParams.currentSearch || {};
        const dates = get(advancedSearch, 'advancedSearch.dates') || {};

        // If an end date has been provided without a start date
        // then default the start date to 1 day before the end date
        if (!dates.range && !dates.start && dates.end) {
            dates.start = moment(dates.end).subtract(1, 'days');
        }

        const params = {
            ...previousParams,
            page: 1,
            fulltext: !isNil(fulltext) ? fulltext : previousParams.fulltext,
            ...advancedSearch,
        };

        let promise = Promise.resolve();

        dispatch(self.setUnsetLoadingIndicator(true));
        if (filterType === MAIN.FILTERS.EVENTS) {
            promise = dispatch(eventsUi.fetchEvents(params));
        } else if (filterType === MAIN.FILTERS.PLANNING) {
            promise = dispatch(fetchSelectedAgendaPlannings(params));
        } else if (filterType === MAIN.FILTERS.COMBINED) {
            promise = dispatch(eventsPlanningUi.fetch(params));
        }

        dispatch(self.setUnsetUserInitiatedSearch(true));
        return promise
            .then(
                (results) => Promise.resolve(results),
                (error) => {
                    notify.error(gettext('Failed to run the query..'));
                    return Promise.reject(error);
                }
            )
            .finally(() => {
                dispatch(self.setUnsetUserInitiatedSearch(false));
                dispatch(self.setUnsetLoadingIndicator(false));
            });
    }
);

function searchAdvancedSearch(params: ISearchParams, activeFilter: string) {
    return (dispatch) => {
        const oldParams = searchParamsToOld(params, activeFilter);

        return dispatch(search(params.full_text, oldParams));
    };
}

/**
 * Action to clear the search parameters and reload.
 * @return {function(*, *)}
 */
const clearSearch = () => (
    (dispatch, getState) => {
        let filterType = activeFilter(getState());

        dispatch({
            type: MAIN.ACTIONS.CLEAR_SEARCH,
            payload: filterType,
        });

        return dispatch(self._filter(filterType));
    }
);

const setTotal = (filter, total) => ({
    type: MAIN.ACTIONS.SET_TOTAL,
    payload: {
        filter,
        total,
    },
});


const setUnsetLoadingIndicator = (value = false) => ({
    type: MAIN.ACTIONS.SET_UNSET_LOADING_INDICATOR,
    payload: value,
});

const setUnsetUserInitiatedSearch = (value) => ({
    type: MAIN.ACTIONS.SET_UNSET_USER_INITIATED_SEARCH,
    payload: value,
});

/**
 * Action to close the editor and update the URL
 */
const closeEditor = (modal = false) => (
    (dispatch, getState, {$timeout, $location}) => {
        dispatch({
            type: MAIN.ACTIONS.CLOSE_EDITOR,
            payload: modal,
        });

        planningApi.editor(modal ? EDITOR_TYPE.POPUP : EDITOR_TYPE.INLINE)
            .events.onEditorClosed();

        if (!modal) {
            // Update the URL
            $timeout(() => $location.search('edit', null));
        }
    }
);

/**
 * Action to open the preview panel and update the URL
 * @param {object} item - The item to open. Must have _id and type attributes
 */
const openPreview = (item, focusPreview?: boolean) => (
    (dispatch, getState, {$timeout, $location}) => {
        const currentPreviewId = selectors.main.previewId(getState());
        const maybeFocusPreview = () => {
            if (focusPreview !== true) {
                return;
            }

            const el = document.querySelector('#preview-content');

            if (el instanceof HTMLElement) {
                el.focus();
            }
        };

        if (currentPreviewId === item._id) {
            maybeFocusPreview();
            return;
        }

        dispatch({type: MAIN.ACTIONS.PREVIEW_LOADING_START});
        dispatch({
            type: MAIN.ACTIONS.SET_PREVIEW_ITEM,
            payload: {
                itemId: item._id,
                itemType: item.type,
            },
        });

        if (!isPublishedItemId(item._id)) {
            // Update the URL
            $timeout(() => $location.search('preview', JSON.stringify({id: item._id, type: item.type})));
        }

        setTimeout(maybeFocusPreview, 200);
    }
);

/**
 * Action to close the preview panel and update the URL
 */
const closePreview = () => (
    (dispatch, getState, {$timeout, $location}) => {
        if (selectors.main.publishQueuePreviewItem(getState())) {
            $timeout(() => $location.search('_id', null));
        }

        dispatch({type: MAIN.ACTIONS.CLOSE_PREVIEW});

        // Update the URL
        $timeout(() => $location.search('preview', null));
    }
);

/**
 * Action to fetch an Event or Planning by its ID
 * If the itemId or itemType is not supplied then an empty object is returned
 * @param {string} itemId - The ID of the item to fetch
 * @param {string} itemType - The type of the item to fetch
 * @param {boolean} force - Force using the API instead of Redux store
 */
const fetchById = (itemId, itemType, force = false) => (
    (dispatch) => {
        if (itemId !== null && !isTemporaryId(itemId)) {
            if (itemType === ITEM_TYPE.EVENT) {
                return dispatch(eventsApi.fetchById(itemId, {force}));
            } else if (itemType === ITEM_TYPE.PLANNING) {
                return dispatch(planningApis.fetchById(itemId, {force}));
            }
        }

        return Promise.resolve(null);
    }
);

/**
 * Action to load an item for a specific action (preview/edit).
 * Will dispatch the *_LOADING_START/*_LOADING_COMPLETE actions on start/finish of the action.
 * These actions will indicate to the preview panel/editor that the item is currently loading.
 * This action is executed from the PreviewPanel/Editor React components.
 * This action won't be hit on Editor Modal.
 * @param {string} itemId - The ID of the item to load
 * @param {string} itemType - The type of item to load (ITEM_TYPE.EVENT/ITEM_TYPE.PLANNING)
 * @param {string} action - The action the item is for (MAIN.PREVIEW/MAIN.EDIT)
 */
const loadItem = (itemId, itemType, action) => (
    (dispatch, getState, {notify}) => {
        if (action !== MAIN.PREVIEW && action !== MAIN.EDIT) {
            let error = `Unknown action "${action}"`;

            notify.error(error);
            return Promise.reject(error);
        } else if (itemType !== ITEM_TYPE.EVENT && itemType !== ITEM_TYPE.PLANNING) {
            let error = `Unknown item type "${itemType}"`;

            notify.error(error);
            return Promise.reject(error);
        }

        if (action === MAIN.PREVIEW) {
            dispatch({type: MAIN.ACTIONS.PREVIEW_LOADING_START});
        } else if (action === MAIN.EDIT) {
            dispatch({type: MAIN.ACTIONS.EDIT_LOADING_START});
        }

        return dispatch(self.fetchById(itemId, itemType))
            .then(
                (item) => Promise.resolve(item),
                (error) => {
                    notify.error(
                        getErrorMessage(error, 'Failed to load the item')
                    );
                    return Promise.reject(error);
                }
            )
            .finally(() => {
                if (action === MAIN.PREVIEW) {
                    dispatch({type: MAIN.ACTIONS.PREVIEW_LOADING_COMPLETE});
                } else if (action === MAIN.EDIT) {
                    dispatch({type: MAIN.ACTIONS.EDIT_LOADING_COMPLETE});
                }
            });
    }
);

/**
 * Action to open Modals based on the locks being held by the current session
 */
const openFromLockActions = () => (
    (dispatch, getState) => {
        const sessionLastLock = selectors.locks.getLastSessionLock(getState());

        if (get(sessionLastLock, 'action')) {
            const action = Object.values(Object.assign({},
                PLANNING.ITEM_ACTIONS,
                EVENTS.ITEM_ACTIONS)).filter((a) => a.lock_action == sessionLastLock.action);

            if (action.length > 0) {
                /* get the item we're operating on */
                dispatch(self.fetchById(sessionLastLock.item_id, sessionLastLock.item_type)).then((item) => {
                    actionUtils.getActionDispatches({
                        dispatch: dispatch, eventOnly: false,
                        planningOnly: false
                    })[action[0].actionName](item, false, false);
                });
            }
        }
    }
);

/**
 * Action to open either the PreviewPanel or Editor based on the item ID and Type
 * from either the URL params or the redux-store
 * @param {string} action - The action to load the item for (MAIN.PREVIEW/MAIN.EDIT)
 */
const openFromURLOrRedux = (action) => (
    (dispatch, getState, {$location}) => {
        let item;
        const itemSearch = get($location.search(), action) || null;

        if (itemSearch) {
            item = JSON.parse(itemSearch);
        } else if (action === MAIN.PREVIEW) {
            item = {
                id: selectors.main.previewId(getState()),
                type: selectors.main.previewType(getState()),
            };
        } else if (action === MAIN.EDIT) {
            item = {
                id: selectors.forms.currentItemId(getState()),
                type: selectors.forms.currentItemType(getState()),
            };
        }

        if (item.id && item.type) {
            const isNewItem = isTemporaryId(item.id);

            // Make sure the item is loaded into the redux store
            // before loading the preview or editor
            if (isNewItem && action === MAIN.EDIT) {
                const baseItem = {
                    _id: item.id,
                    type: item.type,
                };

                dispatch(self.openForEdit(baseItem));
                return Promise.resolve(baseItem);
            } else if (!isNewItem) {
                return dispatch(self.fetchById(item.id, item.type))
                    .then((loadedItem) => {
                        if (action === MAIN.EDIT) {
                            dispatch(self.openForEdit(loadedItem));
                        } else if (action === MAIN.PREVIEW) {
                            dispatch(self.openPreview(loadedItem));
                        }

                        return Promise.resolve(loadedItem);
                    });
            }
        }

        // Remove the item from the URL
        $location.search(action, null);
        return Promise.resolve();
    }
);

const setJumpInterval = (value) => ({
    type: MAIN.ACTIONS.SET_JUMP_INTERVAL,
    payload: value,
});

const jumpTo = (direction) => (
    (dispatch, getState) => {
        let newStart;

        if (direction === MAIN.JUMP.TODAY) {
            newStart = null;
        } else {
            const jumpInterval = selectors.main.currentJumpInterval(getState());
            const currentStartFilter = selectors.main.currentStartFilter(getState());

            if (jumpInterval === MAIN.JUMP.DAY) {
                newStart = direction === MAIN.JUMP.BACK ?
                    currentStartFilter.clone().subtract(1, 'd') :
                    currentStartFilter.clone().add(1, 'd');
            } else if (jumpInterval === MAIN.JUMP.WEEK) {
                newStart = direction === MAIN.JUMP.FORWARD ?
                    timeUtils.getStartOfNextWeek(currentStartFilter, appConfig.start_of_week) :
                    timeUtils.getStartOfPreviousWeek(currentStartFilter, appConfig.start_of_week);
            } else if (jumpInterval === MAIN.JUMP.MONTH) {
                newStart = direction === MAIN.JUMP.FORWARD ?
                    timeUtils.getStartOfNextMonth(currentStartFilter) :
                    timeUtils.getStartOfPreviousMonth(currentStartFilter);
            }
        }

        dispatch(self.setStartFilter(newStart));
    }
);

/**
 * Set the date the list starts on, `null` means today
 */
const setStartFilter = (start) => (
    (dispatch, getState) => {
        // Without a date the list starts on `planning_default_start_date`,
        // so today must be set explicitly if that is another day
        const today = appConfig.planning_default_start_date === MAIN.DATE_RANGE.TOMORROW ? moment() : null;

        dispatch({
            type: MAIN.ACTIONS.JUMP_TO,
            payload: start ?? today,
        });

        dispatch(self.search(
            selectors.main.fullText(getState()),
            {advancedSearch: selectors.main.currentAdvancedSearch(getState())}
        ));
    }
);

const notifyValidationErrors = (messages) => (
    (dispatch, getState, {notify}) => {
        messages.forEach((message) => notify.error(message));
    }
);

const fetchItemHistory = (item) => (
    (dispatch, getState) => {
        let historyDispatch;
        const previewId = selectors.main.previewId(getState());
        const editId = selectors.forms.currentItemId(getState());
        const editIdModal = selectors.forms.currentItemIdModal(getState());

        if (!isExistingItem(item) || ![previewId, editIdModal, editId].includes(item._id)) {
            return Promise.resolve();
        }

        switch (getItemType(item)) {
        case ITEM_TYPE.EVENT:
            historyDispatch = eventsApi.fetchEventHistory;
            break;
        case ITEM_TYPE.PLANNING:
            historyDispatch = planningApis.fetchPlanningHistory;
            break;
        }

        return dispatch(historyDispatch(item._id)).then((historyItems) => {
            if (editId === item._id) {
                dispatch({
                    type: MAIN.ACTIONS.RECEIVE_EDITOR_ITEM_HISTORY,
                    payload: {
                        items: historyItems,
                        modal: false,
                    },
                });
            }

            if (previewId === item._id) {
                dispatch({
                    type: MAIN.ACTIONS.RECEIVE_PREVIEW_ITEM_HISTORY,
                    payload: historyItems,
                });
            }

            if (editIdModal === item._id) {
                dispatch({
                    type: MAIN.ACTIONS.RECEIVE_EDITOR_ITEM_HISTORY,
                    payload: {
                        items: historyItems,
                        modal: true,
                    },
                });
            }

            return Promise.resolve();
        });
    }
);

/**
 * Action to reset the initial values in the editor
 * @param {Object} item - planning or event item from store
 * @param {string} action - The action to take on the item
 */
const reloadEditor = (item, action) => (
    (dispatch, getState) => {
        if (item._id === selectors.forms.currentItemId(getState())) {
            dispatch(self.changeEditorAction(action, false));
        } else if (item._id === selectors.forms.currentItemIdModal(getState())) {
            dispatch(self.changeEditorAction(action, true));
        }
    }
);

function getItemUnlockModalBodyText(itemType: IEventOrPlanningItem['type'], fromIngest: boolean, user?: IUser) {
    const {localization} = superdeskApi;

    if (fromIngest) {
        return itemType === 'event' ?
            localization.gettext('The Event you were editing was updated via ingest') :
            localization.gettext('The Planning item you were editing was updated via ingest');
    } else if (user != null) {
        const params = {userName: user.display_name};

        return itemType === 'event' ?
            localization.gettext('The Event you were editing was unlocked by "{{ userName }}"', params) :
            localization.gettext('The Planning item you were editing was unlocked by "{{ userName }}"', params);
    }

    return itemType === 'event' ?
        localization.gettext('The Event you were editing was unlocked') :
        localization.gettext('The Planning item you were editing was unlocked');
}

/**
 * Action to reset the initial values in the editor
 * @param {object} data - data from unlock notification
 * @param {object} item - item in store
 * @param {string} itemType - type of item, event or planning
 */
function onItemUnlocked(
    data: IWebsocketMessageData['ITEM_UNLOCKED'],
    item: IEventOrPlanningItem,
    itemType: ITEM_TYPE,
) {
    return (dispatch, getState) => {
        const state = getState();
        const lockedItems = selectors.locks.getLockedItems(state);
        const itemLock = lockUtils.getLock(item, lockedItems);
        const sessionId = selectors.general.session(state).sessionId;

        const editorItemId = selectors.forms.currentItemId(state);
        const editorModalItemId = selectors.forms.currentItemIdModal(state);
        const itemId = getItemId(item);

        planningApi.locks.setItemAsUnlocked(data);

        if (editorItemId === itemId || editorModalItemId === itemId) {
            dispatch(self.changeEditorAction(
                'read',
                editorModalItemId === itemId
            ));
        }

        // If this is the event item currently being edited, show popup notification
        if (itemLock !== null &&
            data.lock_session !== sessionId &&
            itemLock.session === sessionId
        ) {
            const user = selectors.general.users(state).find((u) => u._id === data.user);
            const autoSaves = selectors.forms.autosaves(state);
            const autoSaveInStore = get(autoSaves, `${itemType}['${data.item}']`);

            if (autoSaveInStore) {
                // Delete the changes from the local redux
                dispatch(autosave.removeLocalAutosave(autoSaveInStore));
            }
            if (selectors.general.getActionModalItemId(state) === item._id) {
                // This item has an action modal open, such as 'Spike <item>'
                // Close it now, so the 'Item Unlocked' Modal will be the only one in the Modal stack
                dispatch(hideModal());
            }

            dispatch(showModal({
                modalType: MODALS.NOTIFICATION_MODAL,
                modalProps: {
                    title: gettext('Item Unlocked'),
                    body: getItemUnlockModalBodyText(item.type, data.from_ingest, user),
                },
            }));

            if (getItemType(item) === ITEM_TYPE.PLANNING && selectors.general.currentWorkspace(state)
                === WORKSPACE.AUTHORING) {
                dispatch(self.closePreviewAndEditorForItems([item]));
            }
        }
    };
}

/**
 * Action to fetch data from published planning version
 * @param {object} item - published queue item
 */
const fetchQueueItem = (item) => (
    (dispatch, getState, {api, notify}) => {
        const itemId = get(item, 'item_id');
        const itemType = get(item, 'content_type');
        const itemVersion = get(item, 'item_version');
        const uniqueKey = `${QUEUE_ITEM_PREFIX}--${itemId}--${itemVersion}`;
        let storedItem = null;

        if (itemType === ITEM_TYPE.EVENT) {
            storedItem = get(selectors.events.storedEvents(getState()), `[${uniqueKey}]`, null);
        } else if (itemType === ITEM_TYPE.PLANNING) {
            storedItem = get(selectors.planning.storedPlannings(getState()), `[${uniqueKey}]`, null);
        } else {
            return Promise.reject();
        }
        if (storedItem) {
            return Promise.resolve(storedItem);
        }

        return api('published_planning').query({
            size: 1,
            where: JSON.stringify({$and: [{item_id: itemId}, {version: itemVersion}, {type: itemType}]}),
            embedded: {files: 1},
        })
            .then((results) => {
                if (get(results, '_items.length', 0) > 0) {
                    const publishedItem = get(results, '_items[0].published_item', null);

                    if (publishedItem) {
                        // set the _id as unique key
                        publishedItem._id = uniqueKey;
                        publishedItem.item_id = itemId;
                        if (itemType === ITEM_TYPE.EVENT) {
                            eventUtils.modifyForClient(publishedItem);
                            dispatch(eventsApi.receiveEvents([publishedItem]));
                        } else {
                            planningUtils.modifyForClient(publishedItem);
                            dispatch(planningApis.receivePlannings([publishedItem]));
                        }
                    }
                    return Promise.resolve(publishedItem);
                }
                return Promise.resolve({});
            }, (error) => {
                notify.error(
                    getErrorMessage(error, gettext('Failed to get the queue item'))
                );
                return Promise.reject();
            });
    }
);

/**
 * Action to fetched published item and open the preview.
 * @param {object} item - published queue item
 */
const fetchQueueItemAndPreview = (item) => (
    (dispatch) => (
        dispatch(self.fetchQueueItem(item))
            .then(
                (publishedItem) => dispatch(self.openPreview(publishedItem)),
                (error) => Promise.reject(error)
            )
    )
);

/**
 * Action to set the queue item.
 * @param {object} item - published queue item
 */
const onQueueItemChange = (item) => (
    (dispatch) => (
        dispatch({
            type: MAIN.ACTIONS.SET_PUBLISH_QUEUE_ITEM,
            payload: item,
        })
    )
);

/**
 * Action to close the publish queue item preview
 */
const closePublishQueuePreviewOnWorkspaceChange = () => (
    (dispatch, getState) => {
        const previewId = selectors.main.previewId(getState());

        if (isPublishedItemId(previewId)) {
            dispatch(self.closePreview());
        }
    }
);

const spikeItem = (item, post = false) => (
    (dispatch) => dispatch(self.openActionModalFromEditor(
        item,
        gettext('Save changes before spiking ?'),
        (unlockedItem, previousLock, openInEditor, openInModal) => (
            dispatch(self.spikeAfterUnlock(unlockedItem, previousLock, openInEditor, openInModal)
            )
        )
    ))

);

const spikeAfterUnlock = (unlockedItem, previousLock, openInEditor, openInModal) => (
    (dispatch) => {
        const onCloseModal = (updatedItem) => {
            if (!isItemSpiked(updatedItem) && get(previousLock, 'action')) {
                planningApi.locks.lockItem(updatedItem, previousLock.action)
                    .then((lockedItem) => {
                        if (openInEditor || openInModal) {
                            dispatch(self.openEditorAction(
                                lockedItem,
                                'edit',
                                true,
                                openInModal
                            ));
                        }
                    });
            }
        };
        const dispatchCall = getItemType(unlockedItem) === ITEM_TYPE.PLANNING ?
            planningUi.openSpikeModal :
            eventsUi.openSpikeModal;

        return dispatch(dispatchCall(
            unlockedItem,
            post,
            {onCloseModal: (updatedItem) => (onCloseModal(updatedItem))}
        ));
    }
);

/**
 * Action dispatcher that attempts to save and unlock an item
 * @param {object} original - The item to save and unlock
 * @param {object} updates - The item to save and unlock
 * @return Promise
 */
const saveAndUnlockItem = (original, updates, ignoreRecurring = false) => (
    (dispatch, getState, {notify}) => {
        const promise = getItemType(original) === ITEM_TYPE.PLANNING ?
            dispatch(planningUi.save(original, updates)) :
            dispatch(eventsUi.saveWithConfirmation(original, updates, false, ignoreRecurring));

        return promise
            .then((savedItems) => {
                let savedItem = Array.isArray(savedItems) ? savedItems[0] : savedItems;

                savedItem = modifyForClient(savedItem);

                switch (getItemType(original)) {
                case ITEM_TYPE.EVENT:
                    dispatch(
                        eventsApi.receiveEvents([savedItem])
                    );
                    break;
                case ITEM_TYPE.PLANNING:
                    dispatch(
                        planningApis.receivePlannings([savedItem])
                    );
                    break;
                }

                return planningApi.locks.unlockItem(get(savedItem, '[0]', savedItem))
                    .then((unlockedItem) => Promise.resolve(unlockedItem))
                    .catch(() => {
                        notify.error(gettext('Could not unlock the item.'));
                        return Promise.reject(savedItem);
                    });
            }, (error) => {
                notify.error(getErrorMessage(error, gettext('Could not save the item.')));
                return Promise.reject(error);
            });
    }
);

const notifyPreconditionFailed = (modal = false) => (
    (dispatch, getState, {notify}) => {
        // eslint-disable-next-line max-len
        notify.error(gettext('Item has changed since it was opened. Please close and reopen the item to continue. Regrettably, your changes cannot be saved.'));
        dispatch(self.changeEditorAction('read', modal));
    }
);


// eslint-disable-next-line consistent-this
const self = {
    unlockAndCancel,
    save,
    unpost,
    post,
    closeEditor,
    filter,
    _filter,
    openConfirmationModal,
    closePreview,
    loadMore,
    search,
    searchAdvancedSearch,
    clearSearch,
    setTotal,
    closePreviewAndEditorForItems,
    setUnsetLoadingIndicator,
    openFromURLOrRedux,
    openFromLockActions,
    loadItem,
    openPreview,
    setJumpInterval,
    jumpTo,
    notifyValidationErrors,
    setStartFilter,
    openIgnoreCancelSaveModal,
    saveAutosave,
    openActionModalFromEditor,
    isItemValid,
    createNew,
    createEventFromTemplate,
    fetchById,
    fetchItemHistory,
    reloadEditor,
    onItemUnlocked,
    fetchQueueItem,
    fetchQueueItemAndPreview,
    onQueueItemChange,
    closePublishQueuePreviewOnWorkspaceChange,
    spikeItem,
    spikeAfterUnlock,
    saveAndUnlockItem,
    openForEdit,
    openEditorAction,
    changeEditorAction,
    notifyPreconditionFailed,
    setUnsetUserInitiatedSearch,
    getEventsAssociatedItems,
};

export default self;
