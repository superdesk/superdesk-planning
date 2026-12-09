import {test, expect} from '@playwright/test';
import moment from 'moment';

import {setup, login, waitForPageLoad, SubNavBar} from '../utils/common';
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

        await new SubNavBar(page).createEvent();
        await editor.waitTillOpen();
        await editor.type({
            'dates.start.date': start.format('DD/MM/YYYY'),
            'dates.end.date': end.format('DD/MM/YYYY'),
            'dates.recurring.enable': true,
        });

        await expect(editor.getField('dates.recurring.until').element).toHaveValue(end.format('DD/MM/YYYY'));
        await editor.openRecurrenceEndCalendar();
        await editor.expectRecurrenceEndCalendarMonth(end.format('MMMM'), end.format('YYYY'));
    });
});
