import {cloneDeep} from 'lodash';

import {
    FILTER_TYPE, IEventItem,
    IEventOrPlanningItem,
    IG2ContentType,
    IPlanningAPI,
    IPlanningCoverageItem,
    IPlanningItem,
    ISearchAPIParams,
    ISearchParams,
    ISearchSpikeState,
    IPlanningRelatedEventLink,
    IPlanningNewsCoverageStatus,
    ICoverageScheduledUpdate,
    ICoverageType,
    IPlanningAppState,
} from '../interfaces';
import {appConfig} from 'appConfig';

import {arrayToString, convertCommonParams, searchRaw, searchRawGetAll, cvsToString} from './search';
import {planningApi, superdeskApi} from '../superdeskApi';
import {IRestApiResponse} from 'superdesk-api';
import {planningUtils, getErrorMessage} from '../utils';
import {getPrimaryEventIdForPlanning, hasDraftCoverages, modifyCoverageForServer} from '../utils/planning';
import {planningProfile, planningSearchProfile} from '../selectors/forms';
import {featured} from './featured';
import {EVENTS, PLANNING, WORKFLOW_STATE} from '../constants';
import * as selectors from '../selectors';
import planningApis from '../actions/planning/api';
import eventsApi from '../actions/events/api';

export function convertPlanningParams(params: ISearchParams): Partial<ISearchAPIParams> {
    return {
        agendas: arrayToString(params.agendas),
        no_agenda_assigned: params.no_agenda_assigned,
        ad_hoc_planning: params.ad_hoc_planning,
        exclude_rescheduled_and_cancelled: params.exclude_rescheduled_and_cancelled,
        no_coverage: params.no_coverage,
        with_coverage: params.with_coverage,
        urgency: params.urgency?.qcode,
        featured: params.featured,
        include_scheduled_updates: params.include_scheduled_updates,
        event_item: arrayToString(params.event_item),
        g2_content_type: params.g2_content_type?.qcode,
        source: cvsToString(params.source, 'id'),
        coverage_user_id: params.coverage_user_id,
        coverage_assignment_status: params.coverage_assignment_status,
        priority: arrayToString(params.priority),
        description_text: params.description_text,
        headline: params.headline,
    };
}

function modifyResponseForClient(response: IRestApiResponse<IPlanningItem>): IRestApiResponse<IPlanningItem> {
    response._items.forEach(modifyItemForClient);
    return response;
}

function modifyItemForClient(item: IPlanningItem): IPlanningItem {
    planningUtils.modifyForClient(item);
    return item;
}

export function searchPlanning(params: ISearchParams) {
    return searchRaw<IPlanningItem>({
        ...convertCommonParams(params),
        ...convertPlanningParams(params),
        repo: FILTER_TYPE.PLANNING,
    })
        .then(modifyResponseForClient);
}

export function searchPlanningGetAll(params: ISearchParams): Promise<Array<IPlanningItem>> {
    return searchRawGetAll<IPlanningItem>({
        ...convertCommonParams(params),
        ...convertPlanningParams(params),
        repo: FILTER_TYPE.PLANNING,
    }).then((items) => {
        items.forEach(modifyItemForClient);

        return items;
    });
}

export function getPlanningById(
    planId: IPlanningItem['_id'],
    saveToStore: boolean = true,
    force: boolean = false
): Promise<IPlanningItem> {
    const {getState, dispatch} = planningApi.redux.store;
    const storedPlannings = selectors.planning.storedPlannings(getState());

    return (storedPlannings[planId] != null && !force) ?
        Promise.resolve(storedPlannings[planId]) :
        superdeskApi.dataApi
            .findOne<IPlanningItem>('planning', planId)
            .then(modifyItemForClient)
            .then((item) => {
                if (saveToStore) {
                    dispatch<any>(planningApis.receivePlannings([item]));
                }

                return item;
            });
}

export function getPlanningByIds(
    planIds: Array<IPlanningItem['_id']>,
    spikeState: ISearchSpikeState = 'draft',
    params?: ISearchParams
): Promise<Array<IPlanningItem>> {
    if (planIds.length === 0) {
        return Promise.resolve([]);
    } else if (planIds.length > PLANNING.FETCH_IDS_CHUNK_SIZE) {
        // chunk the requests (otherwise URL may become too long)
        const requests: Array<Promise<Array<IPlanningItem>>> = [];

        for (let i = 0; i < Math.ceil(planIds.length / PLANNING.FETCH_IDS_CHUNK_SIZE); i++) {
            requests.push(
                getPlanningByIds(
                    planIds.slice(
                        i * PLANNING.FETCH_IDS_CHUNK_SIZE,
                        (i + 1) * PLANNING.FETCH_IDS_CHUNK_SIZE
                    ),
                    spikeState
                )
            );
        }

        return Promise
            .all(requests)
            .then((responses) => (
                Array.prototype.concat.apply([], responses)
            ));
    }

    return searchPlanning({
        item_ids: planIds,
        spike_state: spikeState,
        only_future: false,
        ...params ?? {},
    })
        .then(modifyResponseForClient)
        .then((response) => response._items);
}

function getPlanningEditorProfile() {
    return planningProfile(planningApi.redux.store.getState());
}

function getPlanningSearchProfile() {
    return planningSearchProfile(planningApi.redux.store.getState());
}

function create(updates: Partial<IPlanningItem>): Promise<IPlanningItem> {
    return superdeskApi.dataApi.create<IPlanningItem>('planning', updates);
}

/**
 * Preserves full assignment objects when coverage updates contain only partial assignment data.
 * This prevents duplicate assignments from being created on the server.
 * When save sends only changed fields (e.g., desk), we need to merge them with original
 * assignment data (including assignment_id) to ensure no new assignment is created.
 */
function preserveAssignmentFieldsInCoverages(
    original: IPlanningItem,
    updates: Partial<IPlanningItem>
): Partial<IPlanningItem> {
    if (!updates.coverages || !original.coverages) {
        return updates;
    }

    const result = cloneDeep(updates);
    const originalCoverageMap = new Map(
        original.coverages.map((coverage) => [coverage.coverage_id, coverage])
    );

    // For each coverage being updated, ensure full assignment object is preserved
    result.coverages?.forEach((updatedCoverage) => {
        const originalCoverage = originalCoverageMap.get(updatedCoverage.coverage_id);

        // If the original coverage had an assignment and the updated one has partial assignment data
        if (originalCoverage?.assigned_to && updatedCoverage?.assigned_to) {
            // Merge the original assignment with the updated one, giving precedence to updated values
            // This preserves assignment_id, state, assignor_desk, assigned_date_desk, etc.
            updatedCoverage.assigned_to = {
                ...originalCoverage.assigned_to,
                ...updatedCoverage.assigned_to,
            };
        }

        // Also handle scheduled updates if present
        if (updatedCoverage?.scheduled_updates && originalCoverage?.scheduled_updates) {
            const originalUpdatesMap = new Map(
                originalCoverage.scheduled_updates.map((update) => [update.scheduled_update_id, update])
            );

            updatedCoverage.scheduled_updates.forEach((scheduledUpdate) => {
                const originalUpdate = originalUpdatesMap.get(scheduledUpdate.scheduled_update_id);

                if (originalUpdate?.assigned_to && scheduledUpdate?.assigned_to) {
                    scheduledUpdate.assigned_to = {
                        ...originalUpdate.assigned_to,
                        ...scheduledUpdate.assigned_to,
                    };
                }
            });
        }
    });

    return result;
}

function update(original: IPlanningItem, updates: Partial<IPlanningItem>): Promise<IPlanningItem> {
    // Preserve full assignment objects to prevent duplicate assignments
    const updatesWithPreservedAssignments = preserveAssignmentFieldsInCoverages(original, updates);

    return superdeskApi.dataApi.patch<IPlanningItem>(
        'planning',
        original,
        planningUtils.modifyForServer(updatesWithPreservedAssignments)
    );
}

function createFromEvent(event: IEventItem, updates: Partial<IPlanningItem>): Promise<IPlanningItem> {
    if (updates.update_method == null && appConfig.planning.default_create_planning_series_with_event_series === true) {
        updates.update_method = 'all';
    }

    const eventLink: IPlanningRelatedEventLink = {
        _id: event._id,
    };

    if (event.recurrence_id != null) {
        eventLink.recurrence_id = event.recurrence_id;
    }

    return create(
        planningUtils.modifyForServer({
            slugline: event.slugline,
            planning_date: event._sortDate ?? event.dates.start,
            internal_note: event.internal_note,
            name: event.name,
            place: event.place,
            subject: event.subject,
            anpa_category: event.anpa_category,
            description_text: event.definition_short,
            ednote: event.ednote,
            language: event.language,
            location: event.location,
            ...updates,
            related_events: [eventLink],
        }),
    );
}

/**
 * Get the primary Event of a Planning item, so new coverages can use its dates.
 */
function getPrimaryEvent(
    state: IPlanningAppState,
    item: DeepPartial<IEventOrPlanningItem>,
): IEventItem | undefined {
    if (item == null || item.type === 'event') {
        return undefined;
    }

    const eventId = getPrimaryEventIdForPlanning(item as IPlanningItem);

    return eventId == null ? undefined : selectors.events.storedEvents(state)[eventId];
}

function setDefaultValues(
    item: DeepPartial<IEventOrPlanningItem>,
    event?: IEventItem,
    g2contentType?: ICoverageType
) {
    const state = planningApi.redux.store.getState();
    const newsCoverageStatus = selectors.general.newsCoverageStatus(state);
    const defaultDesk = selectors.general.defaultDesk(state);
    const preferredCoverageDesks = selectors.general.preferredCoverageDesks(state)?.desks ?? {};
    const coverageProfilesMap = selectors.forms.getCoverageProfilesMap(state);
    const coverageProfile = g2contentType ? coverageProfilesMap[g2contentType] : undefined;

    return planningUtils.defaultCoverageValues(
        newsCoverageStatus,
        item,
        event ?? getPrimaryEvent(state, item),
        g2contentType,
        defaultDesk,
        preferredCoverageDesks,
        coverageProfile
    );
}

function saveItemCoverages(
    item: IEventOrPlanningItem,
    coverages: Array<IPlanningCoverageItem>,
): Promise<IEventOrPlanningItem> {
    const {dispatch} = planningApi.redux.store;

    if (item.type === 'event') {
        // Untouched coverages are still the stored objects, so modify a copy
        const coveragesForServer = cloneDeep(coverages);

        coveragesForServer.forEach((coverage) => modifyCoverageForServer(coverage));

        // Patch only the coverages, and only on this event of a series
        return planningApi.events.update(item, {
            coverages: coveragesForServer,
            update_method: EVENTS.UPDATE_METHODS[0].value,
        } as Partial<IEventItem>)
            .then(([updatedEvent]) => {
                dispatch<any>(eventsApi.receiveEvents([updatedEvent]));

                return updatedEvent;
            });
    }

    return planning.update(item, {coverages: coverages})
        .then((updatedPlan) => {
            dispatch<any>(planningApis.receivePlannings([updatedPlan]));

            return updatedPlan;
        });
}

function bulkAddCoverageToWorkflow(items: Array<IEventOrPlanningItem>): Promise<Array<IEventOrPlanningItem>> {
    const {getState} = planningApi.redux.store;
    const {gettext} = superdeskApi.localization;
    const {notify} = superdeskApi.ui;

    const coverageStatuses = selectors.general.newsCoverageStatus(getState());
    const itemsToUpdate = items.filter((item) => item.lock_action !== 'edit' && hasDraftCoverages(item));

    if (itemsToUpdate.length === 0) {
        notify.warning(gettext('No coverages to add to workflow.'));

        return Promise.resolve([]);
    }

    const allUpdates = itemsToUpdate.map((item) => saveItemCoverages(
        item,
        (item.coverages ?? []).map((coverage) => (
            coverage.workflow_status === WORKFLOW_STATE.DRAFT ?
                planningUtils.addCoverageToWorkflow(coverage, coverageStatuses) :
                coverage
        )),
    ));

    return Promise.all(allUpdates)
        .then((result) => {
            notify.success(gettext('Coverages added to workflow.'));

            return result;
        })
        .catch((error) => {
            notify.error(getErrorMessage(
                error,
                gettext('Failed to add coverages to workflow')
            ));

            return Promise.reject(error);
        });
}

function addCoverageToWorkflow(
    coverages: Array<IPlanningCoverageItem>,
    coverageToAddToWorkflow: IPlanningCoverageItem,
): Array<IPlanningCoverageItem> {
    const {vocabulary} = superdeskApi.entities;
    const coverageStatuses = vocabulary.getAll().get('newscoveragestatus').items as Array<IPlanningNewsCoverageStatus>;

    return coverages.map((coverage) => {
        if (coverage.coverage_id === coverageToAddToWorkflow.coverage_id) {
            return planningUtils.addCoverageToWorkflow(coverageToAddToWorkflow, coverageStatuses);
        } else {
            return coverage;
        }
    });
}

function addScheduledUpdateToWorkflow(
    updates: Array<ICoverageScheduledUpdate>,
    updateToAddToWorkflow: ICoverageScheduledUpdate,
): Array<ICoverageScheduledUpdate> {
    const {vocabulary} = superdeskApi.entities;
    const coverageStatuses = vocabulary.getAll().get('newscoveragestatus').items as Array<IPlanningNewsCoverageStatus>;

    return updates.map((update) => {
        if (update.scheduled_update_id === updateToAddToWorkflow.scheduled_update_id) {
            return planningUtils.addScheduledUpdateToWorkflow(updateToAddToWorkflow, coverageStatuses);
        } else {
            return update;
        }
    });
}

export const planning: IPlanningAPI['planning'] = {
    search: searchPlanning,
    searchGetAll: searchPlanningGetAll,
    getById: getPlanningById,
    getByIds: getPlanningByIds,
    getEditorProfile: getPlanningEditorProfile,
    getSearchProfile: getPlanningSearchProfile,
    featured: featured,
    create: create,
    update: update,
    createFromEvent: createFromEvent,
    coverages: {
        setDefaultValues: setDefaultValues,
        addCoverageToWorkflow: addCoverageToWorkflow,
        addScheduledUpdateToWorkflow: addScheduledUpdateToWorkflow,
        bulkAddCoverageToWorkflow: bulkAddCoverageToWorkflow,
    },
};
