import {test, expect} from '@playwright/test';
import moment from 'moment';

import {setup, login, waitForPageLoad, SubNavBar, DATE_PICKER_FORMAT} from '../utils/common';
import {EventEditor} from '../page-object-models/planning';

test.describe('Planning.Events: recurrence end date', () => {
    let editor: EventEditor;

    test.beforeEach(async({page}) => {
        editor = new EventEditor(page);
        await setup(page, 'planning_prepopulate_data', '/#/planning');
        await login(page);
        await waitForPageLoad.planning(page);
    });

    test('prefills the first event end date and opens the calendar on that month', async({page}) => {
        const start = moment().add(3, 'months').startOf('month').add(9, 'days');
        const end = start.clone().add(1, 'month');
        const laterEnd = end.clone().add(2, 'months');

        await new SubNavBar(page).createEvent();
        await editor.waitTillOpen();
        await editor.type({
            'dates.start.date': start.format(DATE_PICKER_FORMAT),
            'dates.end.date': end.format(DATE_PICKER_FORMAT),
            'dates.recurring.enable': true,
        });

        await expect(editor.getField('dates.recurring.until').element).toHaveValue(end.format(DATE_PICKER_FORMAT));
        await editor.openRecurrenceEndCalendar();
        await editor.expectRecurrenceEndCalendarMonth(end.format('MMMM'), end.format('YYYY'));

        await editor.openRecurrenceEndCalendar();
        await editor.type({'dates.recurring.until': laterEnd.format(DATE_PICKER_FORMAT)});
        await expect(editor.getField('dates.recurring.until').element).toHaveValue(laterEnd.format(DATE_PICKER_FORMAT));
        await editor.openRecurrenceEndCalendar();
        await editor.expectRecurrenceEndCalendarMonth(laterEnd.format('MMMM'), laterEnd.format('YYYY'));
    });

    test('saves a timed event when the recurrence ends on its first day', async({page}) => {
        const date = moment().add(3, 'months').format(DATE_PICKER_FORMAT);

        await new SubNavBar(page).createEvent();
        await editor.waitTillOpen();
        await editor.type({
            name: 'Same-day timed recurring event',
            slugline: 'Same-day timed recurring event',
            'dates.start.date': date,
            'dates.end.date': date,
            'dates.start.time': '10:00',
            'dates.end.time': '11:00',
        });
        await editor.timezone.clear();
        await editor.timezone.type('Etc/UTC');
        await editor.type({'dates.recurring.enable': true});
        await expect(editor.getField('dates.recurring.until').element).toHaveValue(date);

        const created = page.waitForResponse((response) => (
            response.request().method() === 'POST' && response.url().endsWith('/api/events')
        ));

        await editor.createAndWait();
        const response = await created;

        expect(response.status()).toBe(201);
        const saved = await response.json();
        const expectedDate = moment(date, DATE_PICKER_FORMAT).format('YYYY-MM-DD');

        expect(saved.dates.tz).toBe('Etc/UTC');
        expect(moment.utc(saved.dates.start).format('YYYY-MM-DD HH:mm')).toBe(`${expectedDate} 10:00`);
        expect(moment.utc(saved.dates.end).format('YYYY-MM-DD HH:mm')).toBe(`${expectedDate} 11:00`);
        expect(moment.utc(saved.dates.recurring_rule.until).format('YYYY-MM-DD HH:mm:ss'))
            .toBe(`${expectedDate} 23:59:59`);
        await expect(editor.closeButton).toHaveText('Close');
    });
});
