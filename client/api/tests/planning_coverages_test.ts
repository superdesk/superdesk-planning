import moment from 'moment';
import {cloneDeep} from 'lodash';

import {appConfig} from 'appConfig';
import {IEventItem, IPlanningAppState, IPlanningItem} from '../../interfaces';
import {planningApi} from '../../superdeskApi';
import {setCoverageDueDateStrategy} from '../../configure';
import {createTestStore} from '../../utils';
import {createRow} from '../../components/Coverages/coverageRows';

describe('planningApi.planning.coverages.setDefaultValues', () => {
    const originalStore = planningApi.redux.store;
    const originalCoverageConfig = appConfig.coverage;
    const originalThreshold = appConfig.long_event_duration_threshold;
    const originalLinkMethod = appConfig.planning_event_link_method;
    const planningDate = moment('2119-03-17T08:00:00+11:00');
    const storedStart = moment('2119-03-17T10:00:00+11:00');
    const otherStart = moment('2119-03-17T14:00:00+11:00');

    const getEvent = (start: moment.Moment) => ({
        _id: 'event1',
        type: 'event',
        dates: {start: start, end: start.clone().add(4, 'hours')},
    }) as IEventItem;

    const getPlanning = (relatedEvents: IPlanningItem['related_events']) => ({
        _id: 'plan1',
        type: 'planning',
        planning_date: planningDate,
        related_events: relatedEvents,
    }) as IPlanningItem;

    const getDueDate = (item: IEventItem | IPlanningItem, event?: IEventItem) => (
        planningApi.planning.coverages.setDefaultValues(item, event, 'text').planning.scheduled
    );

    beforeEach(() => {
        appConfig.long_event_duration_threshold = -1;
        appConfig.coverage = {...originalCoverageConfig};
        setCoverageDueDateStrategy((item, event) => (
            moment(event?.dates.start ?? (item as IPlanningItem).planning_date)
        ));

        const store = createTestStore();
        const state = cloneDeep(store.getState()) as IPlanningAppState;

        state.events.events = {event1: getEvent(storedStart)};
        planningApi.redux.store = {...store, getState: () => state};
    });

    afterEach(() => {
        planningApi.redux.store = originalStore;
        appConfig.coverage = originalCoverageConfig;
        appConfig.long_event_duration_threshold = originalThreshold;
        appConfig.planning_event_link_method = originalLinkMethod;
    });

    it('uses the primary event of the planning item', () => {
        expect(getDueDate(getPlanning([{_id: 'event1', link_type: 'primary'}]))).toEqual(storedStart);
    });

    it('treats an unsaved link without a type as primary', () => {
        expect(getDueDate(getPlanning([{_id: 'event1'}]))).toEqual(storedStart);
    });

    it('treats an unsaved link without a type as secondary if only secondary links are used', () => {
        appConfig.planning_event_link_method = 'many_secondary';

        expect(getDueDate(getPlanning([{_id: 'event1'}]))).toEqual(planningDate);
    });

    it('uses the event with the default due date rule', () => {
        const expected = moment(getEvent(storedStart).dates.end).add(1, 'hour');

        appConfig.coverage = {...originalCoverageConfig, getDueDateStrategy: undefined};

        expect(getDueDate(getPlanning([{_id: 'event1', link_type: 'primary'}]))).toEqual(expected);
        expect(getDueDate(getPlanning([{_id: 'event1'}]))).toEqual(expected);
        expect(getDueDate(getPlanning([{_id: 'not-loaded'}]))).toEqual(planningDate.clone().add(1, 'hour'));
    });

    it('uses the event for the rows of the advanced mode', () => {
        const row = createRow(getPlanning([{_id: 'event1', link_type: 'primary'}]), 'text', []);

        expect(row.planning.scheduled).toEqual(storedStart);
    });

    it('prefers the event it is given', () => {
        expect(getDueDate(getPlanning([{_id: 'event1'}]), getEvent(otherStart))).toEqual(otherStart);
    });

    it('uses the planning item if there is no primary event', () => {
        expect(getDueDate(getPlanning([]))).toEqual(planningDate);
        expect(getDueDate(getPlanning(undefined))).toEqual(planningDate);
        expect(getDueDate(getPlanning([{_id: 'event1', link_type: 'secondary'}]))).toEqual(planningDate);
        expect(getDueDate(getPlanning([{_id: 'not-loaded', link_type: 'primary'}]))).toEqual(planningDate);
    });

    it('uses the event itself for event coverages', () => {
        expect(getDueDate(getEvent(otherStart))).toEqual(otherStart);
    });
});
