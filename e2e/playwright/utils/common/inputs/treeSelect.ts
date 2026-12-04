import {Locator, Page, expect} from '@playwright/test';
import {Input} from './input';
import {clickAll} from '../utils';

export class TreeSelect extends Input {
    allowMultiple: boolean;

    constructor(page: Page, getParent: () => Locator, selector: string, allowMultiple: boolean = false) {
        super(page, getParent, selector);
        this.allowMultiple = allowMultiple;
    }

    get addButton(): Locator {
        return this.allowMultiple ?
            this.parent.locator(`${this.selector} > .sd-input .tags-input__add-button`) :
            this.parent.locator(`${this.selector} button`);
    }

    async type(value: string | Array<string>): Promise<void> {
        const values = Array.isArray(value) ? value : [value];

        if (this.allowMultiple) {
            for (const val of values) {
                await this.addButton.click();
                await this.page
                    .getByTestId('tree-select-popover')
                    .getByTestId('options')
                    .getByRole('treeitem', {name: val, exact: true})
                    .click();
            }
        } else {
            const val = values[0];

            await this.addButton.click();
            await this.page.keyboard.type(val);
            await this.page
                .getByTestId('tree-select-popover')
                .locator('ul li')
                .first()
                .click();
        }
    }

    async expect(values: Array<string>): Promise<void> {
        for (const value of values) {
            await expect(this.element).toContainText(value);
        }
    }

    async expectValidData(valid: boolean = true): Promise<void> {
        if (valid) {
            expect(this.parent.locator(`${this.selector} .sd-input--invalid`)).not.toBeAttached();
        } else {
            expect(this.parent.locator(`${this.selector} .sd-input--invalid`)).toBeVisible();
        }
    }

    async clear(): Promise<void> {
        await clickAll(this.parent, `${this.selector} [data-test-id="item"] [data-test-id="remove"]`);
    }
}

export class SingleTreeSelect extends TreeSelect {
    get container(): Locator {
        return this.element.locator('.sd-input');
    }

    async expectRequired(): Promise<void> {
        await expect(this.container).toHaveClass(/--required\b/);
    }

    async expectError(message: string): Promise<void> {
        await expect(this.container).toHaveClass(/--invalid\b/);
        await expect(this.element.locator('.sd-input__message')).toHaveText(message);
    }

    async expectNoError(): Promise<void> {
        await expect(this.container).not.toHaveClass(/--invalid\b/);
        await expect(this.element.locator('.sd-input__message')).toHaveCount(0);
    }

    // The framework hides the clear button on required fields, but clicking the selected value still clears it
    async clear(): Promise<void> {
        await this.element.locator('.tags-input__single-item').dispatchEvent('click');
        await expect(this.element.getByTestId('item')).toHaveCount(0);
    }
}
