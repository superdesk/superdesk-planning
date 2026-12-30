import {test, expect} from '@playwright/test';
import type {Page} from '@playwright/test';
import moment from 'moment';

import {setup, login, waitForPageLoad, addItems, SubNavBar, UiFrameworkModal, CLIENT_FORMAT} from '../utils/common';
import {EmbeddedCoverageEditor, EventEditor} from '../page-object-models/planning';
import {createEventFor} from '../utils/fixtures/events';

test.describe('Planning.Events: event templates', () => {
    let editor: EventEditor;
    let subnav: SubNavBar;
    let modal: UiFrameworkModal;

    const event = {
        'dates.start.date': '12/12/2045',
        'dates.start.time': '00:00',
        'dates.end.time': '00:59',
        slugline: 'Event',
        name: 'Test',
        definition_short: 'Desc.',
        definition_long: 'Desc. Long',
        internal_note: 'Internal',
        ednote: 'Ed. Note',
        occur_status: 'Planned, occurence planned only',

        calendars: ['Sport', 'Finance'],
        anpa_category: ['Domestic Sport'],
        subject: ['sports awards'],

        links: ['https://www.google.com.au', 'https://en.wikipedia.org'],
    };

    const expectedEvent = Object.assign({}, event, {
        'dates.end.date': '12/12/2045',
    });

    test.beforeEach(async ({page}) => {
        editor = new EventEditor(page);
        subnav = new SubNavBar(page);
        modal = new UiFrameworkModal(page);

        await setup(page, 'planning_prepopulate_data', '/#/planning');
        await login(page);
        await waitForPageLoad.planning(page);
        await subnav.createEvent();
        await editor.waitTillOpen();
    });

    test('can create a template from an Event', async ({page}) => {
        // Create the Event which will be used as the template
        await editor.openAllToggleBoxes();
        await editor.type(event);
        await editor.expect(expectedEvent);
        await editor.waitForAutosave();
        await editor.createButton.click();
        await editor.waitLoadingComplete();

        // Now create the Template
        await editor.actionMenu.open();
        await editor.actionMenu
            .getAction('Save event as a template')
            .click();
        await modal.waitTillOpen();
        await modal.element
            .getByRole('textbox')
            .fill('Example');
        await modal.getFooterButton('Submit').click();
        await modal.waitTillClosed();

        // Wait for the Editor to re-render
        // otherwise the close button may re-render during attempts to click it
        await page.waitForTimeout(3500);
        await editor.closeButton.click();
        await editor.waitTillClosed();

        // Open Manage Templates modal
        await subnav.menuBtn.click();
        await subnav.menu.getByText('Manage event templates').click();

        // Make sure our new template is there
        await modal.waitTillOpen();
        await expect(
            modal.element.getByTestId('list-page--items').locator('.sd-list-item')
        ).toHaveCount(1);
        await expect(
            modal.element.getByTestId('list-page--items').locator('.sd-list-item')
        ).toContainText('Example');

        // Filter templates to show our new one and make sure it exists in the list
        await modal.element
            .locator('.search-handler')
            .getByRole('textbox')
            .fill('Exam');
        await page.keyboard.press('Enter');

        await expect(modal.element
            .getByTestId('list-page--filters-active')
            .getByText('Exam')).toBeVisible();

        // Modify search query to exclude our template and make sure it's not in the list
        await expect(
            modal.element.getByTestId('list-page--items').locator('.sd-list-item')
        ).toHaveCount(1);
        await expect(
            modal.element.getByTestId('list-page--items').locator('.sd-list-item')
        ).toContainText('Example');

        await modal.element
            .locator('.search-handler')
            .getByRole('textbox')
            .fill('ExamTest');
        await page.keyboard.press('Enter');

        await expect(
            modal.element
                .getByTestId('list-page--filters-active')
                .getByText('ExamTest')
        ).toBeVisible();

        await expect(
            modal.element.locator('.sd-list-item')
        ).toContainText('There are no items matching the search')

        // Clear the search filter
        await modal.element
            .locator('.search-handler')
            .getByRole('textbox')
            .clear();
        await page.keyboard.press('Enter');

        // Open our filter and make sure the template_name is correct
        await modal.element
            .getByTestId('list-page--items')
            .locator('.sd-list-item')
            .hover();

        await modal.element
            .getByTestId('list-page--items')
            .locator('.sd-list-item')
            .locator('.icon-pencil')
            .click();

        await expect(
            modal.element.getByTestId('gform-input--template_name')
        ).toHaveValue('Example');

        // Close the Manage Templates modal
        await modal.getFooterButton('Close').click();

        // Create a new Event from this template
        await subnav.plusBtn.click();
        await subnav.createMenu
            .getByRole('textbox')
            .fill('Example');

        await subnav.createMenu
            .getByRole('button')
            .getByText('Example')
            .click();

        // Check the form values are the same as the template (excluding date/time values)
        await editor.waitLoadingComplete();
        await editor.openAllToggleBoxes();

        await editor.expect(Object.assign({}, expectedEvent, {
            'dates.start.date': '',
            'dates.start.time': '',
            'dates.end.time': '',
            'dates.end.date': '',
        }));
    });
});

test.describe('Planning.Events: coverage due dates of event templates', () => {
    const EVENT_ID = 'template_event_1';
    const TEMPLATE_NAME = 'Coverage template';

    let editor: EventEditor;
    let subnav: SubNavBar;

    test.beforeEach(async ({page}) => {
        editor = new EventEditor(page);
        subnav = new SubNavBar(page);

        await setup(page, 'planning_prepopulate_data', '/#/planning');
    });

    async function createEventFromTemplate(page: Page, templateData?: {[key: string]: any}): Promise<void> {
        const event = createEventFor.yesterday({
            guid: EVENT_ID,
            name: 'Template event',
            slugline: 'template-event',
        });

        await addItems(page.request, 'events', [{
            ...event,
            coverages: ['text', 'picture'].map((contentType) => ({
                workflow_status: 'draft',
                news_coverage_status: {qcode: 'ncostat:int', name: 'coverage intended', label: 'Planned'},
                planning: {
                    g2_content_type: contentType,
                    language: 'en',
                    slugline: 'template-event',
                    scheduled: event.dates.end,
                },
            })),
        }]);
        await addItems(page.request, 'events_template', [{
            template_name: TEMPLATE_NAME,
            based_on_event: EVENT_ID,
            ...(templateData == null ? {} : {data: templateData}),
        }]);

        await login(page);
        await waitForPageLoad.planning(page);
        await subnav.createEventFromTemplate(TEMPLATE_NAME);
        await editor.waitTillOpen();
        await editor.waitLoadingComplete();
    }

    async function expandCoverages(): Promise<void> {
        await editor.getCoverageEditor(0).expand();
        await editor.getCoverageEditor(1).expand();
    }

    // A future date, otherwise the due date falls back to the current time
    const getEventDate = () => moment()
        .add(1, 'day')
        .format(CLIENT_FORMAT);

    test('default to the event dates once those are entered', async ({page}) => {
        const eventDate = getEventDate();

        await createEventFromTemplate(page);
        await expandCoverages();

        await editor.expect({
            'dates.start.date': '',
            'dates.start.time': '',
            'dates.end.date': '',
            'dates.end.time': '',
        });
        for (const index of [0, 1]) {
            await editor.getCoverageEditor(index).expect({
                'scheduled.date': '',
                'scheduled.time': '',
            });
        }

        await editor.type({
            'dates.start.date': eventDate,
            'dates.start.time': '10:00',
            'dates.end.time': '12:00',
        });

        // Due one hour after the event ends
        for (const index of [0, 1]) {
            await editor.getCoverageEditor(index).expect({
                'scheduled.date': eventDate,
                'scheduled.time': '13:00',
            });
        }
    });

    test('keep a due date that was edited by the user', async ({page}) => {
        const eventDate = getEventDate();

        await createEventFromTemplate(page);
        await expandCoverages();

        await editor.type({
            'dates.start.date': eventDate,
            'dates.start.time': '10:00',
            'dates.end.time': '12:00',
        });
        await editor.getCoverageEditor(0).expect({'scheduled.time': '13:00'});
        await editor.getCoverageEditor(1).expect({'scheduled.time': '13:00'});

        await editor.getCoverageEditor(0).type({'scheduled.time': '15:30'});
        await editor.type({'dates.end.time': '14:00'});

        await editor.getCoverageEditor(1).expect({
            'scheduled.date': eventDate,
            'scheduled.time': '15:00',
        });
        await editor.getCoverageEditor(0).expect({
            'scheduled.date': eventDate,
            'scheduled.time': '15:30',
        });
    });

    test('are only changed for coverages of the event itself', async ({page}) => {
        const embeddedCoverages = new EmbeddedCoverageEditor(editor);
        const embeddedDueDate = moment()
            .add(5, 'days')
            .set({hour: 9, minute: 15, second: 0, millisecond: 0});

        await createEventFromTemplate(page, {
            embedded_planning: [{
                coverages: [{
                    coverage_id: 'embedded_coverage_1',
                    g2_content_type: 'text',
                    language: 'en',
                    news_coverage_status: 'ncostat:int',
                    scheduled: embeddedDueDate.toISOString(),
                    slugline: 'embedded-coverage',
                }],
            }],
        });

        const eventDate = getEventDate();
        const embeddedCoverage = embeddedCoverages.getRelatedCoverage(0, 0);
        // The embedded planning uses the same test ids for its coverages, so look inside the event's own group
        const eventCoverage = editor.getFormGroup('coverages').getByTestId('field-coverages[0]');

        await expect(embeddedCoverages.getPlanningItem(0)).toBeVisible();
        await embeddedCoverages.expand(0);
        await expect(embeddedCoverage).toContainText(embeddedDueDate.format(`${CLIENT_FORMAT} @ HH:mm`));

        await expect(eventCoverage).toContainText('Not scheduled yet');

        await editor.type({
            'dates.start.date': eventDate,
            'dates.start.time': '10:00',
            'dates.end.time': '12:00',
        });
        await expect(eventCoverage).toContainText(`${eventDate} @ 13:00`);

        await expect(embeddedCoverage).toBeVisible();
        await expect(embeddedCoverage).not.toContainText('13:00');
    });
});
