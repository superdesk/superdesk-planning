import {Page} from '@playwright/test';

export {SubNavBar} from './subNavBar';
export {Popup} from './popup';
export {ActionMenu, getMenuItem} from './actionMenu';
export {Workqueue} from './workqueue';
export {Modal} from './modal';
export {UiFrameworkModal} from './uiFrameworkModal';

export const waitForPageLoad = {
    planning: async (page: Page) => {
        await page.getByTestId('planning-list-panel').waitFor({state: 'visible'});
    },
    contacts: async (page: Page) => {
        await page.locator('button.sd-create-btn').waitFor({state: 'visible'});
    },
};
