import type {Locator} from '@playwright/test';

// Use for legacy event and planning date fields and list displays (two-digit year).
export const CLIENT_FORMAT = 'DD/MM/yy';
// Use for the UI framework date picker, including the recurrence end date (four-digit year).
export const DATE_PICKER_FORMAT = 'DD/MM/YYYY';

export async function clickAll(parent: Locator, selector: string, useTestId: boolean = false): Promise<void> {
    const getElement = useTestId ? parent.getByTestId(selector) : parent.locator(selector);

    while (await getElement.count() > 0) {
        await getElement.first().click();
    }
}
