import type {Page, Locator} from '@playwright/test';
import {expect} from '@playwright/test';
import {Editor} from '../../../utils/common/editor';
import {
    Input,
    ToggleInput,
    SelectInput,
    TreeSelect,
    SelectMetaTerms,
    LinkInput,
    ContactsInput,
    LocationInput,
} from '../../../utils/common/inputs';
import {Popup} from '../../../utils/common';
import {CoverageEditor} from '../planning/coverageEditor';

export class EventEditor extends Editor {
    constructor(page: Page, languages: Array<string> = [], multilingualFields: Array<string> = []) {
        super(page, '.icon-event', 'event');

        const getParent = () => this.element;

        this.fields = {
            name: new Input(page, getParent, '[data-test-id="field-name"] input'),
            slugline: new Input(page, getParent, '[data-test-id="field-slugline"] input'),
            definition_short: new Input(page, getParent, '[data-test-id="field-definition_short"] textarea'),
            definition_long: new Input(page, getParent, '[data-test-id="field-definition_long"] textarea'),
            internal_note: new Input(page, getParent, '[data-test-id="field-internal_note"] textarea'),
            ednote: new Input(page, getParent, '[data-test-id="field-ednote"] textarea'),
            dates: {
                start: {
                    date: new Input(
                        page,
                        getParent,
                        '[data-test-id="field-dates_start"] input[name="dates.start.date"]',
                    ),
                    time: new Input(
                        page,
                        getParent,
                        '[data-test-id="field-dates_start"] input[name="_startTime"]',
                    ),
                },
                end: {
                    date: new Input(
                        page,
                        getParent,
                        '[data-test-id="field-dates_end"] input[name="dates.end.date"]',
                    ),
                    time: new Input(
                        page,
                        getParent,
                        '[data-test-id="field-dates_end"] input[name="_endTime"]',
                    ),
                },
                recurring: {
                    enable: new ToggleInput(
                        page,
                        getParent,
                        '[data-test-id="field-recurring_rules_toggle"]',
                    ),
                    until: new Input(
                        page,
                        getParent,
                        '[data-test-id="field-recurring_rules_rules"] [data-test-id="dates.recurring_rule.until"]',
                    ),
                },
            },
            occur_status: new SelectInput(page, getParent, '[data-test-id="field-occur_status"] select'),
            calendars: new TreeSelect(page, getParent, '[data-test-id=field-calendars]', true),
            anpa_category: new TreeSelect(page, getParent, '[data-test-id="field-anpa_category"]'),
            subject: new SelectMetaTerms(page, getParent, '[data-test-id="field-subject"]'),
            links: new LinkInput(page, getParent, '[data-test-id="field-links"]'),
            event_contact_info: new ContactsInput(page, getParent, '[data-test-id="field-event_contact_info"]'),
            location: new LocationInput(page, getParent, '[data-test-id=field-location]'),
        };

        if (languages.length > 0) {
            const firstLanguage = languages[0];

            this.fields.language = new TreeSelect(
                page,
                getParent,
                '[data-test-id=field-language]',
                true
            );
            for (const field of multilingualFields) {
                const originalField = this.fields[field];

                for (const languageQcode of languages) {
                    this.fields[`${field}.${languageQcode}`] = new Input(
                        page,
                        getParent,
                        originalField.selector.replace(field, `${field}.${languageQcode}`)
                    );
                }
                this.fields[field] = this.fields[`${field}.${firstLanguage}`];
            }
        } else {
            this.fields.language = new TreeSelect(page, getParent, '[data-test-id=field-language]', false);
        }
    }

    // An embedded planning card carries its own Save button, and the inline coverage form
    // its own Cancel, so the panel-wide lookups in Editor are ambiguous for an event.
    // The event's own controls always live in the editor header.
    get saveButton(): Locator {
        return this.header.getByRole('button', {name: 'Save', exact: true});
    }

    get closeButton(): Locator {
        return this.header.getByRole('button', {name: /^(Cancel|Close)$/});
    }

    get header(): Locator {
        return this.element.getByTestId('editor-header');
    }

    get coveragesContainer(): Locator {
        return this.element.getByTestId('field-coverages');
    }

    get relatedPlanningsGroup(): Locator {
        return this.getFormGroup('related_plannings');
    }

    get relatedPlanningItems(): Locator {
        return this.relatedPlanningsGroup.getByTestId('related-planning-item');
    }

    // A CollapseBox only renders its card while collapsed; clicking one swaps it
    // for the expanded coverage content, so these match collapsed cards only
    get relatedPlanningCoverageCards(): Locator {
        return this.relatedPlanningsGroup.getByTestId('coverage-item');
    }

    /**
     * Adds a new coverage to this event
     * @param {string} coverageType - Name of the coverage type to add
     */
    async addCoverage(coverageType: string): Promise<void> {
        const popup = new Popup(this.page);

        await this.coveragesContainer.getByTestId('create-button').click();
        await popup.waitTillOpen();
        await popup.element
            .getByText(coverageType)
            .click();
        await popup.waitTillClosed();
    }

    getCoverageEditor(index: number): CoverageEditor {
        return new CoverageEditor(this, index);
    }

    async toggleShowAllLanguages(): Promise<void> {
        await this.element.locator('#editor--language-controls')
            .getByRole('checkbox')
            .click();
    }

    getMainLanguageButton(languageQcode: string): Locator {
        return this.element.locator('#editor--language-controls')
            .getByTestId(`main-language--${languageQcode}`);
    }

    async createAndWait(): Promise<void> {
        // Creation reopens the saved event; wait for its new autosave before closing it.
        const autosaveCreated = this.page.waitForResponse((response) => (
            response.url().includes(this.autosaveUrl) && response.request().method() === 'POST'
        ));

        await this.createButton.click();
        expect((await autosaveCreated).ok()).toBe(true);
        await this.waitLoadingComplete();
    }

    async closeAfterSaving(): Promise<void> {
        // While saving, the dirty form still exposes Cancel rather than Close.
        await this.element.getByRole('button', {name: 'Close', exact: true}).click();
        await this.waitTillClosed();
    }
}
