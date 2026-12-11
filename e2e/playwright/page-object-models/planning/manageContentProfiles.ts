import {expect, Locator} from '@playwright/test';
import {Modal, SubNavBar, ActionMenu, NewCheckboxInput, TreeSelect} from '../../utils/common';

export class ManageContentProfiles extends Modal {
    // The profile modal is a ui-framework 7 dialog, not the legacy `.modal__dialog` markup
    get element(): Locator {
        return this.page.getByTestId('content-profile-modal');
    }

    async show(contentType: 'event' | 'planning'): Promise<void> {
        const subnav = new SubNavBar(this.page);

        await subnav.actionsMenuBtn.click();
        await subnav.actionsMenu
            .getByRole('button', {name: `Manage ${contentType} profile`})
            .click();

        await this.waitTillOpen();
    }

    async selectTab(index: number): Promise<void> {
        await this.element
            .getByRole('tab')
            .nth(index)
            .click();
    }

    async expectSelectedTab(name: string): Promise<void> {
        await expect(this.element.getByRole('tab', {selected: true})).toContainText(name);
    }

    async openAddFieldMenu(index: number): Promise<void> {
        await this.element
            .locator('.btn--icon-only-circle')
            .nth(index)
            .click();
        await this.page.getByTestId('tree-menu-popover')
            .getByRole('tree')
            .waitFor({state: 'visible'});
    }

    actionMenu(): ActionMenu {
        return new ActionMenu(this.page, () => this.element);
    }

    async addField(name: string): Promise<void> {
        await this.page.getByTestId('tree-menu-popover')
            .getByRole('treeitem', {name: name, exact: true})
            .click();
    }

    getFieldListItem(fieldName: string): Locator {
        return this.element.getByTestId(`content-list--field-${fieldName}`);
    }

    async removeField(fieldName: string): Promise<void> {
        await this.getFieldListItem(fieldName).hover();
        await this.getFieldListItem(fieldName).getByRole('button', {name: 'Remove field', exact: true})
            .click();
        await this.page.getByRole('dialog', {name: 'Delete Item?', exact: true})
            .getByRole('button', {name: 'Delete', exact: true})
            .click();
        await expect(this.getFieldListItem(fieldName)).toHaveCount(0);
    }

    getEditor(): Locator {
        return this.element.getByTestId('content-field--editor');
    }

    getEditorCheckbox(fieldName: string): NewCheckboxInput {
        return new NewCheckboxInput(
            this.page,
            () => this.element,
            `[data-test-id="content-field--editor"] [data-test-id="field-${fieldName}"]`
        );
    }

    getEditorTreeSelect(fieldName: string, allowMultiple: boolean = false): TreeSelect {
        return new TreeSelect(
            this.page,
            () => this.element,
            `[data-test-id="content-field--editor"] [data-test-id="field-${fieldName}"]`,
            allowMultiple
        );
    }

    async saveField(): Promise<void> {
        await this.getEditor()
            .getByTestId('content-field--editor-apply')
            .click();
    }

    async saveAll(): Promise<void> {
        await this.element.getByTestId('content-profile-modal--save').click();
        await this.waitTillClosed();
    }

    getHeaderButton(label: string): Locator {
        return this.element.locator('.side-panel__header')
            .getByText(label);
    }
}
