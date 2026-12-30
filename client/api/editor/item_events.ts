import {createRef, RefObject} from 'react';
import moment from 'moment';
import {cloneDeep, omit} from 'lodash';

import {
    BOOKMARK_TYPE,
    EDITOR_TYPE,
    IEditorAPI,
    IEditorBookmark,
    IEditorFormGroup,
    IEventItem,
    IPlanningAppState,
    IPlanningCoverageItem,
    IPlanningItem,
    IProfileSchemaTypeList,
} from '../../interfaces';
import {planningApi, superdeskApi} from '../../superdeskApi';

import {generateTempId, isTemporaryId, updateFormValues} from '../../utils';
import {getBookmarksFromFormGroups, getEditorFormGroupsFromProfile} from '../../utils/contentProfiles';

import {
    AddCoverageBookmark,
    AddPlanningBookmark,
    AssociatedPlanningsBookmark,
    CoveragesBookmark,
} from '../../components/Editor/bookmarks';
import {RelatedPlanningItem} from '../../components/fields/editor/EventRelatedPlannings/RelatedPlanningItem';
import {convertEventToPlanningItem} from '../../actions';
import {addRelatedPlannings} from '../../utils/planning';
import {confirmAddingRelatedItems} from '../../utils/confirmAddingRelatedItems';

export function getEventsInstance(type: EDITOR_TYPE): IEditorAPI['item']['events'] {
    // Due dates filled in by `getCoveragesForUpdatedDates`, used to tell them apart from dates set by the user
    let autoFilledEventId: IEventItem['_id'] | undefined;
    const autoFilledDueDates = new Map<IPlanningCoverageItem['coverage_id'], moment.Moment>();

    function getGroupsForItem(_item: Partial<IEventItem>): {
        bookmarks: Array<IEditorBookmark>,
        groups: Array<IEditorFormGroup>
    } {
        const {hasPrivilege} = superdeskApi.privileges;
        const profile = planningApi.contentProfiles.get('event');
        const groups = getEditorFormGroupsFromProfile(profile);

        if (!hasPrivilege('planning_planning_management')) {
            delete groups['related_plannings'];
        }

        const canCreatePlanningItems = hasPrivilege('planning_planning_management')
            && isTemporaryId(_item._id) === false;
        const isRelatedPlanningReadOnly = (profile.schema.related_plannings as IProfileSchemaTypeList)?.read_only;
        const bookmarks = getBookmarksFromFormGroups(groups);
        let index = bookmarks.length;

        // Coverages belong to the Event itself, so their bookmarks come before the related Planning ones
        const coverageBookmarks: Array<IEditorBookmark> = profile.editor.coverages?.enabled !== true ? [] : [{
            id: 'divider-coverages',
            type: BOOKMARK_TYPE.divider,
            index: index++,
        }, {
            id: 'add_coverage',
            type: BOOKMARK_TYPE.custom,
            index: index++,
            component: AddCoverageBookmark,
        }, {
            id: 'coverage_links',
            type: BOOKMARK_TYPE.custom,
            index: index++,
            component: CoveragesBookmark,
        }];

        return {
            bookmarks: bookmarks.concat(coverageBookmarks, [{
                id: 'divider-1',
                type: BOOKMARK_TYPE.divider,
                index: index++,
            }, {
                id: 'add_planning',
                type: BOOKMARK_TYPE.custom,
                index: index++,
                disabled: !canCreatePlanningItems || isRelatedPlanningReadOnly,
                component: AddPlanningBookmark,
            }, {
                id: 'associated_plannings',
                type: BOOKMARK_TYPE.custom,
                index: index++,
                disabled: !canCreatePlanningItems,
                component: AssociatedPlanningsBookmark,
            }]),
            groups: Object.values(groups),
        };
    }

    function getRelatedPlanningDomRef(planId: IPlanningItem['_id']): RefObject<HTMLDivElement> {
        const embeddedEditorRef = planningApi.editor(type)
            .dom.fields.related_plannings?.current as {relatedItemRefs: Array<RelatedPlanningItem>};

        return Object.values(embeddedEditorRef.relatedItemRefs ?? [])
            .find((x) => x != null && x.props.item._id === planId)?.containerNode;
    }

    function addPlanningItem(
        item?: IPlanningItem,
        options?: {
            scrollIntoViewAndFocus?: boolean;
        },
    ): Promise<Partial<IPlanningItem>> {
        const editor = planningApi.editor(type);
        const event = editor.form.getDiff<IEventItem>();
        const plans = cloneDeep(event.associated_plannings || []);

        const newPlanningItem = (() => {
            if (item == null) {
                const newPlanningItem: Partial<IPlanningItem> = {
                    _id: generateTempId(),
                    ...convertEventToPlanningItem(event as IEventItem),
                };

                return newPlanningItem;
            } else {
                return item;
            }
        })();

        const state: IPlanningAppState = planningApi.redux.store.getState();

        const toAdd = [newPlanningItem as IPlanningItem];

        const result = addRelatedPlannings(
            event._id,
            new Set(plans.map(({_id}) => _id)),
            toAdd,
            state.locks,
        );

        const toAddConfirmed = result.warnings.length > 0
            ? confirmAddingRelatedItems(result.warnings, toAdd.length, result.canBeAdded.length)
            : Promise.resolve();

        return toAddConfirmed.then(() => {
            for (const item of result.canBeAdded) {
                plans.push(item.planning);
            }

            return editor.form.changeField('associated_plannings', plans)
                .then(() => {
                    if (options?.scrollIntoViewAndFocus ?? true) {
                        const node = getRelatedPlanningDomRef(newPlanningItem._id);

                        if (node?.current != null) {
                            node.current.scrollIntoView();
                            editor.form.waitForScroll().then(() => {
                                node.current.focus();
                            });
                        }
                    }

                    return newPlanningItem;
                });
        });
    }

    function unlinkPlanning(item: DeepPartial<IPlanningItem>) {
        const editor = planningApi.editor(type);
        const event = editor.form.getDiff<IEventItem>();
        const plans = (event.associated_plannings || []).filter(
            (plan) => plan._id !== item._id
        );

        return editor.form.changeField('associated_plannings', plans)
            .then(() => {
                const lastPlan = plans[plans.length - 1];

                getRelatedPlanningDomRef(lastPlan?._id)?.current?.scrollIntoView?.();
            });
    }

    function updatePlanningItem(
        original: DeepPartial<IPlanningItem>,
        updates: DeepPartial<IPlanningItem>,
        scrollOnChange: boolean
    ) {
        const editor = planningApi.editor(type);
        const event = editor.form.getDiff<IEventItem>();
        const plans = cloneDeep(event.associated_plannings || []);
        const index = plans.findIndex(
            (plan) => plan._id === original._id
        );

        if (index < 0) {
            // Item may no longer be present in the diff (e.g. it was refreshed while
            // this update was in flight). Resolve instead of returning `undefined`,
            // since callers chain `.then()` off this promise.
            return Promise.resolve();
        }

        plans[index] = {
            ...original,
            ...updates,
        };


        return editor.form.changeField('associated_plannings', plans)
            .then(() => {
                if (scrollOnChange) {
                    getRelatedPlanningDomRef(original._id)?.current?.scrollIntoView?.();
                }
            });
    }

    function onEventDatesChanged(updates: Partial<IEventItem['dates']>) {
        const editor = planningApi.editor(type);
        const original = editor.form.getDiff<IEventItem>();
        const originalDates = original.dates as Partial<IEventItem['dates']>;

        // If `dates.start` is to be changed, then we may need to update
        // associated Planning item's scheduled dates as well
        if (!moment(originalDates?.start).isSame(moment(updates.start))) {
            const plans = cloneDeep(original.associated_plannings || []);
            let updateAssociatedPlannings = false;

            plans.forEach(
                (plan) => {
                    // If this Planning item was created before the Event has a start date
                    // then the `planning_date` will not be defined. Set it to `dates.start`
                    // and set `planning.scheduled` to `dates.start` for every coverage
                    if (plan.planning_date == null) {
                        updateAssociatedPlannings = true;
                        plan.planning_date = updates.start;
                        (plan.coverages || []).forEach(
                            (coverage) => {
                                coverage.planning.scheduled = plan.planning_date;
                            }
                        );
                    }
                }
            );

            if (updateAssociatedPlannings) {
                editor.form.changeField('associated_plannings', plans);
            }
        }
    }

    function getCoveragesForUpdatedDates(changes: {[key: string]: any}): IEventItem['coverages'] | undefined {
        const event = cloneDeep(planningApi.editor(type).form.getDiff<IEventItem>()) as IEventItem;

        updateFormValues(event, changes, undefined);

        if (autoFilledEventId !== event._id) {
            autoFilledEventId = event._id;
            autoFilledDueDates.clear();
        }

        if (event.dates?.start == null || event.dates?.end == null) {
            return undefined;
        }

        // The start date alone makes the Event all day, and the times are entered afterwards.
        // So until the Event is saved, due dates we filled in keep following the Event dates
        const canFollowEvent = isTemporaryId(event._id);
        let hasChanges = false;

        const coverages = (event.coverages ?? []).map((coverage) => {
            const currentDueDate = coverage.planning?.scheduled;
            const autoFilledDueDate = autoFilledDueDates.get(coverage.coverage_id);

            if (currentDueDate != null &&
                !(canFollowEvent && autoFilledDueDate?.isSame(currentDueDate))
            ) {
                return coverage;
            }

            const dueDate = planningApi.planning.coverages.setDefaultValues(
                event,
                undefined,
                coverage.planning?.g2_content_type
            ).planning.scheduled as moment.MomentInput;

            if (dueDate == null) {
                // Long Events have no default due date
                autoFilledDueDates.delete(coverage.coverage_id);

                if (currentDueDate == null) {
                    return coverage;
                }

                hasChanges = true;
                return {
                    ...coverage,
                    planning: omit(coverage.planning, 'scheduled'),
                } as IPlanningCoverageItem;
            } else if (currentDueDate != null && moment(dueDate).isSame(currentDueDate)) {
                return coverage;
            }

            hasChanges = true;
            autoFilledDueDates.set(coverage.coverage_id, moment(dueDate));

            return {
                ...coverage,
                planning: {
                    ...coverage.planning,
                    scheduled: dueDate,
                },
            };
        });

        return hasChanges ? coverages : undefined;
    }

    return {
        getGroupsForItem,
        getRelatedPlanningDomRef,
        addPlanningItem,
        unlinkPlanning,
        updatePlanningItem,
        onEventDatesChanged,
        getCoveragesForUpdatedDates,
    };
}
