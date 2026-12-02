import {test, expect} from '@playwright/test';

import {
    setup,
    login,
    waitForPageLoad,
    addItems,
    lockItemAsUser,
    forceUnlockItem,
} from './utils/common';
import {EventEditor, PlanningEditor, PlanningList} from './page-object-models/planning';
import {createEventFor} from './utils/fixtures/events';
import {createPlanningFor} from './utils/fixtures/planning';

const PLAN_ID = 'locked_plan_1';
const EVENT_ID = 'locked_event_1';

const COVERAGE = {
    coverage_id: 'locked_plan_coverage_1',
    workflow_status: 'draft',
    news_coverage_status: {qcode: 'ncostat:int', name: 'coverage intended', label: 'Planned'},
    planning: {
        g2_content_type: 'text',
        slugline: 'Locked Coverage',
    },
};

test.describe('Planning: coverages of an item locked by another user', () => {
    let list: PlanningList;

    test.beforeEach(async ({page}) => {
        list = new PlanningList(page);

        await setup(page, 'planning_prepopulate_data', '/#/planning');
        // The reset wipes the phone-home config; seed it done so its prompt
        // cannot appear mid-test and swallow a click
        await addItems(page.request, 'config', [{_id: 'phone_home', val: {done: 1}}]);
    });

    test('a coverage of a locked planning item opens read-only', async ({page}) => {
        const editor = new PlanningEditor(page);

        await addItems(page.request, 'planning', [createPlanningFor.today({
            guid: PLAN_ID,
            slugline: 'Locked Planning',
            coverages: [COVERAGE],
        })]);
        await lockItemAsUser(page.request, PLAN_ID, 'admin2');
        await login(page);
        await waitForPageLoad.planning(page);

        await expect(list.item(0).getByTestId('item-locked-indicator')).toBeVisible();

        await list.item(0).dblclick();
        await editor.waitTillOpen();

        await expect(editor.fields.slugline.element).toHaveValue('Locked Planning');
        await expect(editor.fields.slugline.element).toBeDisabled();
        await expect(editor.editButton).not.toBeAttached();

        const coverageEditor = editor.getCoverageEditor(0);

        await coverageEditor.expand();
        await expect(coverageEditor.fields.slugline.element).toHaveValue('Locked Coverage');
        await expect(coverageEditor.fields.slugline.element).toBeDisabled();
        await expect(coverageEditor.fields.content_type.element).toBeDisabled();
        await expect(coverageEditor.fields.ednote.element).toBeDisabled();
        await expect(coverageEditor.fields.news_coverage_status.element).toBeDisabled();

        // Fields enabling after the unlock proves the read-only state was
        // lock-driven. No "Item Unlocked" modal here: it only notifies the
        // session whose lock was removed, and this session never held it
        await forceUnlockItem(page.request, 'planning', PLAN_ID);
        await expect(list.item(0).getByTestId('item-locked-indicator')).not.toBeAttached();

        await expect(editor.editButton).toBeVisible();
        await editor.editButton.click();
        await expect(editor.fields.slugline.element).toBeEnabled();

        // Entering edit mode can remount the coverage collapsed; reopen as needed
        await expect(async () => {
            if (!(await coverageEditor.fields.slugline.element.isVisible())) {
                await coverageEditor.expand();
            }
            await expect(coverageEditor.fields.slugline.element).toBeEnabled({timeout: 2000});
        }).toPass({timeout: 20000});
    });

    test('a coverage of a locked event opens as a read-only preview', async ({page}) => {
        const editor = new EventEditor(page);

        await addItems(page.request, 'events', [createEventFor.today({
            guid: EVENT_ID,
            name: 'Locked Event',
            slugline: 'Locked Event',
        })]);
        await addItems(page.request, 'planning', [createPlanningFor.today({
            guid: PLAN_ID,
            slugline: 'Locked Planning',
            related_events: [{_id: EVENT_ID, link_type: 'primary'}],
            coverages: [COVERAGE],
        })]);
        await lockItemAsUser(page.request, EVENT_ID, 'admin2');
        await login(page);
        await waitForPageLoad.planning(page);

        await expect(list.item(0).getByTestId('item-locked-indicator')).toBeVisible();

        await list.item(0).dblclick();
        await editor.waitTillOpen();

        await expect(editor.fields.slugline.element).toHaveValue('Locked Event');
        await expect(editor.fields.slugline.element).toBeDisabled();
        await expect(editor.editButton).not.toBeAttached();

        await editor.relatedPlanningItems.first().click();
        await expect(editor.relatedPlanningsGroup).toContainText('Locked Planning');

        await editor.relatedPlanningCoverageCards.first().click();

        await expect(editor.relatedPlanningsGroup).toContainText(/coverage type/i);
        await expect(editor.relatedPlanningsGroup).toContainText('Locked Coverage');
        // The coverage must render as a preview; a regression to the editable
        // form would mount form controls inside the group
        await expect(editor.relatedPlanningsGroup.locator('input, textarea, select')).toHaveCount(0);
    });
});
