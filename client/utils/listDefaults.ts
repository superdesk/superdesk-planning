import moment from 'moment-timezone';

import {appConfig} from 'appConfig';
import {ICommonSearchParams, IPlanningAppState, ISearchFilter, JUMP_INTERVAL, SORT_FIELD} from '../interfaces';
import {MAIN} from '../constants/main';

/**
 * Get the interval to use when the user has not chosen one. Saved filters with their own dates
 * keep the standard one, as a shorter interval could hide the items the filter is meant to show.
 */
export function getDefaultInterval(filterHasDates: boolean = false): JUMP_INTERVAL {
    return filterHasDates ?
        JUMP_INTERVAL.WEEK :
        appConfig.planning_default_interval ?? JUMP_INTERVAL.WEEK;
}

/**
 * Returns true if the saved filter defines its own dates, in which case the configured
 * defaults must not be used: a date in the request overrides the one from the filter.
 */
export function savedFilterHasDates(state: IPlanningAppState, filterId?: ISearchFilter['_id']): boolean {
    const params = (state?.eventsPlanning?.filters ?? []).find(({_id}) => _id === filterId)?.params;

    return Boolean(
        params?.date_filter ||
        params?.start_date ||
        params?.end_date ||
        params?.created_start_date ||
        params?.created_end_date
    );
}

/**
 * Get the date the list should start on when the user has not chosen one.
 * Returns `null` if the standard behaviour (start from today) applies.
 */
export function getConfiguredStartDate(
    params: ICommonSearchParams<any>,
    filterHasDates: boolean = false,
): moment.Moment | null {
    if (appConfig.planning_default_start_date !== MAIN.DATE_RANGE.TOMORROW || filterHasDates) {
        return null;
    }

    const dates = params?.advancedSearch?.dates;
    const hasDates = dates?.range || dates?.start || dates?.end;
    const createdStartDate = params?.created_start_date !== undefined ?
        params.created_start_date :
        params?.advancedSearch?.created_start_date;
    const createdEndDate = params?.created_end_date !== undefined ?
        params.created_end_date :
        params?.advancedSearch?.created_end_date;
    const hasCreatedDates = createdStartDate || createdEndDate;
    const sortedBySchedule = (params?.sortField ?? SORT_FIELD.SCHEDULE) === SORT_FIELD.SCHEDULE;

    if (hasDates || hasCreatedDates || !sortedBySchedule || params?.onlyFuture === false) {
        return null;
    }

    return moment().add(1, 'day')
        .startOf('day');
}

/**
 * Add the configured default start date to the params sent to the server.
 * This is done per request, and not in the store, so that the date does not end up in the URL
 * or show as a user selected filter, and stays correct when the browser is open past midnight.
 */
export function applyConfiguredStartDate<T extends ICommonSearchParams<any>>(
    params: T,
    filterHasDates: boolean = false,
): T {
    const start = getConfiguredStartDate(params, filterHasDates);

    return start == null ? params : {
        ...params,
        advancedSearch: {
            ...(params.advancedSearch ?? {}),
            dates: {
                ...(params.advancedSearch?.dates ?? {}),
                start: start,
            },
        },
    };
}
