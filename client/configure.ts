import {ISuperdeskGlobalConfig} from 'superdesk-api';
import {appConfig} from 'appConfig';

/**
 * Sets the initial due date for new coverages. The callback receives the parent
 * planning item or event; for event coverages, both arguments are the same event.
 * Long-event duration rules still apply after the strategy.
 */
export const setCoverageDueDateStrategy = (callback: ISuperdeskGlobalConfig['coverage']['getDueDateStrategy']) => {
    appConfig.coverage.getDueDateStrategy = callback;
};
