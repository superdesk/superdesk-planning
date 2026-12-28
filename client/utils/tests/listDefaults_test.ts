import moment from 'moment-timezone';
import sinon from 'sinon';

import {appConfig} from 'appConfig';
import {JUMP_INTERVAL, PLANNING_VIEW, SORT_FIELD} from '../../interfaces';
import {MAIN} from '../../constants';
import {planningApis} from '../../api';
import {main} from '../../actions';
import eventsApi from '../../actions/events/api';
import eventsPlanningApi from '../../actions/eventsPlanning/api';
import planningActionsApi from '../../actions/planning/api';
import * as selectors from '../../selectors';
import {getSearchDateRange} from '../index';
import {getConfiguredStartDate, savedFilterHasDates} from '../listDefaults';
import {getTestActionStore, restoreSinonStub} from '../testUtils';

describe('utils.listDefaults', () => {
    const today = () => moment().startOf('day');
    const tomorrow = () => today().add(1, 'day');
    const format = (date) => moment(date).format('YYYY-MM-DD HH:mm');
    const originalDate = appConfig.planning_default_start_date;
    const originalInterval = appConfig.planning_default_interval;
    let clock;

    beforeEach(() => {
        clock = sinon.useFakeTimers({now: Date.parse('2026-12-23T10:00:00Z'), toFake: ['Date']});
        appConfig.planning_default_start_date = 'tomorrow';
        appConfig.planning_default_interval = JUMP_INTERVAL.DAY;
    });

    afterEach(() => {
        clock.restore();
        appConfig.planning_default_start_date = originalDate;
        appConfig.planning_default_interval = originalInterval;
    });

    describe('displayed date range', () => {
        it('starts today when not configured', () => {
            appConfig.planning_default_start_date = undefined;
            expect(format(getSearchDateRange({}, 1).startDate)).toBe(format(today()));
        });

        it('starts tomorrow and covers a single day when configured', () => {
            const range = getSearchDateRange({}, 1, JUMP_INTERVAL.DAY);

            expect(format(range.startDate)).toBe(format(tomorrow()));
            expect(range.endDate.isSame(tomorrow(), 'day')).toBe(true);
        });

        it('keeps the date selected by the user', () => {
            const start = moment('2026-01-05T00:00:00');

            expect(format(getSearchDateRange({advancedSearch: {dates: {start}}}, 1).startDate)).toBe(format(start));
        });

        it('starts today when the saved filter has dates', () => {
            expect(format(getSearchDateRange({}, 1, JUMP_INTERVAL.DAY, true).startDate)).toBe(format(today()));
        });
    });

    it('does not apply to created date searches or other sort fields', () => {
        expect(getConfiguredStartDate({created_start_date: moment()} as any)).toBe(null);
        expect(getConfiguredStartDate({advancedSearch: {created_end_date: moment()}} as any)).toBe(null);
        expect(getConfiguredStartDate({sortField: SORT_FIELD.CREATED})).toBe(null);
        expect(getConfiguredStartDate({onlyFuture: false})).toBe(null);
        expect(getConfiguredStartDate({sortField: SORT_FIELD.SCHEDULE})).not.toBe(null);
    });

    it('detects saved filters with dates', () => {
        const state: any = {eventsPlanning: {filters: [
            {_id: 'dated', params: {date_filter: 'today'}},
            {_id: 'created', params: {created_start_date: '2026-12-01'}},
            {_id: 'undated', params: {slugline: 'foo'}},
        ]}};

        expect(savedFilterHasDates(state, null)).toBe(false);
        expect(savedFilterHasDates(state, 'undated')).toBe(false);
        expect(savedFilterHasDates(state, 'dated')).toBe(true);
        expect(savedFilterHasDates(state, 'created')).toBe(true);
        expect(savedFilterHasDates(state, 'ALL_EVENTS_PLANNING')).toBe(false);
    });

    describe('in the store', () => {
        const views: Array<[PLANNING_VIEW, any, any]> = [
            [PLANNING_VIEW.EVENTS, eventsApi, planningApis.events],
            [PLANNING_VIEW.PLANNING, planningActionsApi, planningApis.planning],
            [PLANNING_VIEW.COMBINED, eventsPlanningApi, planningApis.combined],
        ];
        let store;

        beforeEach(() => {
            store = getTestActionStore();
            views.forEach(([_view, _actions, api]) => {
                restoreSinonStub(api.search);
                sinon.stub(api, 'search').returns(Promise.resolve({_items: [], _meta: {total: 0}}));
            });
        });

        afterEach(() => {
            views.forEach(([_view, _actions, api]) => restoreSinonStub(api.search));
        });

        views.forEach(([view, actions, api]) => {
            it(`uses the defaults in the ${view} view`, (done) => {
                store.initialState.main.filter = view;

                expect(selectors.main.currentJumpInterval(store.initialState)).toBe(JUMP_INTERVAL.DAY);
                expect(format(selectors.main.currentStartFilter(store.initialState))).toBe(format(tomorrow()));

                store.test(done, actions.query({}))
                    .then(() => {
                        expect(format(api.search.args[0][0].start_date)).toBe(format(tomorrow()));
                        done();
                    })
                    .catch(done.fail);
            });

            it(`does not override the dates of a saved filter in the ${view} view`, (done) => {
                store.initialState.main.filter = view;
                store.initialState.eventsPlanning.filters = [{_id: 'dated', params: {date_filter: 'tomorrow'}}];
                store.initialState.eventsPlanning.currentFilter = 'dated';
                store.initialState.events.currentFilterId = 'dated';
                store.initialState.agenda.currentFilterId = 'dated';

                expect(selectors.main.currentJumpInterval(store.initialState)).toBe(JUMP_INTERVAL.WEEK);
                expect(format(selectors.main.currentStartFilter(store.initialState))).toBe(format(today()));

                store.test(done, actions.query({filter_id: 'dated'}))
                    .then(() => {
                        expect(api.search.args[0][0].start_date).toBeUndefined();
                        done();
                    })
                    .catch(done.fail);
            });
        });

        it('shows the items of a saved filter for tomorrow', () => {
            const event = {
                _id: 'e1',
                dates: {start: tomorrow().add(9, 'hours'), end: tomorrow().add(10, 'hours'), tz: 'Australia/Sydney'},
            };

            store.initialState.main.filter = PLANNING_VIEW.EVENTS;
            store.initialState.main.search.EVENTS.currentSearch = {};
            store.initialState.events.events = {e1: event};
            store.initialState.events.eventsInList = ['e1'];
            store.initialState.events.currentFilterId = 'dated';
            store.initialState.eventsPlanning.filters = [{_id: 'dated', params: {date_filter: 'tomorrow'}}];

            expect(selectors.events.orderedEvents(store.initialState).map(({date}) => date))
                .toEqual([tomorrow().format('YYYY-MM-DD')]);
        });

        describe('selecting today', () => {
            const getJumpDate = () => store.dispatch.args
                .map(([action]) => action)
                .find((action) => action.type === MAIN.ACTIONS.JUMP_TO)
                .payload;

            beforeEach(() => {
                sinon.stub(main, 'search').returns({type: 'TEST'} as any);
            });

            afterEach(() => {
                restoreSinonStub(main.search);
            });

            it('sets today explicitly when the default is tomorrow', () => {
                store.test(null, main.setStartFilter(null));
                expect(moment(getJumpDate()).isSame(moment(), 'day')).toBe(true);
            });

            it('clears the date when the default is today', () => {
                appConfig.planning_default_start_date = 'today';
                store.test(null, main.setStartFilter(null));
                expect(getJumpDate()).toBe(null);
            });
        });
    });
});
