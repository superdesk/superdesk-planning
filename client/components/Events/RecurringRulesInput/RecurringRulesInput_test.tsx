import moment from 'moment-timezone';

import {getDefaultRecurringRule} from './index';

describe('getDefaultRecurringRule', () => {
    it('uses the end date, or the start date when no end date is set', () => {
        const start = moment.utc('2030-01-15T00:00:00Z');
        const end = moment.utc('2030-02-20T00:00:00Z');

        expect(moment(getDefaultRecurringRule({start: start, end: end, all_day: true}).until).format('YYYY-MM-DD'))
            .toBe('2030-02-20');
        expect(moment(getDefaultRecurringRule({start: start, all_day: true}).until).format('YYYY-MM-DD'))
            .toBe('2030-01-15');
        expect(getDefaultRecurringRule({}).until).toBeNull();
    });

    it('uses the event timezone for timed dates', () => {
        const end = moment.utc('2030-02-20T01:00:00Z');

        expect(moment(getDefaultRecurringRule({end: end, tz: 'America/New_York'}).until).format('YYYY-MM-DD'))
            .toBe('2030-02-19');
    });
});
