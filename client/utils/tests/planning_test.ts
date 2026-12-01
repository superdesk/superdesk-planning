import moment from 'moment';
import {get, noop, omit} from 'lodash';

import {appConfig} from 'appConfig';
import {ILockedItems, IPlanningItem, IPlanningNewsCoverageStatus} from '../../interfaces';

import {lockUtils, planningUtils} from '../index';
import lockReducer from '../../reducers/locks';
import {EVENTS, PLANNING, ASSIGNMENTS, PRIVILEGES, MAIN} from '../../constants';
import {expectActions} from '../testUtils';
import {events, sessions} from '../testData';

const contentTypes = [
    {
        name: 'Picture',
        qcode: 'picture',
        'content item type': 'picture',
    },
    {
        name: 'Text',
        qcode: 'text',
        'content item type': 'text',
    },
];

const COVERAGE_PROFILE_MULTIPLE_CONTENT_TRUE = {
    name: 'coverage',
    editor: {
        multiple_content: {
            enabled: true,
            index: 1,
        },
    },
    schema: {
        multiple_content: {
            type: 'boolean',
            required: false,
            default_value: true,
            read_only: false
        },
    },
    content_type: 'text',
};

describe('PlanningUtils', () => {
    let session;
    let locks;
    let lockedItems;

    beforeEach(() => {
        session = sessions[0];
        locks = {
            plans: {
                adhoc: {
                    currentUser: {
                        currentSession: {
                            _id: 'p1',
                            type: 'planning',
                            lock_user: 'ident1',
                            lock_session: 'session1',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                        otherSession: {
                            _id: 'p2',
                            type: 'planning',
                            lock_user: 'ident1',
                            lock_session: 'session2',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                    },
                    otherUser: {
                        _id: 'p3',
                        type: 'planning',
                        lock_user: 'ident2',
                        lock_session: 'session3',
                        lock_action: 'edit',
                        lock_time: '2099-10-15T14:30+0000',
                    },
                    notLocked: {_id: 'p4'},
                },
                event: {
                    currentUser: {
                        currentSession: {
                            _id: 'p5',
                            type: 'planning',
                            related_events: [{
                                _id: 'e1',
                                link_type: 'primary',
                            }],
                            lock_user: 'ident1',
                            lock_session: 'session1',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                        otherSession: {
                            _id: 'p6',
                            type: 'planning',
                            related_events: [{
                                _id: 'e2',
                                link_type: 'primary',
                            }],
                            lock_user: 'ident1',
                            lock_session: 'session2',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                    },
                    otherUser: {
                        _id: 'p7',
                        type: 'planning',
                        related_events: [{
                            _id: 'e3',
                            link_type: 'primary',
                        }],
                        lock_user: 'ident2',
                        lock_session: 'session3',
                        lock_action: 'edit',
                        lock_time: '2099-10-15T14:30+0000',
                    },
                    notLocked: {
                        _id: 'p8',
                        type: 'planning',
                        related_events: [{
                            _id: 'e4',
                            link_type: 'primary',
                        }],
                    },
                },
                recurring: {
                    currentUser: {
                        currentSession: {
                            _id: 'p9',
                            type: 'planning',
                            related_events: [{
                                _id: 'e5',
                                link_type: 'primary',
                            }],
                            recurrence_id: 'r1',
                            lock_user: 'ident1',
                            lock_session: 'session1',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                        otherSession: {
                            _id: 'p10',
                            type: 'planning',
                            related_events: [{
                                _id: 'e6',
                                link_type: 'primary',
                            }],
                            recurrence_id: 'r2',
                            lock_user: 'ident1',
                            lock_session: 'session2',
                            lock_action: 'edit',
                            lock_time: '2099-10-15T14:30+0000',
                        },
                    },
                    otherUser: {
                        _id: 'p11',
                        type: 'planning',
                        related_events: [{
                            _id: 'e7',
                            link_type: 'primary',
                        }],
                        recurrence_id: 'r3',
                        lock_user: 'ident2',
                        lock_session: 'session3',
                        lock_action: 'edit',
                        lock_time: '2099-10-15T14:30+0000',
                    },
                    notLocked: {
                        _id: 'p12',
                        type: 'planning',
                        related_events: [{
                            _id: 'e8',
                            link_type: 'primary',
                        }],
                        recurrence_id: 'r4',
                    },
                },
                associated: {
                    standalone: {
                        _id: 'p13',
                        type: 'planning',
                        related_events: [{
                            _id: 'e9',
                            link_type: 'primary',
                        }],
                    },
                    recurring: {
                        direct: {
                            _id: 'p14',
                            type: 'planning',
                            related_events: [{
                                _id: 'e10',
                                link_type: 'primary',
                            }],
                            recurrence_id: 'r5',
                        },
                        indirect: {
                            _id: 'p15',
                            type: 'planning',
                            related_events: [{
                                _id: 'e11',
                                link_type: 'primary',
                            }],
                            recurrence_id: 'r5',
                        },
                    },
                },
            },
            events: {
                standalone: {
                    _id: 'e9',
                    type: 'event',
                    lock_user: 'ident1',
                    lock_session: 'session1',
                    lock_action: 'edit',
                    lock_time: '2099-10-15T14:30+0000',
                },
                recurring: {
                    _id: 'e10',
                    type: 'event',
                    recurrence_id: 'r5',
                    lock_user: 'ident1',
                    lock_session: 'session1',
                    lock_action: 'edit',
                    lock_time: '2099-10-15T14:30+0000',
                },
            },
        };

        // Use the Lock Reducer to construct the list of locks
        lockedItems = lockReducer({}, {
            type: 'RECEIVE_LOCKS',
            payload: {
                event: {
                    [locks.events.standalone._id]: lockUtils.getLockFromItem(
                        locks.events.standalone
                    ),
                    [locks.plans.event.currentUser.currentSession.related_events[0]._id]: lockUtils.getLockFromItem(
                        locks.plans.event.currentUser.currentSession
                    ),
                    [locks.plans.event.currentUser.otherSession.related_events[0]._id]: lockUtils.getLockFromItem(
                        locks.plans.event.currentUser.otherSession
                    ),
                    [locks.plans.event.otherUser.related_events[0]._id]: lockUtils.getLockFromItem(
                        locks.plans.event.otherUser
                    ),
                },
                recurring: {
                    [locks.events.recurring.recurrence_id]: lockUtils.getLockFromItem(
                        locks.events.recurring
                    ),
                    [locks.plans.recurring.currentUser.currentSession.recurrence_id]: lockUtils.getLockFromItem(
                        locks.plans.recurring.currentUser.currentSession
                    ),
                    [locks.plans.recurring.currentUser.otherSession.recurrence_id]: lockUtils.getLockFromItem(
                        locks.plans.recurring.currentUser.otherSession
                    ),
                    [locks.plans.recurring.otherUser.recurrence_id]: lockUtils.getLockFromItem(
                        locks.plans.recurring.otherUser
                    ),
                },
                planning: {
                    [locks.plans.adhoc.currentUser.currentSession._id]: lockUtils.getLockFromItem(
                        locks.plans.adhoc.currentUser.currentSession
                    ),
                    [locks.plans.adhoc.currentUser.otherSession._id]: lockUtils.getLockFromItem(
                        locks.plans.adhoc.currentUser.otherSession
                    ),
                    [locks.plans.event.currentUser.currentSession._id]: lockUtils.getLockFromItem(
                        locks.plans.event.currentUser.currentSession
                    ),
                    [locks.plans.event.otherUser._id]: lockUtils.getLockFromItem(
                        locks.plans.event.otherUser
                    ),
                    [locks.plans.associated.standalone._id]: lockUtils.getLockFromItem(
                        locks.plans.event.otherUser
                    ),
                    [locks.plans.event.currentUser.otherSession._id]: lockUtils.getLockFromItem(
                        locks.plans.event.currentUser.otherSession
                    ),
                    [locks.plans.adhoc.otherUser._id]: lockUtils.getLockFromItem(
                        locks.plans.adhoc.otherUser
                    ),
                },
                assignment: {},
            },
        });
    });

    const isPlanningLocked = (plan, result) => (
        expect(lockUtils.isItemLocked(plan, lockedItems)).toBe(result)
    );
    const isPlanningLockRestricted = (plan, result) => (
        expect(lockUtils.isLockRestricted(plan, session, lockedItems)).toBe(result)
    );

    it('isPlanningLocked', () => {
        // Null item
        isPlanningLocked(null, false);

        // Ad-hoc Planning
        isPlanningLocked(locks.plans.adhoc.currentUser.currentSession, true);
        isPlanningLocked(locks.plans.adhoc.currentUser.otherSession, true);
        isPlanningLocked(locks.plans.adhoc.otherUser, true);
        isPlanningLocked(locks.plans.adhoc.notLocked, false);

        // Planning items with an associated Event
        isPlanningLocked(locks.plans.event.currentUser.currentSession, true);
        isPlanningLocked(locks.plans.event.currentUser.otherSession, true);
        isPlanningLocked(locks.plans.event.otherUser, true);
        isPlanningLocked(locks.plans.event.notLocked, false);

        // Planning items associated with a series of Recurring Events
        isPlanningLocked(locks.plans.recurring.currentUser.currentSession, true);
        isPlanningLocked(locks.plans.recurring.currentUser.otherSession, true);
        isPlanningLocked(locks.plans.recurring.otherUser, true);
        isPlanningLocked(locks.plans.recurring.notLocked, false);

        // Planning items with locks on the Event
        isPlanningLocked(locks.plans.associated.standalone, true);
        isPlanningLocked(locks.plans.associated.recurring.direct, true);
        isPlanningLocked(locks.plans.associated.recurring.indirect, true);
    });

    it('isPlanningLockRestricted', () => {
        // Null item
        isPlanningLockRestricted(null, false);

        // Ad-hoc Planning
        isPlanningLockRestricted(locks.plans.adhoc.currentUser.currentSession, false);
        isPlanningLockRestricted(locks.plans.adhoc.currentUser.otherSession, true);
        isPlanningLockRestricted(locks.plans.adhoc.otherUser, true);
        isPlanningLockRestricted(locks.plans.adhoc.notLocked, false);

        // Planning items with an associated Event
        isPlanningLockRestricted(locks.plans.event.currentUser.currentSession, false);
        isPlanningLockRestricted(locks.plans.event.currentUser.otherSession, true);
        isPlanningLockRestricted(locks.plans.event.otherUser, true);
        isPlanningLockRestricted(locks.plans.event.notLocked, false);

        // Planning items associated with a series of Recurring Events
        isPlanningLockRestricted(locks.plans.recurring.currentUser.currentSession, false);
        isPlanningLockRestricted(locks.plans.recurring.currentUser.otherSession, true);
        isPlanningLockRestricted(locks.plans.recurring.otherUser, true);
        isPlanningLockRestricted(locks.plans.recurring.notLocked, false);
    });

    describe('createCoverageFromNewsItem', () => {
        const newsCoverageStatus = [{qcode: 'ncostat:int'}];
        const desk = 'desk1';
        const user = 'ident1';

        it('creates photo coverage from unpublished news item', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'picture',
                state: 'draft',
                version_creator: 'ident2',
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                {},
            );

            expect(omit(coverage, ['coverage_id', 'planning._scheduledTime'])).toEqual({
                planning: {
                    g2_content_type: 'picture',
                    slugline: 'slug',
                    ednote: 'edit my note',
                    scheduled: moment().add(1, 'hour')
                        .startOf('hour'),
                    internal_note: undefined,
                    language: undefined,
                },
                news_coverage_status: {qcode: 'ncostat:int'},
                workflow_status: 'active',
                assigned_to: {
                    desk: 'desk1',
                    user: 'ident2',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
                profile: undefined,
            });
        });

        it('creates text coverage from published news item with past date rounded up', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'text',
                state: 'published',
                versioncreated: '2017-10-15T14:01:11',
                version_creator: 'ident2',
                task: {
                    desk: 'desk2',
                    user: 'ident2',
                },
                firstpublished: '2017-10-15T16:00:00',
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                {},
            );

            expect(omit(coverage, ['coverage_id', 'planning._scheduledTime'])).toEqual({
                planning: {
                    g2_content_type: 'text',
                    slugline: 'slug',
                    ednote: 'edit my note',
                    scheduled: moment(newsItem.firstpublished).add(1, 'hour')
                        .startOf('hour'),
                    internal_note: undefined,
                    language: undefined,
                },
                profile: undefined,
                news_coverage_status: {qcode: 'ncostat:int'},
                workflow_status: 'active',
                assigned_to: {
                    desk: 'desk2',
                    user: 'ident2',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
            });
        });

        it('prefers the assignment assignee over version_creator when building coverage', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'text',
                state: 'published',
                versioncreated: '2017-10-15T14:01:11',
                version_creator: 'editor-user',
                assignment: {
                    user: 'journalist-user',
                },
                task: {
                    desk: 'desk2',
                    user: 'editor-user',
                },
                firstpublished: '2017-10-15T16:00:00',
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                {},
            );

            expect(coverage.assigned_to.user).toBe('journalist-user');
            expect(coverage.assigned_to.desk).toBe('desk2');
        });

        it('coverage time is derived from news item\'s published time', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'text',
                state: 'published',
                versioncreated: '2017-10-15T14:01:11',
                version_creator: 'ident2',
                task: {
                    desk: 'desk2',
                    user: 'ident2',
                },
                firstpublished: '2017-10-15T16:00:00',
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                () => undefined,
            );

            expect(omit(coverage, ['coverage_id', 'planning._scheduledTime'])).toEqual({
                planning: {
                    g2_content_type: 'text',
                    slugline: 'slug',
                    ednote: 'edit my note',
                    scheduled: moment(newsItem.firstpublished).add(1, 'hour')
                        .startOf('hour'),
                    internal_note: undefined,
                    language: undefined,
                },
                profile: undefined,
                news_coverage_status: {qcode: 'ncostat:int'},
                workflow_status: 'active',
                assigned_to: {
                    desk: 'desk2',
                    user: 'ident2',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
            });
        });

        it('coverage multiple content is derived from profile default value', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'text',
                state: 'scheduled',
                versioncreated: '2017-10-15T14:01:11',
                version_creator: 'ident2',
                task: {
                    desk: 'desk2',
                    user: 'ident2',
                },
                firstpublished: '2017-10-15T16:00:00',
                schedule_settings: {utc_publish_schedule: '2017-10-15T20:00:00'},
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                {text: COVERAGE_PROFILE_MULTIPLE_CONTENT_TRUE},
            );

            expect(coverage.planning.multiple_content).toEqual(true);
        });

        it('coverage time is derived from news item\'s schedule time if item is scheduled for publishing', () => {
            const newsItem = {
                slugline: 'slug',
                ednote: 'edit my note',
                type: 'text',
                state: 'scheduled',
                versioncreated: '2017-10-15T14:01:11',
                version_creator: 'ident2',
                task: {
                    desk: 'desk2',
                    user: 'ident2',
                },
                firstpublished: '2017-10-15T16:00:00',
                schedule_settings: {utc_publish_schedule: '2017-10-15T20:00:00'},
            };

            const coverage = planningUtils.createCoverageFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                {},
            );

            expect(omit(coverage, ['coverage_id', 'planning._scheduledTime'])).toEqual({
                planning: {
                    g2_content_type: 'text',
                    slugline: 'slug',
                    ednote: 'edit my note',
                    scheduled: moment(newsItem.schedule_settings.utc_publish_schedule).add(1, 'hour')
                        .startOf('hour'),
                    internal_note: undefined,
                    language: undefined,
                },
                profile: undefined,
                news_coverage_status: {qcode: 'ncostat:int'},
                workflow_status: 'active',
                assigned_to: {
                    desk: 'desk2',
                    user: 'ident2',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
            });
        });
    });

    describe('createNewPlanningFromNewsItem', () => {
        const newsCoverageStatus = [{qcode: 'ncostat:int'}];
        const desk = 'desk1';
        const user = 'ident1';

        it('creates text coverage from unpublished news item with coverate time rounded off to nearest hour', () => {
            const newsItem = {
                _id: 'news1',
                slugline: 'slugger',
                ednote: 'Edit my note!',
                type: 'text',
                subject: 'sub',
                anpa_category: 'cat',
                urgency: 3,
                abstract: '<p>some abstractions</p>',
                state: 'in_progress',
                versioncreated: '2019-10-15T10:01:11',
                version_creator: 'ident1',
                task: {
                    desk: 'desk1',
                    user: 'ident1',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
                place: [{name: 'Australia'}],
            };

            const plan = planningUtils.createNewPlanningFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                () => undefined,
            );

            expect(plan).toEqual(jasmine.objectContaining({
                type: 'planning',
                slugline: 'slugger',
                ednote: 'Edit my note!',
                subject: 'sub',
                anpa_category: 'cat',
                urgency: 3,
                description_text: 'some abstractions',
                place: [{name: 'Australia'}],
                coverages: [jasmine.objectContaining({
                    coverage_id: jasmine.any(String),
                    planning: jasmine.objectContaining({
                        g2_content_type: 'text',
                        slugline: 'slugger',
                        ednote: 'Edit my note!',
                        scheduled: moment().add(1, 'hour')
                            .startOf('hour'),
                        _scheduledTime: moment().add(1, 'hour')
                            .startOf('hour'),
                    }),
                    news_coverage_status: {qcode: 'ncostat:int'},
                    workflow_status: 'active',
                    assigned_to: {
                        desk: 'desk1',
                        user: 'ident1',
                        priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                    },
                })],
            }));
        });

        it('perpetuate `marked_for_not_publication` flag', () => {
            const newsItem = {
                _id: 'news1',
                slugline: 'slugger',
                ednote: 'Edit my note!',
                type: 'text',
                subject: 'sub',
                anpa_category: 'cat',
                urgency: 3,
                abstract: '<p>some abstractions</p>',
                state: 'in_progress',
                version_creator: 'ident1',
                versioncreated: '2019-10-15T10:01:11',
                task: {
                    desk: 'desk1',
                    user: 'ident1',
                    priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                },
                flags: {marked_for_not_publication: true},
            };

            const plan = planningUtils.createNewPlanningFromNewsItem(
                newsItem,
                newsCoverageStatus,
                desk,
                contentTypes,
                () => undefined,
            );

            expect(plan).toEqual(jasmine.objectContaining({
                type: 'planning',
                slugline: 'slugger',
                ednote: 'Edit my note!',
                subject: 'sub',
                anpa_category: 'cat',
                urgency: 3,
                description_text: 'some abstractions',
                flags: {marked_for_not_publication: true},
                coverages: [jasmine.objectContaining({
                    coverage_id: jasmine.any(String),
                    planning: jasmine.objectContaining({
                        g2_content_type: 'text',
                        slugline: 'slugger',
                        ednote: 'Edit my note!',
                        scheduled: moment().add(1, 'hour')
                            .startOf('hour'),
                        _scheduledTime: moment().add(1, 'hour')
                            .startOf('hour'),
                    }),
                    news_coverage_status: {qcode: 'ncostat:int'},
                    workflow_status: 'active',
                    assigned_to: {
                        desk: 'desk1',
                        user: 'ident1',
                        priority: ASSIGNMENTS.DEFAULT_PRIORITY,
                    },
                })],
            }));
        });
    });

    describe('getPlanningItemActions', () => {
        const actions = [
            PLANNING.ITEM_ACTIONS.ADD_COVERAGE,
            PLANNING.ITEM_ACTIONS.SPIKE,
            PLANNING.ITEM_ACTIONS.UNSPIKE,
            PLANNING.ITEM_ACTIONS.DUPLICATE,
            PLANNING.ITEM_ACTIONS.EDIT_PLANNING,

            PLANNING.ITEM_ACTIONS.CANCEL_PLANNING,
            PLANNING.ITEM_ACTIONS.CANCEL_ALL_COVERAGE,

            EVENTS.ITEM_ACTIONS.CANCEL_EVENT,
            EVENTS.ITEM_ACTIONS.UPDATE_TIME,
            EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT,
            EVENTS.ITEM_ACTIONS.POSTPONE_EVENT,
            EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING,
        ];

        const callBacks = {};

        for (const action of actions) {
            callBacks[action.actionName] = noop;
        }

        let locks: ILockedItems;
        let session;
        let planning;
        let event;
        let privileges;

        beforeEach(() => {
            session = sessions[0];
            locks = {
                event: {},
                planning: {},
                recurring: {},
                assignment: {},
            };
            event = null;
            planning = {
                _id: 'plan1',
                type: 'planning',
                state: 'draft',
                coverages: [],
            };
            privileges = {
                [PRIVILEGES.PLANNING_MANAGEMENT]: 1,
                [PRIVILEGES.SPIKE_PLANNING]: 1,
                [PRIVILEGES.EVENT_MANAGEMENT]: 1,
                [PRIVILEGES.SPIKE_EVENT]: 1,
            };
        });

        it('draft event and planning', () => {
            const itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Spike planning',
                'Duplicate',
                'Edit',
            ]);
        });

        it('postponed event and planning', () => {
            planning.state = 'postponed';

            const itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Duplicate',
                'Edit',
            ]);
        });

        it('canceled event and planning', () => {
            planning.state = 'cancelled';

            let itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, ['Duplicate', 'Edit']);

            planning.related_events = [{
                _id: 'event1',
                link_type: 'primary',
            }];

            event = {
                _id: 'event1',
                state: 'cancelled',
                planning_ids: ['plan1'],
            };

            itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [event],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, ['Duplicate', 'Edit']);
        });

        it('rescheduled event and planning', () => {
            planning.state = 'rescheduled';

            let itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Duplicate',
            ]);

            planning.related_events = [{
                _id: 'event1',
                link_type: 'primary',
            }];

            event = {
                _id: 'event1',
                state: 'rescheduled',
                planning_ids: ['plan1'],
            };

            itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [event],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Duplicate',
            ]);
        });

        it('unposted event and unposted planning', () => {
            planning.state = 'killed';

            planning.related_events = [{
                _id: 'event1',
                link_type: 'primary',
            }];

            event = {
                _id: 'event1',
                state: 'killed',
                planning_ids: ['plan1'],
            };

            let itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [event],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Duplicate',
            ]);
        });

        it('posted event and unposted planning', () => {
            planning.state = 'killed';

            planning.related_events = [{
                _id: 'event1',
                link_type: 'primary',
            }];

            event = {
                _id: 'event1',
                state: 'scheduled',
                planning_ids: ['plan1'],
            };

            let itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [event],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Duplicate',
                'Edit',
            ]);
        });

        it('add coverage', () => {
            session = sessions[0];
            planning.lock_user = 'ident1';
            planning.lock_session = 'session1';
            locks.planning.plan1 = {
                item_id: 'plan1',
                item_type: 'planning',
                user: 'ident1',
                session: 'session1',
                action: 'edit',
                time: '2023-04-20T13:01:11+0000',
            };

            let itemActions = planningUtils.getPlanningActions({
                item: planning,
                events: [],
                session: session,
                privileges: privileges,
                lockedItems: locks,
                callBacks: callBacks,
                contentTypes: contentTypes,
            });

            expectActions(itemActions, [
                'Add coverage',
                'Spike planning',
                'Duplicate',
                'Edit',
            ]);
        });
    });

    describe('modifyForClient', () => {
        it('convert genre array to object', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {
                            genre: [{name: 'foo', qcode: 'bar'}],
                        },
                    },
                ],
            };

            planningUtils.modifyForClient(planning);
            expect(get(planning, 'coverages[0].planning.genre.name')).toEqual('foo');
            expect(get(planning, 'coverages[0].planning.genre.qcode')).toEqual('bar');
        });

        it('if genre an object then don\'t touch genre', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {
                            genre: {name: 'foo', qcode: 'bar'},
                        },
                    },
                ],
            };

            planningUtils.modifyForClient(planning);
            expect(get(planning, 'coverages[0].planning.genre.name')).toEqual('foo');
            expect(get(planning, 'coverages[0].planning.genre.qcode')).toEqual('bar');
        });

        it('delete genre field', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {genre: null},
                    },
                ],
            };

            planningUtils.modifyForClient(planning);
            expect(get(planning, 'coverages[0].planning')).toEqual({});
        });
    });

    describe('modifyForServer', () => {
        it('convert genre object to array', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {
                            genre: {name: 'foo', qcode: 'bar'},
                        },
                    },
                ],
            };

            planningUtils.modifyForServer(planning);
            expect(get(planning, 'coverages[0].planning.genre[0].name')).toEqual('foo');
            expect(get(planning, 'coverages[0].planning.genre[0].qcode')).toEqual('bar');
        });

        it('array is not modified', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {
                            genre: [1, 2],
                        },
                    },
                ],
            };

            planningUtils.modifyForServer(planning);
            expect(get(planning, 'coverages[0].planning.genre')).toEqual([1, 2]);
        });

        it('set genre to  null', () => {
            let planning = {
                state: 'draft',
                coverages: [
                    {
                        _id: '123',
                        planning: {},
                    },
                ],
            };

            planningUtils.modifyForServer(planning);
            expect(get(planning, 'coverages[0].planning.genre')).toBeNull(null);
        });
    });

    describe('canRemoveCoverage', () => {
        afterEach(() => {
            appConfig.long_event_duration_threshold = -1;
        });

        it('draft coverages can be removed', () => {
            const planning = {state: 'draft'};
            const coverage = {
                _id: '123',
                planning: {
                    genre: {name: 'foo', qcode: 'bar'},
                },
                workflow_status: 'draft',
            };

            expect(planningUtils.canRemoveCoverage(coverage, planning)).toBe(true);
        });

        it('cancelled coverages can be removed only if planning item is not cancelled', () => {
            const planning = {state: 'draft'};
            const coverage = {
                _id: '123',
                planning: {
                    genre: {name: 'foo', qcode: 'bar'},
                },
                workflow_status: 'cancelled',
            };

            expect(planningUtils.canRemoveCoverage(coverage, planning)).toBe(true);
        });

        it('no coverages can be removed if planning item is cancelled', () => {
            const planning = {state: 'cancelled'};
            const coverage = {
                _id: '123',
                planning: {
                    genre: {name: 'foo', qcode: 'bar'},
                },
                workflow_status: 'draft',
            };

            expect(planningUtils.canRemoveCoverage(coverage, planning)).toBe(false);
        });
    });

    describe('filterCoveragesForList', () => {
        const coverages = [
            {coverage_id: 'c1', planning: {scheduled: '2026-09-07T12:00:00+0000', language: 'fi'}},
            {coverage_id: 'c2', planning: {scheduled: '2026-09-08T12:00:00+0000', language: 'en'}},
            {coverage_id: 'c3', planning: {language: 'fi'}},
        ];
        const adHocPlanning = {type: 'planning', _id: 'p1'};
        const linkedPlanning = {type: 'planning', _id: 'p2', related_events: [{_id: 'e1', link_type: 'primary'}]};
        const event = {type: 'event', _id: 'e1'};
        const ids = (result) => result.map((coverage) => coverage.coverage_id);
        const filter = (item, options) => ids(planningUtils.filterCoveragesForList(item, coverages, options));

        it('ad-hoc planning items only show coverages scheduled on the day group', () => {
            expect(filter(adHocPlanning, {date: '2026-09-07', activeFilter: MAIN.FILTERS.PLANNING})).toEqual(['c1']);
            expect(filter(adHocPlanning, {date: '2026-09-07', activeFilter: MAIN.FILTERS.COMBINED})).toEqual(['c1']);
        });

        it('planning items linked to an event show all coverages in the combined view only', () => {
            expect(filter(linkedPlanning, {date: '2026-09-07', activeFilter: MAIN.FILTERS.PLANNING}))
                .toEqual(['c1']);
            expect(filter(linkedPlanning, {date: '2026-09-07', activeFilter: MAIN.FILTERS.COMBINED}))
                .toEqual(['c1', 'c2', 'c3']);
        });

        it('events only show coverages scheduled on the day group', () => {
            expect(filter(event, {date: '2026-09-07', activeFilter: MAIN.FILTERS.EVENTS})).toEqual(['c1']);
            expect(filter(event, {date: '2026-09-08', activeFilter: MAIN.FILTERS.COMBINED})).toEqual(['c2']);
            expect(filter(event, {date: '2026-09-09', activeFilter: MAIN.FILTERS.EVENTS})).toEqual([]);
        });

        it('filters by the list language filter', () => {
            expect(filter(event, {date: '2026-09-08', activeFilter: MAIN.FILTERS.EVENTS, filterLanguage: 'en'}))
                .toEqual(['c2']);
            expect(filter(adHocPlanning, {
                date: '2026-09-07',
                activeFilter: MAIN.FILTERS.PLANNING,
                filterLanguage: 'en',
            })).toEqual([]);
        });
    });

    describe('defaultCoverageValues', () => {
        it('set coverage time from the event itself', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            const eventEnd = moment('2119-03-17T09:00:00+11:00');
            const event = {
                type: 'event',
                name: 'Event',
                language: 'fi',
                dates: {start: moment('2119-03-17T08:00:00+11:00'), end: eventEnd},
            };

            const coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, event);

            const expected = eventEnd.clone().add(1, 'hour');

            expect(coverage.planning.scheduled.toISOString()).toBe(expected.toISOString());
            expect(coverage.planning.language).toBe('fi');
        });

        it('set coverage time for adhock planning', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            let planned = moment('2119-03-15T09:00:00+11:00');
            const plan = {
                slugline: 'Test',
                internal_note: 'Internal Note',
                ednote: 'Ed note',
                planning_date: planned
            };

            let coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, plan, null);

            expect(coverage.planning.scheduled.toISOString()).toBe(planned.add(1, 'hour').toISOString());

            planned = moment('2119-03-15T09:33:00+11:00');
            plan.planning_date = planned;
            coverage = planningUtils.defaultCoverageValues(
                newsCoverageStatus,
                plan,
                null
            );

            expect(coverage.planning.scheduled.toISOString()).toBe(
                planned.add(2, 'hour')
                    .startOf('hour')
                    .toISOString()
            );
        });
        it('set coverage time from event', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            const planned = moment('2119-03-15T09:00:00+11:00');
            let eventEnd = moment('2119-03-17T09:00:00+11:00');
            const plan = {
                slugline: 'Test',
                internal_note: 'Internal Note',
                ednote: 'Ed note',
                planning_date: planned,
                related_events: [{
                    _id: 'xxx',
                    link_type: 'primary',
                }],
            };
            const event = {dates: {end: eventEnd}};

            let coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, plan, event);

            expect(coverage.planning.scheduled.toISOString()).toBe(eventEnd.add(1, 'hour').toISOString());

            eventEnd = moment('2119-03-17T09:33:00+11:00');
            event.dates.end = eventEnd;

            coverage = planningUtils.defaultCoverageValues(
                newsCoverageStatus,
                plan,
                event
            );

            expect(coverage.planning.scheduled.toISOString()).toBe(eventEnd.add(1, 'hour').toISOString());
        });
        it('ignores an invalid date from a custom due date strategy', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            const event = {
                type: 'event',
                name: 'Event',
                dates: {start: null, end: null},
            };
            const originalCoverageConfig = appConfig.coverage;

            appConfig.coverage = {
                ...originalCoverageConfig,
                getDueDateStrategy: (_planningItem, eventItem) => moment(eventItem.dates?.end),
            };

            try {
                const coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, event);

                expect(coverage.planning.scheduled.isValid()).toBe(true);
                expect(coverage.planning._scheduledTime.isValid()).toBe(true);
            } finally {
                appConfig.coverage = originalCoverageConfig;
            }
        });
        it('passes the parent event to a custom due date strategy without a separate related event', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            const eventEnd = moment('2119-03-17T09:00:00+11:00');
            const event = {
                type: 'event',
                name: 'Event',
                dates: {start: moment('2119-03-17T08:00:00+11:00'), end: eventEnd},
            };
            const originalCoverageConfig = appConfig.coverage;

            appConfig.coverage = {
                ...originalCoverageConfig,
                getDueDateStrategy: (item, eventItem) => {
                    expect(item).toBe(event);
                    expect(eventItem).toBe(event);

                    return item.type === 'event' ? moment(item.dates.end) : null;
                },
            };

            try {
                const coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, event);

                expect(coverage.planning.scheduled.toISOString()).toBe(eventEnd.toISOString());
                expect(coverage.planning._scheduledTime).toEqual(eventEnd);
            } finally {
                appConfig.coverage = originalCoverageConfig;
            }
        });
        it('still passes the planning parent and related event to a custom due date strategy', () => {
            const newsCoverageStatus: Array<IPlanningNewsCoverageStatus> = [
                {qcode: 'ncostat:int', name: 'Coverage intended', label: 'Planned'},
            ];
            const plan: Partial<IPlanningItem> = {
                type: 'planning',
                planning_date: moment('2119-03-15T09:00:00+11:00'),
            };
            const event = {
                ...events[0],
                dates: {
                    ...events[0].dates,
                    start: moment('2119-03-17T08:00:00+11:00'),
                    end: moment('2119-03-17T09:00:00+11:00'),
                },
            };
            const originalCoverageConfig = appConfig.coverage;

            appConfig.coverage = {
                ...originalCoverageConfig,
                getDueDateStrategy: (item, eventItem) => {
                    expect(item).toBe(plan);
                    expect(eventItem).toBe(event);

                    return item.type === 'planning' ? moment(item.planning_date).add(2, 'hours') : null;
                },
            };

            try {
                const coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, plan, event);

                expect(coverage.planning.scheduled).toEqual(
                    moment(plan.planning_date).add(2, 'hours')
                );
            } finally {
                appConfig.coverage = originalCoverageConfig;
            }
        });
        it('no coverage schedule date for long event', () => {
            const newsCoverageStatus = [{qcode: 'ncostat:int'}];
            const planned = moment('2119-03-15T09:00:00+11:00');
            const eventStart = moment('2119-03-17T09:00:00+11:00');
            const eventEnd = moment('2119-03-17T19:00:00+11:00');
            const plan = {
                slugline: 'Test',
                internal_note: 'Internal Note',
                ednote: 'Ed note',
                planning_date: planned,
                related_events: [{
                    _id: 'xxx',
                    link_type: 'primary',
                }],
            };
            const event = {dates: {end: eventEnd, start: eventStart}};

            appConfig.long_event_duration_threshold = 4;
            let coverage = planningUtils.defaultCoverageValues(newsCoverageStatus, plan, event);

            expect(get(coverage, 'planning.scheduled', null)).toBeNull(null);
        });
    });
});
