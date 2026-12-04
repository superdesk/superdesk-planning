import type {Page, Locator} from '@playwright/test';

export class SubNavBar {
    protected page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Returns the dom node for the sub nav bar
     */
    get element(): Locator {
        return this.page.locator('.subnav').first();
    }

    get plusBtn(): Locator {
        return this.element.locator('button.sd-create-btn');
    }

    get createMenu(): Locator {
        return this.element.locator('ul.dropdown__menu');
    }

    get menuBtn(): Locator {
        return this.page.locator('.subnav + .subnav').locator('button:has(use[href="#icon-ellipsis-vertical"])');
    }

    get menu(): Locator {
        return this.page.locator('.subnav + .subnav').locator('ul.dropdown__menu');
    }

    // The container holds both the toggle and, once open, the menu items
    get actionsMenu(): Locator {
        return this.page.getByTestId('planning--actions-menu');
    }

    get actionsMenuBtn(): Locator {
        return this.actionsMenu.getByRole('button', {name: 'Actions', exact: true});
    }

    async createEvent(): Promise<void> {
        await this.plusBtn.click();
        await this.createMenu
            .getByRole('button', {name: 'Event', exact: true})
            .click();
    }

    async createPlanning(): Promise<void> {
        await this.plusBtn.click();
        await this.createMenu
            .getByRole('button', {name: 'Planning Item', exact: true})
            .click();
    }
}
