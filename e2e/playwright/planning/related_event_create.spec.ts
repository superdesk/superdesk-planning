import {test, expect} from '@playwright/test';
import type {APIRequestContext} from '@playwright/test';

import {setup, login, waitForPageLoad, addItems, baseBackendUrl} from '../utils/common';
import {AdvancedSearch, EmbeddedEventEditor, PlanningEditor, PlanningList} from '../page-object-models/planning';
import {createPlanningFor} from '../utils/fixtures/planning';

const PLANNING_ID = 'planning-for-new-related-event';
const EVENT_NAME = 'New Related Event';

async function getJson(request: APIRequestContext, path: string): Promise<any> {
    const response = await request.get(`${baseBackendUrl}/${path}`, {failOnStatusCode: true});

    return response.json();
}

test.describe('Planning: create a related event from the planning editor', () => {
    let search: AdvancedSearch;
    let list: PlanningList;
    let editor: PlanningEditor;
    let embedded: EmbeddedEventEditor;

    test.beforeEach(async({page}) => {
        search = new AdvancedSearch(page);
        list = new PlanningList(page);
        editor = new PlanningEditor(page);
        embedded = new EmbeddedEventEditor(editor);

        await setup(page, 'planning_prepopulate_data', '/#/planning');
        await addItems(page.request, 'planning', [
            createPlanningFor.today({_id: PLANNING_ID, slugline: 'RELATED-CREATE-PLAN'}),
        ]);
        await login(page);
        await waitForPageLoad.planning(page);
    });

    test('saving the planning item creates, unlocks and links the new event', async({page}) => {
        await search.viewPlanningOnly();
        await list.expectItemCount(1);
        await list.item(0).dblclick();
        await editor.waitTillOpen();
        await editor.waitLoadingComplete();

        await embedded.addNew();
        await embedded.setName(0, EVENT_NAME);

        const planningSaved = page.waitForResponse((response) => (
            response.request().method() === 'PATCH' && response.url().includes(`/api/planning/${PLANNING_ID}`)
        ));

        await embedded.planningSaveButton.click();
        expect((await planningSaved).status()).toBe(200);
        await expect(embedded.planningSaveButton).toBeDisabled();
        await expect(page.getByTestId('notification--error')).toHaveCount(0);

        const events = (await getJson(page.request, 'events'))._items
            .filter((event) => event.name === EVENT_NAME);

        expect(events).toHaveLength(1);
        expect(events[0]._id).not.toContain('tempId-');
        expect(events[0].lock_user ?? null).toBeNull();

        const planning = await getJson(page.request, `planning/${PLANNING_ID}`);

        expect(planning.related_events).toEqual([
            expect.objectContaining({_id: events[0]._id, link_type: 'primary'}),
        ]);
    });
});
