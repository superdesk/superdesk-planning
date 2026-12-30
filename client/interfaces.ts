import {
    IBaseRestApiResponse,
    ISubject,
    IUser,
    IRestApiResponse,
    IDesk,
    IContentProfile,
    IArticle,
    IVocabulary,
    IVocabularyItem,
    RICH_FORMATTING_OPTION,
    IElasticBoolQueryParams,
} from 'superdesk-api';
import {Dispatch, Store} from 'redux';
import * as moment from 'moment';
import * as React from 'react';
import {ILineConfig} from './globals';

export interface IPlanningNewsCoverageStatus {
    qcode: 'ncostat:int' | 'ncostat:notdec' | 'ncostat:notint' | 'ncostat:onreq';
    name: string;
    label: string;
}

export interface IG2ContentType {
    qcode: string;
    name: string;
    'content item type': string;
}

export interface ILanguage {
    qcode: string;
    name: string;
}

export interface IGenre {
    qcode: string;
    name: string;
}

export interface IKeyword {
    qcode: string;
    name: string;
}

export interface IUrgency {
    qcode: number;
    name: string;
}
export interface ICoverageAssigned {
    qcode: string;
    name: string;
}
export interface IAssignmentPriority {
    name: string;
    qcode: number;
}

export interface IEventOccurStatus {
    qcode: string;
    name: string;
    label: string;
}

export interface ICalendar {
    qcode: string;
    name: string;
    is_active?: boolean;
}

export interface IANPACategory {
    qcode: string;
    name: string;
    subject: string;
}

export interface ILocator {
    country?: string;
    group: string;
    name: string;
    qcode: string;
    state?: string;
    world_region: string;
}

export interface ICoverageProvider {
    qcode: string;
    name: string;
    contact_type?: string;
}

export interface IContactType extends IVocabularyItem {
    assignable?: boolean;
}

export interface IIngestProvider {
    id: string;
    name: string;
    display_name?: string;
}

export interface IFile extends IBaseRestApiResponse {
    filemeta: {
        content_type: string;
        filename: string;
        length: number;
        media_id: string;
    };
    media: {
        content_type: string;
        file: any;
        length: number;
        name: string;
        _id: string;
    };
}

export interface IItemUrlParams {
    id: IEventOrPlanningItem['_id'];
    type: IEventOrPlanningItem['type'];
}

export enum JUMP_INTERVAL {
    DAY = 'DAY',
    WEEK = 'WEEK',
    MONTH = 'MONTH'
}

/**
 * @spiked is only used in the front-end, to remove items from AdvancedCoverage modal
 */
export type IPlanningWorkflowStatus = 'draft'
    | 'active'
    | 'assigned'
    | 'in_progress'
    | 'completed'
    | 'submitted'
    | 'cancelled'
    | 'reverted'
    | 'active'
    | 'spiked';

export type IPlanningPubstatus = 'usable' | 'cancelled';
export type IWorkflowState =
    | 'draft'
    | 'active'
    | 'ingested'
    | 'scheduled'
    | 'killed'
    | 'cancelled'
    | 'rescheduled'
    | 'postponed'
    | 'spiked';

export type IPlanningAssignedTo = {
    assignment_id: IAssignmentItem['_id'];
    state: IPlanningWorkflowStatus;
    contact: IContactItem['_id'];
    user: IUser['_id'];
    desk: IDesk['_id'];
    priority: number;
    coverage_provider: {
        qcode: string;
        name: string;
        contact_type: string;
    };
    assignor_desk: IDesk['_id'];
    assignor_user: IUser['_id'];
    assigned_date_desk: string | Date;
    assigned_date_user: string | Date;
};

export type IEventUpdateMethod = 'single' | 'future' | 'all';

export enum ITEM_TYPE {
    EVENT = 'event',
    PLANNING = 'planning',
    ASSIGNMENT = 'assignment',
    TEXT = 'text',
    PICTURE = 'picture',
    VIDEO = 'video',
    AUDIO = 'audio',
    GRAPHIC = 'graphic',
    COMPOSITE = 'composite',
    UNKNOWN = 'unknown',
}

export enum SEARCH_SPIKE_STATE {
    SPIKED = 'spiked',
    NOT_SPIKED = 'draft',
    BOTH = 'both'
}

export enum FILTER_TYPE {
    EVENTS = 'events',
    PLANNING = 'planning',
    COMBINED = 'combined',
}

export enum PLANNING_VIEW {
    EVENTS = 'EVENTS',
    PLANNING = 'PLANNING',
    COMBINED = 'COMBINED',
}

export enum PREVIEW_PANEL {
    EVENT = 'event',
    PLANNING = 'planning',
    COVERAGE = 'coverage',
    ASSOCIATED_EVENT = 'associated_event',
    ASSIGNMENT = 'assignment',
    SCHEDULED_COVERAGE_UPDATE = 'scheduled_coverage_update',
}

export enum DATE_RANGE {
    TODAY = 'today',
    TOMORROW = 'tomorrow',
    THIS_WEEK = 'this_week',
    NEXT_WEEK = 'next_week',
    LAST_24 = 'last24',
    FOR_DATE = 'for_date',
}

export enum LOCK_STATE {
    LOCKED = 'locked',
    UNLOCKED = 'unlocked',
}

export type ISearchSpikeState = 'spiked' | 'draft' | 'both';

export type IDateRange = 'today'
    | 'tomorrow'
    | 'this_week'
    | 'next_week'
    | 'last24'
    | 'for_date'
    | 'current'
    | 'future';

export enum SORT_ORDER {
    ASCENDING = 'ascending',
    DESCENDING = 'descending',
}

export enum SORT_FIELD {
    SCHEDULE = 'schedule',
    CREATED = 'created',
    UPDATED = 'updated',
    PRIORITY = 'priority',
}

export enum GROUP_LIST_BY {
    DATE = 'date',
    NOT_GROUPED = 'not_grouped',
}

export type IMainViewType = 'list' | 'list-compact';

export type IPlanningProfile = {
    name: string;
    editor: {
        [id: string]: {
            enabled: boolean;
        }
    };
    schema: {
        [id: string]: {
            type: string;
            required: boolean;
            schema: any;
            mandatory_in_list: boolean;
            minlength: number;
            maxlength: number;
        }
    };
}

export type IPlace = {
    scheme: string;
    qcode: string;
    code: string;
    name: string;
    locality: string;
    state: string;
    country: string;
    world_region: string;
    locality_code: string;
    state_code: string;
    country_code: string;
    world_region_code: string;
    feature_class: string;
    location: string;
    rel: string;
};

export interface ISession {
    sessionId: string;
    identity: IUser;
}

export type IPrivileges = {[key: string]: number | boolean};

export interface ILocation extends IBaseRestApiResponse {
    guid: string;
    original_creator: IUser['_id'];
    firstcreated: string;
    version_creator: IUser['_id'];
    versioncreated: string;

    name?: string;
    translations?: {
        name: {[key: string]: string};
    };
    unique_name?: string;
    type?: string;
    is_active?: boolean;
    address: {
        title?: string;
        line?: Array<string>;
        locality?: string;
        suburb?: string;
        city?: string;
        area?: string;
        state?: string;
        country?: string;
        country_code?: string;
        postal_code?: string;
        external?: {
            nominatim: INominatimItem
        };
        type?: string;
        boundingbox?: Array<string>;
    };
    position?: {
        latitude?: number;
        longitude?: number;
        altitude?: number;
        gps_datum?: string;
    };
    details: Array<string>;
    formatted_address: Readonly<string>; // generated by the server on fetch
}

export interface ILock {
    action: IEventOrPlanningItem['lock_action'];
    item_id: IEventOrPlanningItem['_id'];
    item_type: IEventOrPlanningItem['type'] | IAssignmentItem['type'];
    session: IEventOrPlanningItem['lock_session'];
    time: IEventOrPlanningItem['lock_time'];
    user: IEventOrPlanningItem['lock_user'];
}

export interface ILockedItems {
    assignment: {[key: string]: ILock};
    event: {[key: string]: ILock};
    planning: {[key: string]: ILock};
    recurring: {[key: string]: ILock};
}


// The Event, Planning and Coverage interfaces were directly derived from the schema on the Server
export interface IAgenda {
    _id: string;
    name: string;
    original_creator: string;
    version_creator: string;
    is_enabled: boolean;
}

export type IAgendaEntity = IAgenda & IBaseRestApiResponse;

// An Event's Location could also come from an Ingest, not just the Locations DB
export interface IEventLocation {
    qcode?: string; // qcode may not be provided when the Event is ingested
    name: string;
    address?: Omit<ILocation['address'], 'external'>;
    formatted_address?: Readonly<string>; // generated by the server on fetch
    geo?: string;
    location?: {
        lat: number;
        lon: number;
    };
    translations?: ILocation['translations'];
    details?: string;
}

export interface IItemAction {
    actionName?: string;
    label: string;
    key?: string;
    icon?: string;
    inactive?: boolean;
    text?: string;
    callback: Array<IItemAction> | (() => void);
}

export interface IItemSubActions {
    create: {
        current: Array<IItemAction>;
        past: Array<IItemAction>;
    };
    createAndOpen: {
        current: Array<IItemAction>;
        past: Array<IItemAction>;
    };
}

export type IDateTime = moment.MomentInput;

export interface IEmbeddedCoverageItem {
    coverage_id?: IPlanningCoverageItem['coverage_id'];
    g2_content_type: ICoveragePlanningDetails['g2_content_type'];
    desk?: IPlanningAssignedTo['desk'];
    user?: IPlanningAssignedTo['user'];
    language: ICoveragePlanningDetails['language'];
    news_coverage_status: IPlanningNewsCoverageStatus['qcode'];
    scheduled: ICoveragePlanningDetails['scheduled'];
    genre: ICoveragePlanningDetails['genre']['qcode'];
    slugline: ICoveragePlanningDetails['slugline'];
    headline: ICoveragePlanningDetails['headline'];
    ednote: ICoveragePlanningDetails['ednote'];
    internal_note: ICoveragePlanningDetails['internal_note'];
}

export interface IEmbeddedPlanningItem {
    planning_id?: IPlanningItem['_id'];
    update_method?: IEventUpdateMethod;
    coverages: Array<IEmbeddedCoverageItem>;
}

export interface IRelatedItem {
    guid: string;
    search_provider: string;
    type?: string;
    state?: string;
    version?: string;
    headline?: string;
    slugline?: string;
    versioncreated?: string;
    source?: string;
    pubstatus?: string;
    language?: string;
    word_count?: number;
}

export interface IEventItem extends IBaseRestApiResponse {
    guid?: string;
    unique_id?: string;
    unique_name?: string;
    version?: number;
    ingest_id?: string;
    recurrence_id?: string;
    previous_recurrence_id?: string;
    original_creator?: string;
    version_creator?: string;
    firstcreated?: string;
    versioncreated?: string;
    ingest_provider?: string;
    source?: string;
    original_source?: string;
    ingest_provider_sequence?: string;
    event_created?: string | Date;
    event_lastmodified?: string | Date;
    name?: string;
    priority?: number;
    definition_short?: string;
    definition_long?: string;
    internal_note?: string;
    registration_details?: string;
    invitation_details?: string;
    anpa_category?: Array<IANPACategory>;
    files?: Array<string>;
    coverages?: Array<IPlanningCoverageItem>;
    flags?: {
        overide_auto_assign_to_workflow?: boolean;
    };
    relationships?: {
        broader?: string;
        narrower?: string;
        related?: string;
    };
    links?: Array<string>;
    dates?: {
        all_day?: boolean;
        no_end_time?: boolean;
        start?: IDateTime;
        end?: IDateTime;
        tz?: string;
        duration?: string;
        confirmation?: string;
        recurring_date?: Array<Date>;
        recurring_rule?: {
            frequency?: string;
            interval?: number;
            endRepeatMode?: 'count' | 'until';
            until?: Date | string;
            count?: number;
            bymonth?: string;
            byday?: string;
            byhour?: string;
            byminute?: string;
        };
        occur_status?: {
            qcode?: string;
            name?: string;
        };
        ex_date?: Array<Date>;
        ex_rule?: {
            frequency?: string;
            interval?: string;
            until?: Date | string;
            bymonth?: string;
            byday?: string;
            byhour?: string;
            byminute?: string;
        }
    };
    _startTime?: IDateTime;
    _endTime?: IDateTime;
    _planning_schedule?: Array<{
        scheduled?: string | Date;
    }>;
    occur_status?: IEventOccurStatus;
    news_coverage_status?: {
        qcode?: string;
        name?: string;
    };
    registration?: string;
    access_status?: Array<{
        qcode?: string;
        name?: string;
    }>;
    subject?: Array<ISubject>;
    slugline?: string;
    location?: Array<IEventLocation>;
    participant?: Array<{
        qcode?: string;
        name?: string;
    }>;
    participant_requirement?: Array<{
        qcode?: string;
        name?: string;
    }>;
    organizer?: Array<{
        qcode?: string;
        name?: string;
    }>;
    event_contact_info?: Array<string>;
    language?: IVocabularyItem['qcode'];
    languages?: Array<IVocabularyItem['qcode']>;
    state?: IWorkflowState;
    expiry?: string | Date;
    expired?: boolean;
    pubstatus?: IPlanningPubstatus;
    lock_user?: string;
    lock_time?: IDateTime;
    lock_session?: string;
    lock_action?: string;
    update_method?: IEventUpdateMethod;
    type: 'event';
    calendars?: Array<ICalendar>;
    revert_state?: IWorkflowState;
    duplicate_from?: string;
    duplicate_to?: Array<string>;
    reschedule_from?: string;
    reschedule_to?: string;
    _reschedule_from_schedule?: string | Date;
    place?: Array<IPlace>;
    ednote?: string;
    state_reason?: string;
    actioned_date?: string | Date;
    completed?: boolean;
    _time_to_be_confirmed?: boolean;
    _planning_item?: string;
    planning_ids?: Array<string>;
    _plannings?: Array<IPlanningItem>;
    template?: string;
    _sortDate?: IDateTime;
    related_items?: Array<IRelatedItem>;

    translations?: Array<{
        field: string;
        language: string;
        value: string;
    }>;

    // Used only to add/modify Plannings/Coverages from the Event form
    // These are only stored with the Autosave and not the actual Event
    associated_plannings: Array<Partial<IPlanningItem>>;
    embedded_planning: Array<IEmbeddedPlanningItem>;

    // Attributes added by API (removed via modifyForClient)
    // The `_status` field is available when the item comes from a POST/PATCH request
    _status: any;
    _post?: boolean;
    _events: Array<IEventItem>;
    _relatedPlannings: Array<IPlanningItem>;
    failed_planning_ids?: Array<{
        id: string,
        error: Array<string>
    }>
}

export interface IEventTemplate extends IBaseRestApiResponse {
    is_public: boolean;
    template_name: string;
    template_type: string;
    user: IUser['_id'];
    data: Partial<IEventItem>;
}

export interface ICoveragePlanningDetails {
    ednote: string;
    g2_content_type: ICoverageType;
    coverage_provider: string;
    contact_info: string;
    item_class: string;
    item_count: string;
    scheduled: IDateTime;
    _scheduledTime: IDateTime;
    files: Array<string>;
    xmp_file: string;
    service: Array<{
        qcode: string;
        name: string;
    }>;
    news_content_characteristics: Array<{
        qcode: string;
        name: string;
    }>;
    planning_ext_property: Array<{
        qcode: string;
        value: string;
        name: string;
    }>;
    by: Array<string>;
    credit_line: Array<string>;
    dateline: Array<string>;
    description_text: string;
    genre: {
        qcode: string;
        name: string;
    };
    headline: string;
    keyword: Array<string>;
    language: string;
    slugline: string;
    internal_note: string;
    workflow_status_reason: string;
    priority?: number;
    multiple_content?: boolean;
    subject?: Array<{name: string; qcode: string; scheme: string}>;
    anpa_category?: Array<{name: string; qcode: string}>;
    fields: Array<{field: string; value: string}>;
    location?: Array<IEventLocation>;
}

export interface ICoverageScheduledUpdate {
    scheduled_update_id: string;
    coverage_id: string;
    workflow_status: IPlanningWorkflowStatus;
    assigned_to?: IPlanningAssignedTo;
    previous_status: IPlanningWorkflowStatus;
    news_coverage_status: IPlanningNewsCoverageStatus;
    planning: {
        internal_note: string;
        contact_info: string;
        scheduled: string | Date;
        genre: Array<{
            qcode: string;
            name: string;
        }>;
        workflow_status_reason: string;
        multiple_content?: false;
    };
}

export interface IPlanningCoverageItem {
    coverage_id: string;
    original_coverage_id: string;
    scheduled_update_id: never;
    guid: string;
    original_creator: string;
    version_creator: string;
    firstcreated: string;
    versioncreated: string;
    add_coverage_to_workflow: boolean;
    profile?: string; // coverage profile id
    subject?: Array<IVocabularyItem>;
    planning: ICoveragePlanningDetails;

    news_coverage_status: IPlanningNewsCoverageStatus;
    workflow_status: IPlanningWorkflowStatus;
    previous_status: IPlanningWorkflowStatus;
    assigned_to?: IPlanningAssignedTo;
    flags: {
        no_content_linking: boolean;
    };

    scheduled_updates: Array<ICoverageScheduledUpdate>;
    _time_to_be_confirmed: boolean;
}

// An Event that is linked with 'primary' has side effects with the Planning and vice-versa
// such as locks, cancelling, postponing etc.
// Event's linked with a 'secondary' link have no side effects, ever, the link is purely informational.
export type IPlanningRelatedEventLinkType = 'primary' | 'secondary';

export interface IPlanningRelatedEventLink {
    _id: string;
    link_type?: IPlanningRelatedEventLinkType;
    recurrence_id?: string;
}

export interface IPlanningItem extends IBaseRestApiResponse {
    guid: string;
    original_creator: string;
    version_creator: string;
    firstcreated: string;
    versioncreated: string;
    agendas: Array<string>;
    related_events?: Array<IPlanningRelatedEventLink>;
    recurrence_id: string;
    planning_recurrence_id: string;
    item_class: string;
    ednote: string;
    description_text: string;
    internal_note: string;
    anpa_category: Array<IANPACategory>;
    subject: Array<ISubject>;
    genre: Array<{
        qcode: string;
        name: string;
    }>;
    company_codes: Array<{
        qcode: string;
        name: string;
        security_exchange: string;
    }>;
    language?: IVocabularyItem['qcode'];
    languages?: Array<IVocabularyItem['qcode']>;
    abstract: string;
    headline: string;
    slugline: string;
    keywords: Array<string>;
    word_count: number;
    priority: number;
    urgency: number;
    profile: string;
    state: IWorkflowState;
    expiry: string | Date;
    expired: boolean;
    featured: boolean;
    lock_user: string;
    lock_time: IDateTime;
    lock_session: string;
    lock_action: string;
    coverages: Array<IPlanningCoverageItem>;
    _planning_schedule: Array<{
        coverage_id: string;
        scheduled: string | Date;
    }>;
    _updated_schedule: Array<{
        scheduled_update_id: string;
        scheduled: string | Date;
    }>;
    planning_date: IDateTime;
    all_day?: boolean;
    flags?: {
        marked_for_not_publication?: boolean;
        overide_auto_assign_to_workflow?: boolean;
    };
    pubstatus: IPlanningPubstatus;
    revert_state: IWorkflowState;
    type: 'planning';
    unique_id: string;
    place: Array<IPlace>;
    name: string;
    files: Array<string>;
    state_reason: string;
    reason: string;
    _time_to_be_confirmed: boolean;
    _cancelAllCoverage: boolean;
    location: Array<IEventLocation>;

    // Used when showing Associated Planning item for Events
    _agendas: Array<IAgenda>;

    // added by client - should be dropped before sending to server
    event?: IEventItem;

    // Used for storing and autosaving changes of newly created events with temporary id.
    // Only sent to the autosave resource, and not to the planning resource since it doesn't
    // accept related events with temporary id.
    _unsaved_related_events?: Array<IPlanningRelatedEventLink>;
    /**
     * This is for storing UI related data that is not a part of the planning item entity itself,
     * but is required to be persisted to complete a multi-step workflow.
     * It will be persisted in /planning_autosave, but not in /planning endpoint
     */
    _temporary?: {
        // is used when linking planning items to an event
        link_type?: IPlanningRelatedEventLinkType;
    }

    // Attributes added by API (removed via modifyForClient)
    // The `_status` field is available when the item comes from a POST/PATCH request
    _status: any;
    translations?: Array<{
        field: string;
        language: string;
        value: string;
    }>;
    update_method?: IEventUpdateMethod;
}

export interface IFeaturedPlanningItem extends IBaseRestApiResponse {
    date: string;
    items: Array<IPlanningItem['_id']>;
    tz: string;
    posted: boolean;
    last_posted_time: string;
    last_posted_by: IUser['_id'];
    original_creator: IUser['_id'];
    version_creator: IUser['_id'];
    firstcreated: string;
    versioncreated: string;
    type: 'planning_featured';
}

export interface IFeaturedPlanningSaveItem {
    date?: moment.Moment;
    items: Array<IPlanningItem['_id']>;
    tz: string;
    posted?: boolean;
}

export interface IFeaturedPlanningLock extends IBaseRestApiResponse {
    lock_user: string;
    lock_time: IDateTime;
    lock_session: string;
}

export interface IContactItem extends IBaseRestApiResponse {
    is_active: boolean;
    public: boolean;
    organisation?: string;
    first_name?: string;
    last_name?: string;
    honorific?: string;
    job_title?: string;
    mobile?: Array<{
        number: string;
        usage?: string;
        public?: boolean;
    }>;
    contact_phone?: Array<{
        number: string;
        usage?: string;
        public?: boolean;
    }>;
    fax?: string;
    contact_email?: Array<string>;
    twitter?: string;
    facebook?: string;
    instagram?: string;
    website?: string;
    contact_address?: Array<string>;
    locality?: string;
    city?: string;
    contact_state?: string;
    postcode?: string;
    country?: {
        name?: string;
        qcode?: string;
        translations: {[key: string]: string};
    };
    notes?: string;
    contact_type?: string;
}

export enum ASSIGNMENT_STATE {
    DRAFT = 'draft',
    ASSIGNED = 'assigned',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    SUBMITTED = 'submitted',
    CANCELLED = 'cancelled',
}

export interface IAssignmentItem extends IBaseRestApiResponse {
    name: string;
    description_text: string;
    priority: number;
    accepted: boolean;
    planning: ICoveragePlanningDetails;

    coverage_item: IPlanningCoverageItem['coverage_id'];
    planning_item: IPlanningItem['_id'];
    scheduled_update_id: string;

    assigned_to: Omit<IPlanningAssignedTo, 'assignment_id' | 'priority'> & {
        revert_state: IPlanningWorkflowStatus;
    };

    original_creator: string;
    version_creator: string;
    firstcreated: string;
    versioncreated: string;
    type: 'assignment';
    lock_user: string;
    lock_time: IDateTime;
    lock_session: string;
    lock_action: string;
    _to_delete: boolean;
    item_ids?: Array<string>; // Populated by API upon response (not stored in DB)
    linked_items?: Array<{
        _id: IArticle['_id'];
        _type: IArticle['_type'];
        event_id: IArticle['event_id'];
    }>;
}

export interface IBaseListItemProps<T> {
    item: T;
    planningProps?: IPlanningListItemProps;
    lockedItems: ILockedItems;
    session: ISession;
    privileges: {[key: string]: number};
    activeFilter: PLANNING_VIEW;
    multiSelectDisabled?: boolean;
    multiSelected: boolean;
    active: boolean;
    groupListBy: GROUP_LIST_BY;
    sortField: SORT_FIELD;
    minTimeWidth: string;

    onItemClick(item: T): void;
    onMultiSelectClick(item: T): void;
    refNode(node: HTMLElement): void;
}

export interface IEventListItemProps extends IBaseListItemProps<IEventItem> {
    calendars: Array<ICalendar>;
    filterLanguage?: string;
    relatedPlanningsCount: number;
    relatedEventsUI?: {
        visible: boolean;
        setVisibility(value: boolean): void;
    };
    customTemplate?: {
        firstLine: Array<ILineConfig>;
        secondLine?: Array<ILineConfig>;
    };
}

export interface IPlanningListItemProps extends IBaseListItemProps<IPlanningItem> {
    date: string; // The date for this group, in the format YYYY-MM-DD
    agendas: Array<IAgenda>;
    users: Array<IUser>;
    desks: Array<IDesk>;
    filterLanguage?: string;
    isAgendaEnabled?: boolean;
    // showUnlock?: boolean; // Is this used anymore?
    hideItemActions: boolean;
    showAddCoverage: boolean;
    contentTypes: Array<IG2ContentType>;
    contacts: {[key: string]: IContactItem};
    onAddCoverageClick(): void;
    relatedEventsUI?: {
        visible: boolean;
        setVisibility(value: boolean): void;
    };
    customTemplate?: {
        firstLine: Array<ILineConfig>;
        secondLine?: Array<ILineConfig>;
    };
}

export interface IDateSearchParams {
    range?: IDateRange;
    start?: moment.Moment;
    end?: moment.Moment;
}

export type IEventOrPlanningItem = IEventItem | IPlanningItem;
export type IAssignmentOrPlanningItem = IEventOrPlanningItem | IAssignmentItem;

export interface ICommonAdvancedSearchParams {
    anpa_category?: Array<IANPACategory>;
    dates?: IDateSearchParams;
    created_start_date?: IDateTime;
    created_end_date?: IDateTime;
    name?: string;
    place?: Array<IPlace>;
    posted?: boolean;
    slugline?: string;
    state?: Array<{
        qcode?: IWorkflowState;
        name?: string;
    }>;
    subject?: Array<ISubject>;
    language?: string;
    source?: Array<{
        id?: string;
        name?: string;
    }>;
    priority?: Array<number>;
    internal_note?: string;
    ednote?: string;
}

export interface ICommonSearchParams<T extends IEventOrPlanningItem> {
    itemIds?: Array<T['_id']>;
    fulltext?: string;
    includeKilled?: boolean;
    maxResults?: number;
    page?: number;
    onlyFuture?: boolean;
    startOfWeek?: number;
    spikeState?: ISearchSpikeState;
    filter_id?: ISearchFilter['_id'];
    lock_state?: LOCK_STATE;
    directly_locked?: boolean;
    timezoneOffset?: string;
    advancedSearch?: ICommonAdvancedSearchParams;
    sortOrder?: SORT_ORDER;
    sortField?: SORT_FIELD;
    source?: string;
    coverage_user_id?: string;
    coverage_assignment_status?: ICoverageAssigned['qcode'];
    created_start_date?: IDateTime;
    created_end_date?: IDateTime;
    include_associated_planning: boolean;
}

export interface IEventSearchParams extends ICommonSearchParams<IEventItem> {
    ids?: Array<IEventItem['_id']>;
    calendars?: Array<ICalendar>;
    noCalendarAssigned?: boolean;
    recurrenceId?: string;
    advancedSearch?: ICommonAdvancedSearchParams & {
        location?: IEventLocation;
        reference?: string;
        invitation_details?: string;
        accreditation_details?: string;
        registration_details?: string;
        accreditation_info?: string;
        definition_short?: string;
        definition_long?: string;
        registration?: string;
        g2_content_type?: IG2ContentType;
        noCoverage?: boolean;
        withCoverage?: boolean;
    };
}

export interface IPlanningSearchParams extends ICommonSearchParams<IPlanningItem> {
    adHocPlanning?: boolean;
    agendas?: Array<IAgenda['_id']>;
    excludeRescheduledAndCancelled?: boolean;
    featured?: boolean;
    includeScheduledUpdates?: boolean;
    noAgendaAssigned?: boolean;
    coverage_assignment_status?: ICoverageAssigned['qcode'];
    advancedSearch?: ICommonAdvancedSearchParams & {
        featured?: boolean;
        g2_content_type?: IG2ContentType;
        noCoverage?: boolean;
        withCoverage?: boolean;
        urgency?: IUrgency;
        description_text?: string;
        headline?: string;
    };
}

export interface ICombinedSearchParams extends ICommonSearchParams<IEventOrPlanningItem> {
    advancedSearch?: ICommonAdvancedSearchParams & {
        reference?: string;
        g2_content_type?: IG2ContentType;
        noCoverage?: boolean;
        withCoverage?: boolean;
    };
}

export type ICombinedEventOrPlanningSearchParams = IEventSearchParams | IPlanningSearchParams | ICombinedSearchParams;

export interface IProfileEditorField {
    enabled: boolean;
    index?: number;
    group?: string;
    formatOptions?: Array<string>;
}

interface IProfileEditorDatesField extends IProfileEditorField {
    default_duration_on_change: number;
    all_day: {
        enabled: boolean;
    };
}

export interface IProfileEditorCoveragesField extends IProfileEditorField {
    inline_form?: boolean;
}

interface IBaseProfileSchemaType<T> {
    type: T;
    required: boolean;
    show_in_embedded_editor?: boolean;
    validate_on_post?: boolean;
    minlength?: number;
    maxlength?: number;
    default_value?: string | number;
}

export interface IProfileSchemaTypeList extends IBaseProfileSchemaType<'list'> {
    read_only?: boolean;
    schema?: {[key: string]: any};
    mandatory_in_list?: {[key: string]: any};
    vocabularies?: Array<IVocabulary['_id']>;
    planning_auto_publish?: boolean;
    cancel_plan_with_event?: boolean;
}

export interface IProfileSchemaTypeInteger extends IBaseProfileSchemaType<'integer'> { }
export interface IProfileSchemaTypeDict extends IBaseProfileSchemaType<'dict'> { }
export interface IProfileSchemaTypeDateTime extends IBaseProfileSchemaType<'datetime'> { }
export interface IProfileSchemaTypeBoolean extends IBaseProfileSchemaType<'boolean'> { }
export interface IProfileSchemaTypeCV extends IBaseProfileSchemaType<'custom_vocabulary'> { }
export interface IProfileSchemaTypeCustomText extends IBaseProfileSchemaType<'custom_text'> { }

export interface IProfileSchemaTypeString extends IBaseProfileSchemaType<'string'> {
    field_type: 'single_line' | 'multi_line' | 'editor_3';
    format_options?: Array<RICH_FORMATTING_OPTION>;
    expandable?: boolean;
    languages: Array<IVocabularyItem['qcode']>;
    multilingual?: boolean;
    default_language?: IVocabularyItem['qcode'];
}

export interface IProfileMultilingualDetails {
    isEnabled: boolean;
    defaultLanguage: IVocabularyItem['qcode'];
    languages: Array<ILanguage['qcode']>;
    fields: Array<string>;
}

export interface IAdvancedSearchFormProfileField {
    enabled: boolean;
    index: number;
    group?: string;
}

export interface IEditorProfileGroup {
    _id: string;
    name: string;
    index: number;
    icon: string;
    useToggleBox?: boolean;
    showBookmark?: boolean;
    translations: {
        name: {[key: string]: string};
    };
}

export interface IProfileFieldEntry {
    name: string;
    field: IProfileEditorField;

    // Not every profile field carries a schema entry
    schema?: IProfileSchemaType;
}

export type IProfileType = 'event'
    | 'planning'
    | 'coverage'
    | 'advanced_search'
    | 'event_postpone'
    | 'event_reschedule'
    | 'event_cancel'
    | 'planning_planning_cancel'
    | 'planning_cancel_all_coverage'
    | 'coverage_cancel_coverage';

export interface IEditorProfile {
    // The name identifies the form in the UI to which the type relates
    _id?: Readonly<string>;
    name: Readonly<string>;
    type: IProfileType;

    // editor controls which fields are visible in the UI
    editor: {[key: string]: IProfileEditorField};

    // schema controls the validation of fields at the front end
    schema: {[key: string]: IProfileSchemaType};

    // postSchema controls the validation of fields when posting.
    postSchema?: {[key: string]: IProfileSchemaType};

    // list of groups (and their translations) for grouping of fields in the Editor
    groups: {[key: string]: IEditorProfileGroup};
    // groups: Array<IEditorProfileGroup>;

    // Audit Information
    created_by: Readonly<IUser['_id']>;
    updated_by: Readonly<IUser['_id']>;
    firstcreated: Readonly<Date>;
    versioncreated: Readonly<Date>;
    init_version: Readonly<number>;
    content_type?: string;
}

export type IPlanningContentProfile = IBaseRestApiResponse & IEditorProfile;

export type ICoverageType = 'text' | 'picture' | 'video' | 'infographics' | 'audio' | 'liveVideo' | 'liveBlog';

export interface IEventFormProfile {
    editor: {
        anpa_category: IProfileEditorField;
        calendars: IProfileEditorField;
        dates: IProfileEditorDatesField;
        definition_long: IProfileEditorField;
        definition_short: IProfileEditorField;
        registration_details: IProfileEditorField;
        invitation_details: IProfileEditorField;
        ednote: IProfileEditorField;
        event_contact_info: IProfileEditorField;
        files: IProfileEditorField;
        internal_note: IProfileEditorField;
        language: IProfileEditorField;
        links: IProfileEditorField;
        location: IProfileEditorField;
        name: IProfileEditorField;
        occur_status: IProfileEditorField;
        place: IProfileEditorField;
        reference: IProfileEditorField;
        slugline: IProfileEditorField;
        subject: IProfileEditorField;
        related_plannings: IProfileEditorField;
        coverages: IProfileEditorCoveragesField;
    };
    name: 'event';
    groups?: {[key: string]: IEditorProfileGroup};
    schema: {
        anpa_category: IProfileSchemaTypeList;
        calendars: IProfileSchemaTypeList;
        dates: IProfileSchemaTypeDict;
        definition_long: IProfileSchemaTypeString;
        definition_short: IProfileSchemaTypeString;
        registration_details: IProfileSchemaTypeString;
        invitation_details: IProfileSchemaTypeString;
        ednote: IProfileSchemaTypeString;
        event_contact_info: IProfileSchemaTypeList;
        files: IProfileSchemaTypeList;
        internal_note: IProfileSchemaTypeString;
        language: IProfileSchemaTypeString;
        links: IProfileSchemaTypeList;
        location: IProfileSchemaTypeString;
        name: IProfileSchemaTypeString;
        occur_status: IProfileSchemaTypeDict;
        place: IProfileSchemaTypeList;
        reference: IProfileSchemaTypeString;
        slugline: IProfileSchemaTypeString;
        subject: IProfileSchemaTypeList;
        related_plannings: IProfileSchemaTypeList;
        coverages: IProfileSchemaTypeList;
    };
}

export interface IEventSearchProfile {
    slugline: IAdvancedSearchFormProfileField,
    reference: IAdvancedSearchFormProfileField,
    name: IAdvancedSearchFormProfileField,
    anpa_category: IAdvancedSearchFormProfileField,
    subject: IAdvancedSearchFormProfileField,
    source: IAdvancedSearchFormProfileField,
    location: IAdvancedSearchFormProfileField,
    state: IAdvancedSearchFormProfileField,
    pub_status: IAdvancedSearchFormProfileField,
    spike_state: IAdvancedSearchFormProfileField,
    start_date_time: IAdvancedSearchFormProfileField,
    end_date_time: IAdvancedSearchFormProfileField,
    date_filter: IAdvancedSearchFormProfileField,
    creation_date: IAdvancedSearchFormProfileField,
}

export interface IPlanningFormProfile {
    editor: {
        agendas: IProfileEditorField;
        anpa_category: IProfileEditorField;
        description_text: IProfileEditorField;
        ednote: IProfileEditorField;
        files: IProfileEditorField;
        flags: IProfileEditorField;
        headline: IProfileEditorField;
        internal_note: IProfileEditorField;
        language: IProfileEditorField;
        name: IProfileEditorField;
        place: IProfileEditorField;
        planning_date: IProfileEditorField;
        slugline: IProfileEditorField;
        subject: IProfileEditorField;
        urgency: IProfileEditorField;
    };
    name: 'planning';
    schema: {
        agendas: IProfileSchemaTypeList;
        anpa_category: IProfileSchemaTypeList;
        description_text: IProfileSchemaTypeString;
        ednote: IProfileSchemaTypeString;
        files: IProfileSchemaTypeList;
        flags: IProfileSchemaTypeDict;
        headline: IProfileSchemaTypeString;
        internal_note: IProfileSchemaTypeString;
        language: IProfileSchemaTypeString;
        name: IProfileSchemaTypeString;
        place: IProfileSchemaTypeList;
        planning_date: IProfileSchemaTypeDateTime;
        slugline: IProfileSchemaTypeString;
        subject: IProfileSchemaTypeList;
        urgency: IProfileSchemaTypeInteger;
    };
}

export interface IPlanningSearchProfile {
    slugline: IAdvancedSearchFormProfileField;
    content_type: IAdvancedSearchFormProfileField;
    no_coverage: IAdvancedSearchFormProfileField;
    with_coverage: IAdvancedSearchFormProfileField;
    featured: IAdvancedSearchFormProfileField;
    anpa_category: IAdvancedSearchFormProfileField;
    subject: IAdvancedSearchFormProfileField;
    urgency: IAdvancedSearchFormProfileField;
    state: IAdvancedSearchFormProfileField;
    pub_status: IAdvancedSearchFormProfileField;
    spike_state: IAdvancedSearchFormProfileField;
    start_date_time: IAdvancedSearchFormProfileField;
    end_date_time: IAdvancedSearchFormProfileField;
    date_filter: IAdvancedSearchFormProfileField;
    creation_date: IAdvancedSearchFormProfileField;
    coverage_assignment_status: IAdvancedSearchFormProfileField;
}

export interface ICoverageFormProfile {
    editor: {
        contact_info: IProfileEditorField;
        ednote: IProfileEditorField;
        files: IProfileEditorField;
        flags: IProfileEditorField;
        g2_content_type: IProfileEditorField;
        genre: IProfileEditorField;
        headline: IProfileEditorField;
        internal_note: IProfileEditorField;
        keyword: IProfileEditorField;
        language: IProfileEditorField;
        news_coverage_status: IProfileEditorField;
        scheduled: IProfileEditorField;
        slugline: IProfileEditorField;
        multiple_content: IProfileEditorField;
    };
    name: 'coverage';
    schema: {
        contact_info: IProfileSchemaTypeString;
        ednote: IProfileSchemaTypeString;
        files: IProfileSchemaTypeList;
        flags: IProfileSchemaTypeDict;
        g2_content_type: IProfileSchemaTypeList;
        genre: IProfileSchemaTypeList;
        headline: IProfileSchemaTypeString;
        internal_note: IProfileSchemaTypeString;
        keyword: IProfileSchemaTypeList;
        language: IProfileSchemaTypeString;
        news_coverage_status: IProfileSchemaTypeList;
        scheduled: IProfileSchemaTypeDateTime;
        slugline: IProfileSchemaTypeString;
        multiple_content: IProfileSchemaType;
    };
}

export interface ICombinedSearchProfile {
    slugline: IAdvancedSearchFormProfileField;
    reference: IAdvancedSearchFormProfileField;
    anpa_category: IAdvancedSearchFormProfileField;
    subject: IAdvancedSearchFormProfileField;
    state: IAdvancedSearchFormProfileField;
    pub_status: IAdvancedSearchFormProfileField;
    spike_state: IAdvancedSearchFormProfileField;
    start_date_time: IAdvancedSearchFormProfileField;
    end_date_time: IAdvancedSearchFormProfileField;
    date_filter: IAdvancedSearchFormProfileField;
    creation_date: IAdvancedSearchFormProfileField;
}

export interface IAdvancedSearchFormProfile {
    name: 'advanced_search';
    schema: {};
    editor: {
        event: IEventSearchProfile;
        planning: IPlanningSearchProfile;
        combined: ICombinedSearchProfile;
    };
}

export type ISearchProfile = {[key: string]: IAdvancedSearchFormProfileField};

export interface IFormProfiles {
    coverage: ICoverageFormProfile;
    event: IEventFormProfile;
    planning: IPlanningFormProfile;
}

export type IProfileSchema = IEventFormProfile['schema']
    | IPlanningFormProfile['schema']
    | ICoverageFormProfile['schema'];

export type IProfileSchemaType = IProfileSchemaTypeList
    | IProfileSchemaTypeInteger
    | IProfileSchemaTypeDict
    | IProfileSchemaTypeDateTime
    | IProfileSchemaTypeString
    | IProfileSchemaTypeCV
    | IProfileSchemaTypeCustomText;

export type IFormProfileItem = IEventFormProfile
    | IPlanningFormProfile
    | ICoverageFormProfile;

export interface IFormNavigation {
    scrollToViewItem?: any;
    contacts?: any;
    event?: any;
    details?: any;
    files?: any;
    links?: any;
    planning?: any;
    onTabChange?(index: number): void;
}

export interface IFormItemManager {
    forceUpdateInitialValues(updates: Partial<IEventOrPlanningItem>): void;
    startPartialSave(updates: Partial<IEventOrPlanningItem>): boolean;
    removeAssignment(
        planning: IPlanningItem,
        coverage: IPlanningCoverageItem,
        index: number
    ): Promise<IPlanningItem>;
    finalisePartialSave(diff: DeepPartial<IEventOrPlanningItem>, updateDirtyFlag: boolean): Promise<void>;
    setState(newState: Partial<IEditorState>): Promise<IEditorState>;
    getState(): IEditorState;
    getProps(): IEditorProps;
    editor: any;
    resetForm(
        initialValues?: IEventOrPlanningItem,
        diff?: DeepPartial<IEventOrPlanningItem>,
        dirty?: boolean,
        callback?: () => void,
    ): Promise<IEditorState>;
}

export interface IFormAutosave {
    flushAutosave(): Promise<void>;
    cancelAutosave(): void;
    saveAutosave(props: IEditorProps, diff: IEditorState['diff']): Promise<void>;
    loadAutosave(props: IEditorProps): Promise<IEditorState['diff']>;
    createAutosave(diff: IEditorState['diff']): Promise<void>;
    createOrLoadAutosave(props: IEditorProps, diff: IEditorState['diff']): Promise<void>;
    remove(): Promise<void>;
}

export interface ISearchParams {
    ednote?: string;
    advancedSearch?: ICommonAdvancedSearchParams;
    // Common Params
    item_ids?: Array<string>;
    name?: string;
    tz_offset?: string;
    time_zone?: string;
    full_text?: string;
    anpa_category?: Array<IANPACategory>;
    subject?: Array<ISubject>;
    posted?: boolean;
    place?: Array<IPlace>;
    language?: string;
    state?: Array<{
        qcode?: IWorkflowState;
        name?: string;
    }>;
    spike_state?: ISearchSpikeState;
    include_killed?: boolean;
    date_filter?: IDateRange;
    start_date?: IDateTime;
    end_date?: IDateTime;
    created_start_date?: IDateTime;
    created_end_date?: IDateTime;
    only_future?: boolean;
    start_of_week?: number;
    slugline?: string;
    lock_state?: LOCK_STATE;
    directly_locked?: boolean;
    recurrence_id?: string; // Both Events and Planning have recurrence_id
    filter_id?: ISearchFilter['_id'];
    sort_order?: SORT_ORDER;
    sort_field?: SORT_FIELD;
    source?: Array<{
        id?: string;
        name?: string;
    }>;
    coverage_user_id?: string;
    priority?: Array<number>;

    // Event Params
    reference?: string;
    location?: IEventLocation;
    calendars?: Array<ICalendar>;
    no_calendar_assigned?: boolean;
    invitation_details?: string;
    accreditation_details?: string;
    registration_details?: string;
    internal_note?: string;
    accreditation_info?: string;
    definition_short?: string;
    definition_long?: string;
    registration?: string;

    // Planning Params
    agendas?: Array<IAgenda['_id']>;
    no_agenda_assigned?: boolean;
    ad_hoc_planning?: boolean;
    exclude_rescheduled_and_cancelled?: boolean;
    no_coverage?: boolean;
    with_coverage?: boolean;
    urgency?: IUrgency;
    g2_content_type?: IG2ContentType;
    coverage_assignment_status?: ICoverageAssigned['qcode'];
    featured?: boolean;
    include_scheduled_updates?: boolean;
    event_item?: Array<IEventItem['_id']>;
    description_text?: string;
    headline?: string;

    // Pagination
    page?: number;
    max_results?: number;
}

export interface ISearchAPIParams {
    // Common Params
    item_ids?: string;
    name?: string;
    tz_offset?: string;
    time_zone?: string;
    full_text?: string;
    anpa_category?: string;
    subject?: string;
    posted?: boolean;
    place?: string;
    language?: string;
    state?: string;
    spike_state?: ISearchSpikeState;
    include_killed?: boolean;
    date_filter?: IDateRange;
    start_date?: string;
    end_date?: string;
    created_start_date?: string;
    created_end_date?: string;
    start_of_week?: number;
    slugline?: string;
    lock_state?: LOCK_STATE;
    directly_locked?: boolean;
    recurrence_id?: string;
    filter_id?: ISearchFilter['_id'];
    source?: string;
    coverage_user_id?: string;
    priority?: string;
    ednote?: string;

    // Event Params
    reference?: string;
    location?: IEventLocation['qcode'];
    calendars?: string;
    no_calendar_assigned?: boolean;
    only_future?: boolean;
    invitation_details?: string;
    accreditation_details?: string;
    registration_details?: string;
    internal_note?: string;
    accreditation_info?: string;
    definition_short?: string;
    definition_long?: string;
    registration?: string;

    // Planning Params
    agendas?: string;
    no_agenda_assigned?: boolean;
    ad_hoc_planning?: boolean;
    exclude_rescheduled_and_cancelled?: boolean;
    no_coverage?: boolean;
    with_coverage?: boolean;
    urgency?: IUrgency['qcode'];
    g2_content_type?: IG2ContentType['qcode'];
    featured?: boolean;
    include_scheduled_updates?: boolean;
    event_item?: string;
    coverage_assignment_status?: ICoverageAssigned['qcode'];
    description_text?: string;
    headline?: string;

    // Combined Params
    include_associated_planning?: boolean;

    // Pagination
    page?: number;
    max_results?: number;
    repo: FILTER_TYPE;
    sort_order?: SORT_ORDER;
    sort_field?: SORT_FIELD;
}

export interface ICommonFilterProfile {
    name: IAdvancedSearchFormProfileField;
    full_text: IAdvancedSearchFormProfileField;
    anpa_category: IAdvancedSearchFormProfileField;
    subject: IAdvancedSearchFormProfileField;
    posted: IAdvancedSearchFormProfileField;
    place: IAdvancedSearchFormProfileField;
    language: IAdvancedSearchFormProfileField;
    state: IAdvancedSearchFormProfileField;
    spike_state: IAdvancedSearchFormProfileField;
    include_killed: IAdvancedSearchFormProfileField;
    date_filter: IAdvancedSearchFormProfileField;
    start_date: IAdvancedSearchFormProfileField;
    end_date: IAdvancedSearchFormProfileField;
    slugline: IAdvancedSearchFormProfileField;
    lock_state: IAdvancedSearchFormProfileField;
}

export enum WEEK_DAY {
    SUNDAY = 'Sunday',
    MONDAY = 'Monday',
    TUESDAY = 'Tuesday',
    WEDNESDAY = 'Wednesday',
    THURSDAY = 'Thursday',
    FRIDAY = 'Friday',
    SATURDAY = 'Saturday',
}

export enum SCHEDULE_FREQUENCY {
    HOURLY = 'hourly',
    DAILY = 'daily',
    WEEKLY = 'weekly',
    MONTHLY = 'monthly',
}

export interface ISearchFilterSchedule {
    desk: IDesk['_id'];
    article_template?: string;
    template?: string;
    _last_sent?: string;
    frequency: SCHEDULE_FREQUENCY;
    hour: number;
    hours?: Array<string>;
    day: number;
    week_days: Array<WEEK_DAY>;
}

export interface ISearchFilter extends IBaseRestApiResponse {
    name: string;
    item_type: FILTER_TYPE;
    params: ISearchParams;
    schedules?: Array<ISearchFilterSchedule>;
}

export interface IAssignmentSearchParams {
    query?: IElasticBoolQueryParams;
    deskIds?: Array<string>;
    userIds?: Array<string>;
    searchQuery?: string;
    states?: Array<ASSIGNMENT_STATE>;
    contentType?: IG2ContentType;
    priority?: string;
    ignoreScheduledUpdates?: boolean;
    dateFilter?: IDateRange;
    timeZone?: string;
    startDate?: string;
    endDate?: string;
    multipleContent?: boolean;
    slugline?: string;
    customText?: {[field: string]: string};
    genre?: IVocabularyItem;
    assignmentPriority?: IVocabularyItem;

    anpaCategory?: Array<IANPACategory>;
    subject?: Array<ISubject>;
    language?: string;

    maxResults?: number;
    page?: number;
    projections?: Array<string>;
    sortOrder?: SORT_ORDER;
    sortField?: SORT_FIELD;
}

export interface IAssignmentSearchAPIParams {
    query?: IElasticBoolQueryParams;
    desk_ids?: string;
    user_ids?: string;
    search_query?: string;
    states?: string;
    g2_content_type?: string;
    priority?: string;
    date_filter?: IDateRange;
    start_date?: string;
    end_date?: string;
    time_zone?: string;
    ignore_scheduled_updates?: boolean;
    multiple_content?: boolean;
    slugline?: string;
    custom_text?: string;
    genre?: string;
    assignment_priority?: string;

    anpa_category?: string;
    subject?: string;
    language?: string;

    repo: 'assignments';
    max_results?: number;
    page?: number;
    projections?: Array<string>;
    sort_order?: SORT_ORDER;
    sort_field?: SORT_FIELD;
}

export interface IEditorFieldProps<T = any> {
    item: T;
    field: string;
    label?: string;
    required?: boolean;
    disabled?: boolean;
    defaultValue?: any;
    autoFocus?: boolean;
    errors?: {[key: string]: any};
    invalid?: boolean;
    language?: string;
    testId?: string;
    refNode?: React.RefObject<any & IEditorRefComponent>;
    schema?: IProfileSchemaType;
    editor?: IProfileEditorField;
    showErrors?: boolean;

    /**
     * @deprecated
     * Do not use in future code and remove from existing usages where possible.
     * `editorType` is used to access globals which is breaking usage in multiple editors at once.
     * For example when editing related plannings.
     * */
    editorType?: EDITOR_TYPE;

    profile?: IPlanningContentProfile;
    debounce?: number;

    // overloads don't work in interfaces
    // onChange(values: {[key: string]: any}): void;
    // onChange(field: string, value: any): void;
    onChange(...any: any): void;

    popupContainer?(): HTMLElement;
}

export interface IListFieldProps {
    item: any;
    field?: string;
    language?: string;
    schema?: IProfileSchemaType;
    profile?: IPlanningContentProfile;
}

export type IRenderPanelType =
    | 'editor'
    | 'list'
    | 'simple-preview'
    | 'form-preview';

export type IEventsPlanningField =
    | 'calendars'
    | 'agendas'
    | 'places'
    | 'name'
    | 'item_type'
    | 'anpa_category'
    | 'subjects'
    | 'state';

export interface IPreviewTool {
    icon: string;
    onClick: (event?: React.MouseEvent<HTMLElement>) => void;
    title: string;
}

export interface IPreviewTab {
    label: string;
    render: any;
    enabled: boolean;
    tabProps?: any;
}

export interface IEventsPlanningContentPanelProps {
    filter?: Partial<ISearchFilter>;
    onClose(): void;
    onSave(filter: Partial<ISearchFilter>): Promise<void>;
    editFilter(filter: ISearchFilter): void;
    editFilterSchedule(filter: ISearchFilter): void;
    deleteFilterSchedule(filter: ISearchFilter): void;
    previewFilter(filter: ISearchFilter): void;
    onPristineChange?(pristine: boolean): void;
}

export interface IPlanningExportTemplate extends IBaseRestApiResponse {
    name: string;
    type: 'events' | 'planning' | 'combined';
    data: {[key: string]: any};
    label: string;
    download?: boolean;
}

export interface IContentTemplate extends IBaseRestApiResponse {
    is_public: boolean;
    template_name: string;
    template_type: string;
    template_desks: Array<IDesk['_id']>;
    user: IUser['_id'];
    data: {
        flags: {
            marked_archived_only: boolean;
            marked_for_legal: boolean;
            marked_for_not_publication: boolean;
            marked_for_sms: boolean;
        };
        format: string;
        profile: IContentProfile['_id'];
        pubstatus: string;
        type: string;
    };
}

export interface IFieldsProps {
    item: IEventOrPlanningItem;
    language: string;
    fieldsProps: {
        // field specific props may be passed
        [key: string]: any;
    };
    fieldOptions?: ILineConfig['fieldOptions'];
}

interface IMainStateSearch<T> {
    lastRequestParams: T;
    fulltext?: string;
    currentSearch?: T;
    totalItems: number;
    jumpInterval?: JUMP_INTERVAL; // `planning_default_interval` is used until the user selects one
}

export interface IMainState {
    previewId?: IEventItem['_id'] | IPlanningItem['_id'];
    previewType?: IEventItem['type'] | IPlanningItem['type'];
    groupListBy: GROUP_LIST_BY;
    viewType: IMainViewType;
    loadingPreview: boolean;
    filter?: PLANNING_VIEW;
    loadingIndicator: boolean;
    itemHistory: Array<any>;
    search: {
        EVENTS: IMainStateSearch<IEventSearchParams>;
        PLANNING: IMainStateSearch<IPlanningSearchParams>;
        COMBINED: IMainStateSearch<ICombinedSearchParams>;
    };
}

export interface IAgendaState {
    agendas: Array<IAgenda>;
    currentPlanningId?: IPlanningItem['_id'];
    currentAgendaId?: IAgenda['_id'];
    currentFilterId?: ISearchFilter['_id'];
    agendasAreLoading: boolean;
}

export interface IEventState {
    events: {[key: string]: IEventItem};
    eventsInList: Array<IEventItem['_id']>;
    readOnly: boolean;
    eventHistoryItems: Array<any>;
    calendars: Array<ICalendar>;
    currentCalendarId?: ICalendar['qcode'];
    currentFilterId?: ISearchFilter['_id'];
    eventTemplates: Array<IEventItem>;
    recentEventTemplates?: Array<IEventTemplate['_id']>;
}

export interface IEditorFormState {
    itemId?: IEventOrPlanningItem['_id'];
    itemType?: 'event' | 'planning';
    action?: any;
    initialValues?: DeepPartial<IEventOrPlanningItem>;
    itemHistory?: Array<any>;
    groups?: {[key: string]: IEditorFormGroup};
    bookmarks?: {[key: string]: IEditorBookmark};
    activeBookmarkId?: IEditorBookmark['id'];
    diff?: DeepPartial<IEventOrPlanningItem>;
    popupFormComponent?: React.ComponentClass;
    popupFormProps?: any;
}

export interface ICoverageProfilesState {
    profiles: Array<IPlanningContentProfile>;
}

export interface IFormState {
    profiles: {[key: string]: IPlanningContentProfile};
    coverageProfiles: Array<IPlanningContentProfile>;
    autosaves: {
        event?: DeepPartial<IEventOrPlanningItem>;
        planning?: DeepPartial<IEventOrPlanningItem>;
    };
    editors: {
        panel?: IEditorFormState;
        modal?: IEditorFormState;
    };
}

export interface IPlanningState {
    plannings: {[key: string]: IPlanningItem};
    planningsInList: Array<IPlanningItem['_id']>;
    currentPlanningId?: IPlanningItem['_id'];
    editorOpened?: boolean;
    readOnly?: boolean;
    planningHistoryItems: Array<any>;
    customVocabularies: Array<IVocabulary>;
}

export interface IFeaturedPlanningState {
    currentSearchParams?: ISearchParams;
    plannings: {
        storedItems: {[key: string]: IPlanningItem};
        sortedItemsForDate: Array<IPlanningItem['_id']>;
        unselected: Array<IPlanningItem['_id']>;
        selected: Array<IPlanningItem['_id']>;
        autoRemove: Array<IPlanningItem['_id']>;
    },
    modal: {
        highlights: Array<IPlanningItem['_id']>;
        notifications: Array<string>;
        dirty: boolean;
    };
    currentFeaturedItem?: IFeaturedPlanningItem;
    loading: boolean;
    lock: {
        user?: IUser['_id'];
        session?: string;
    };
    inUse: boolean;
}

export interface IEventsPlanningState {
    eventsAndPlanningInList: Array<IEventOrPlanningItem['_id']>;
    relatedPlannings: {[key: string]: IPlanningItem};
    filters: Array<ISearchFilter>;
    currentFilter?: ISearchFilter['_id'];
}

export interface IPlanningAppState {
    main: IMainState;
    agenda: IAgendaState;
    events: IEventState;
    planning: IPlanningState;
    eventsPlanning: IEventsPlanningState;
    featuredPlanning: IFeaturedPlanningState;
    forms: IFormState;
    session: ISession;
    locks: ILockedItems;
    vocabularies: {[id: string]: Array<IVocabularyItem>};
}

export interface INominatimLocalityFields {
    city?: string;
    state?: string;
    state_district?: string;
    region?: string;
    county?: string;
    island?: string;
    town?: string;
    moor?: string;
    waterways?: string;
    village?: string;
    district?: string;
    borough?: string;
}

export interface INominatimAreaFields {
    state_district?: string;
    island?: string;
    town?: string;
    moor?: string;
    waterways?: string;
    village?: string;
    hamlet?: string;
    municipality?: string;
    district?: string;
    borough?: string;
    airport?: string;
    national_park?: string;
    suburb?: string;
    croft?: string;
    subdivision?: string;
    farm?: string;
    locality?: string;
    islet?: string;
}

export interface INominatimItem {
    type: string;
    place_id: number;
    osm_type: string;
    osm_id: number;
    lon: string;
    licence: string;
    lat: string;
    importance: number;
    icon: string;
    display_name: string;
    class: string;
    boundingbox: Array<string>;
    extratags: {[key: string]: string};
    namedetails: {
        name: string;
        [key: string]: string
    }; // name translations, i.e. namedetails['name:fr']
    address: INominatimLocalityFields & INominatimAreaFields & {
        continent?: string;

        country?: string;
        country_code?: string;

        // region?: string;
        // state?: string;
        // state_district?: string;
        // county?: string;

        // municipality?: string;
        // city?: string;
        // town?: string;
        // village?: string;

        city_district?: string;
        // district?: string;
        // borough?: string;
        // suburb?: string;
        // subdivision?: string;

        postcode?: string;

        // hamlet?: string;
        // croft?: string;
        isolated_dwelling?: string;

        neighbourhood?: string;
        allotments?: string;
        quarter?: string;

        city_block?: string;
        residental?: string;
        // farm?: string;
        farmyard?: string;
        industrial?: string;
        commercial?: string;
        retail?: string;

        house_number?: string;
        house_name?: string;
        road?: string;

        emergency?: string;
        historic?: string;
        military?: string;
        natural?: string;
        landuse?: string;
        place?: string;
        railway?: string;
        man_made?: string;
        aerialway?: string;
        boundary?: string;
        amenity?: string;
        aeroway?: string;
        club?: string;
        craft?: string;
        leisure?: string;
        office?: string;
        mountain_pass?: string;
        shop?: string;
        tourism?: string;
        bridge?: string;
        tunnel?: string;
        waterway?: string;
        construction?: string;
        // island?: string;
        // moor?: string;
        // waterways?: string;
        // airport?: string;
        // national_park?: string;
        // locality?: string;
        // islet?: string;
        territory?: string;
    };
}

export type IEditorAction = 'read' | 'create' | 'edit';

export interface IEditorState {
    tab: number;
    diff: Partial<IEventOrPlanningItem>;
    errors: {[key: string]: string};
    errorMessages: Array<string>;
    dirty: boolean;
    submitting: boolean;
    submitFailed: boolean;
    partialSave: boolean;
    itemReady: boolean;
    loading: boolean;
    initialValues: Partial<IEventOrPlanningItem>;
    mainLanguage?: IVocabularyItem['qcode'];
    showAllLanguages: boolean;

    // Sidebar navigation
    activeNav?: string; // is this used anymore?
}

export interface IEditorProps {
    item?: IEventOrPlanningItem;
    itemId?: IEventOrPlanningItem['_id'];
    itemType: 'event' | 'planning';
    itemAction?: IEditorAction;
    session: ISession;
    privileges: IPrivileges;
    lockedItems: ILockedItems;
    users: Array<IUser>;
    addNewsItemToPlanning?: IArticle;
    formProfiles: IFormProfiles;
    occurStatuses: Array<IEventOccurStatus>;
    itemActions: {[key: string]: () => void}; // List of item action dispatches (i.e. Cancel Event)
    showUnlock: boolean;
    hideItemActions: boolean;
    hideMinimize: boolean;
    createAndPost: boolean;
    newsCoverageStatus: Array<IPlanningNewsCoverageStatus>;
    contentTypes: Array<IG2ContentType>;
    className?: string;
    contentClassName?: string;
    navigation?: IFormNavigation;
    inModalView: boolean;
    hideExternalEdit: boolean;
    defaultDesk: IDesk;
    associatedPlannings?: Array<IPlanningItem>;
    associatedEvents?: Array<IEventItem>;
    currentWorkspace: string;
    editorType: EDITOR_TYPE;
    groups: Array<IEditorFormGroup>;
    initialValues?: IEventOrPlanningItem;

    minimize(): void;
    openCancelModal(modalProps: {
        itemId: IEventOrPlanningItem['_id'],
        itemType: string,
        onCancel(): void,
        onIgnore(): void,
        onSave(withConfirmation: boolean, updateMethod: string): void,
        onSaveAndPost(withConfirmation: boolean, updateMethod: string): void
    }): void;
    onChange?(diff: Partial<IEventOrPlanningItem>): void;
    onCancel?(): void;
    onSaveComplete?(): void;
    notifyValidationErrors(errors: Array<string>): void;
    saveDiffToStore(diff: DeepPartial<IEventOrPlanningItem>): void;
    dispatch: Dispatch;
}

export enum BOOKMARK_TYPE {
    formGroup = 'BOOKMARK_FORM_GROUP',
    divider = 'BOOKMARK_DIVIDER',
    custom = 'BOOKMARK_CUSTOM'
}

export enum EDITOR_TYPE {
    INLINE = 'panel',
    POPUP = 'modal',
}

export interface IEditorBookmarkBase {
    id: string;
    index: number;
    type: BOOKMARK_TYPE;
    disabled?: boolean;
}

export interface IEditorBookmarkDivider extends IEditorBookmarkBase {
    type: BOOKMARK_TYPE.divider;
}

export interface IEditorBookmarkGroup extends IEditorBookmarkBase {
    type: BOOKMARK_TYPE.formGroup;
    name: string;
    tooltip: string;
    icon: string;
    group_id: string;
}

export interface IBookmarkProps {
    bookmark: IEditorBookmark;
    active: boolean;
    editorType: EDITOR_TYPE;
    index: number;
    item?: DeepPartial<IEventOrPlanningItem>;
    disabled: boolean;
}

export interface IEditorBookmarkCustom extends IEditorBookmarkBase {
    type: BOOKMARK_TYPE.custom;
    component: React.ComponentType<IBookmarkProps>;
}

export type IEditorBookmark = IEditorBookmarkDivider
    | IEditorBookmarkGroup
    | IEditorBookmarkCustom;

export interface IEditorFormGroup {
    id: string;
    index: number;
    icon: string;
    showBookmark?: boolean;
    fields: Array<string>;
    disabled?: boolean;
    useToggleBox?: boolean;
    title?: string;
}

export abstract class IEditorRefComponent {
    abstract scrollIntoView(options?: {focus?: boolean}): void;
    abstract getBoundingClientRect(): DOMRect | undefined;
    abstract focus(): void;
}

export abstract class IEditorHeaderComponent {
    abstract unregisterKeyBoardShortcuts(): void;
}

export interface IInputArrayHocModeOptions {
    itemsElement: React.ReactNode;
    addButtonElement: React.ReactNode;
    errorMessageElement: React.ReactNode;
    labelElement: React.ReactNode;
    emptyValueElement: React.ReactNode;
}

export type ISoftLockItemData = {
    type: IEventItem['type'];
    item: IEventItem;
    plan_ids?: Array<IPlanningItem['_id']>;
} | {
    type: IPlanningItem['type'];
    item: IPlanningItem;
    event_ids?: Array<IEventItem['_id']>;
}

export interface IWebsocketMessageData {
    ITEM_UNLOCKED: {
        item: IEventOrPlanningItem['_id'];
        etag: IEventOrPlanningItem['_etag'];
        from_ingest: boolean;
        event_ids?: Array<string>;
        plan_ids?: Array<string>;
        user?: IEventOrPlanningItem['lock_user'];
        lock_session?: IEventOrPlanningItem['lock_session'];
        recurrence_id?: IEventItem['recurrence_id'];
        type: IEventOrPlanningItem['type'] | IAssignmentItem['type'];
        clientId?: string;
    };
    ITEM_LOCKED: {
        item: IEventOrPlanningItem['_id'];
        etag: IEventOrPlanningItem['_etag'];
        user: IEventOrPlanningItem['lock_user'];
        event_ids?: Array<string>;
        plan_ids?: Array<string>;
        lock_session: IEventOrPlanningItem['lock_session'];
        lock_action: IEventOrPlanningItem['lock_action'];
        lock_time: IEventOrPlanningItem['lock_time'];
        recurrence_id?: IEventOrPlanningItem['recurrence_id'];
        type: IEventOrPlanningItem['type'] | IAssignmentItem['type'];
        clientId?: string;
    };

    PLANNING_CREATED: {
        item: IPlanningItem['_id'];
        user: IUser['_id'];
        added_agendas: Array<IAgenda['_id']>;
        removed_agendas: Array<IAgenda['_id']>;
        session: ISession['sessionId'];
        event_ids: Array<IEventItem['_id']>;
    };
    PLANNING_UPDATED: {
        item: IPlanningItem['_id'];
        user: IUser['_id'];
        added_agendas: Array<IAgenda['_id']>;
        removed_agendas: Array<IAgenda['_id']>;
        session: ISession['sessionId'];
        event_ids: Array<IEventItem['_id']>;
        related_events_changed?: boolean;
    };
    EVENT_LINK_UPDATED: {
        action: string;
        event: IEventItem['_id'];
        planning: IPlanningItem['_id'];
        links: Array<IPlanningItem['_id']>;
        _created: string; // ISO 8601 datetime
    };
    ASSIGNMENT_UPDATED: {
        item: IAssignmentItem['_id'];
        etag: IAssignmentItem['_etag'];
        coverage: IAssignmentItem['coverage_item'];
        planning: IAssignmentItem['planning_item'];
        assigned_user: IAssignmentItem['assigned_to']['user'];
        assigned_date_user: IAssignmentItem['assigned_to']['assigned_date_user'];
        assigned_desk: IAssignmentItem['assigned_to']['desk'];
        assigned_date_desk: IAssignmentItem['assigned_to']['assigned_date_desk'];
        assigned_contact: IAssignmentItem['assigned_to']['contact'];
        user: IUser['_id'];
        original_assigned_desk: IAssignmentItem['assigned_to']['desk'];
        original_assigned_user: IAssignmentItem['assigned_to']['user'];
        assignment_state: IAssignmentItem['assigned_to']['state'];
        lock_user: IAssignmentItem['lock_user'];
        session: ISession['sessionId'];
        planning_type?: IEventItem['type'] | IPlanningItem['type'];
        source?: string;
    };
    ASSIGNMENT_REMOVED: {
        item: IAssignmentItem['_id'];
        session: ISession['sessionId'];
        assignments: Array<IAssignmentItem['_id']>;
        planning: IAssignmentItem['planning_item'];
        coverage: IAssignmentItem['coverage_item'];
        planning_etag: IPlanningItem['_etag'];
        event_ids: Array<IEventItem['_id']>;
        planning_type?: IEventItem['type'] | IPlanningItem['type'];
    };
}

export interface IEditorAPI {
    ready: boolean;
    events: {
        onEditorConstructed(manager: IFormItemManager, autosave: IFormAutosave): void;
        onEditorMounted(manager: IFormItemManager, autosave: IFormAutosave): void;
        onEditorUnmounted(): void;
        onEditorFormMounted(): void;
        onEditorClosed(): void;

        onOpenForCreate(newState: Partial<IEditorState>): void;
        onOpenForEdit(newState: Partial<IEditorState>): void;
        onOpenForRead(newState: Partial<IEditorState>): void;
        onOriginalChanged(item: IEventOrPlanningItem): void;
        onItemUpdated(newState: Partial<IEditorState>): void;

        onScroll(): void;
        beforeFormUpdates(newState: Partial<IEditorState>, field: string, value: string): void;
    };
    dom: {
        popupContainer: React.RefObject<HTMLDivElement>;
        editorContainer: React.RefObject<any>;
        headerInstance: React.RefObject<any & IEditorHeaderComponent>;
        formContainer: React.RefObject<HTMLDivElement>;
        groups: {[key: string]: React.RefObject<any & IEditorRefComponent>};
        fields: {[key: string]: React.RefObject<any & IEditorRefComponent>};
    };
    form: {
        getProps(): IEditorProps;
        setState(newState: Partial<IEditorState>): Promise<IEditorState>;
        getState(): IEditorState;
        getDiff<T extends IEventOrPlanningItem>(): DeepPartial<T>;
        changeField(
            field: string,
            value: any,
            updateDirtyFlag?: boolean,
            saveAutosave?: boolean
        ): Promise<void>;

        scrollToTop(): void;
        scrollToBookmarkGroup(bookmarkId: IEditorBookmarkGroup['group_id'], options?: {focus?: boolean}): void;
        waitForScroll(): Promise<void>;

        getAction(): IEditorAction;
        isReadOnly(): boolean;

        showPopupForm(component: React.ComponentClass, props: any): Promise<any>;
        closePopupForm(): void;
        getMainLanguage(): IVocabularyItem['qcode'];
        setMainLanguage(languageQcode?: IVocabularyItem['qcode']): void;
        toggleAllLanguages(): void;
    };
    manager?: IFormItemManager; // Older Form API
    autosave?: IFormAutosave; // Form Autosave
    item: {
        getItemType(): string;
        getItemId(): IEventOrPlanningItem['_id'];
        getItemAction(): IEditorProps['itemAction'];
        getAssociatedPlannings(): Array<IPlanningItem>;
        events: {
            getGroupsForItem(item: Partial<IEventItem>): {
                bookmarks: Array<IEditorBookmark>;
                groups: Array<IEditorFormGroup>;
            };
            getRelatedPlanningDomRef(planId: IPlanningItem['_id']): React.RefObject<any>;
            addPlanningItem(
                item?: IPlanningItem,
                options?: {
                    scrollIntoViewAndFocus?: boolean;
                },
            ): Promise<Partial<IPlanningItem>>;
            unlinkPlanning(item: DeepPartial<IPlanningItem>): Promise<void>;
            updatePlanningItem(
                original: DeepPartial<IPlanningItem>,
                updates: DeepPartial<IPlanningItem>,
                scrollOnChange: boolean
            ): Promise<void>;
            onEventDatesChanged(updates: Partial<IEventItem['dates']>): void;

            /**
             * Get the Event's coverages with due dates defaulted from the changed Event dates
             * @param changes - Form changes keyed by field path, i.e. `{'dates.start': moment()}`
             * @returns The updated coverages, or `undefined` if there is nothing to update
             */
            getCoveragesForUpdatedDates(changes: {[key: string]: any}): IEventItem['coverages'] | undefined;
        };
        planning: {
            getGroupsForItem(item: Partial<IPlanningItem>): {
                bookmarks: Array<IEditorBookmark>;
                groups: Array<IEditorFormGroup>;
            };
            updateEventItem(item: IEventItem, updates: IEventItem, scrollOnChange: boolean): Promise<void>;
            unlinkEvent(item: DeepPartial<IEventItem>): void;
            getRelatedEventsDomRef(eventId: IEventItem['_id']): React.RefObject<any>;
            getCoverageFieldDomRef(coverageId: IPlanningCoverageItem['coverage_id']): React.RefObject<any>;
            addCoverages(coverages: Array<DeepPartial<IPlanningCoverageItem>>): void;
        };
    };
}

export interface IGetRequestParams {
    cache?: boolean;
}

export interface IPlanningAPI {
    redux: {
        store: Store;
    };
    events: {
        search(params: ISearchParams): Promise<IRestApiResponse<IEventItem>>;
        searchGetAll(params: ISearchParams): Promise<Array<IEventItem>>;
        getById(eventId: IEventItem['_id'], params?: IGetRequestParams): Promise<IEventItem>;
        getByIds(eventIds: Array<IEventItem['_id']>, spikeState?: ISearchSpikeState): Promise<Array<IEventItem>>;
        getEditorProfile(): IEventFormProfile;
        getSearchProfile(): IEventSearchProfile;
        create(updates: Partial<IEventItem>): Promise<Array<IEventItem>>;
        update(original: IEventItem, updates: Partial<IEventItem>): Promise<Array<IEventItem>>;
        getLinkedPlanningItems(eventId: string): Promise<Array<IPlanningItem>>;
    };
    planning: {
        search(params: ISearchParams): Promise<IRestApiResponse<IPlanningItem>>;
        searchGetAll(params: ISearchParams): Promise<Array<IPlanningItem>>;
        getById(planId: IPlanningItem['_id'], saveToStore?: boolean, force?: boolean): Promise<IPlanningItem>;
        getByIds(
            planIds: Array<IPlanningItem['_id']>,
            spikeState?: ISearchSpikeState,
            params?: ISearchParams
        ): Promise<Array<IPlanningItem>>;
        getEditorProfile(): IPlanningFormProfile;
        getSearchProfile(): IPlanningSearchProfile;
        featured: {
            getById(id: string): Promise<IFeaturedPlanningItem>;
            getByDate(date: moment.Moment): Promise<IFeaturedPlanningItem>;
            save(updates: Partial<IFeaturedPlanningItem>): Promise<IFeaturedPlanningItem>;
        };
        coverages: {
            setDefaultValues(
                item: DeepPartial<IEventOrPlanningItem>,
                event?: IEventItem,
                g2contentType?: IG2ContentType['qcode'],
            ): DeepPartial<IPlanningCoverageItem>;
            addCoverageToWorkflow(
                coverages: Array<IPlanningCoverageItem>,
                coverageToAddToWorkflow: IPlanningCoverageItem,
            ): Array<IPlanningCoverageItem>;
            addScheduledUpdateToWorkflow(
                updates: Array<ICoverageScheduledUpdate>,
                updateToAddToWorkflow: ICoverageScheduledUpdate,
            ): Array<ICoverageScheduledUpdate>;
            bulkAddCoverageToWorkflow(items: Array<IEventOrPlanningItem>): Promise<Array<IEventOrPlanningItem>>;
        }
        create(updates: Partial<IPlanningItem>): Promise<IPlanningItem>;
        update(original: IPlanningItem, updates: Partial<IPlanningItem>): Promise<IPlanningItem>;
        createFromEvent(event: IEventItem, updates: Partial<IPlanningItem>): Promise<IPlanningItem>;
    };
    assignments: {
        getById(assignmentId: IAssignmentItem['_id']): Promise<IAssignmentItem>;
        createAndOpenArticleFromTemplate(assignmentId: IAssignmentItem['_id'], templateName: string): Promise<void>;
        search(params: IAssignmentSearchParams): Promise<IRestApiResponse<IAssignmentItem>>;
    };
    coverages: {
        cancelCoverage(
            items: Array<IPlanningCoverageItem | ICoverageScheduledUpdate>,
            itemToCancel: IPlanningCoverageItem | ICoverageScheduledUpdate,
        ): Promise<Array<IPlanningCoverageItem | ICoverageScheduledUpdate>>;

        cancelScheduledUpdate(
            items: Array<ICoverageScheduledUpdate>,
            itemToCancel: ICoverageScheduledUpdate,
        ): Promise<Array<ICoverageScheduledUpdate>>;
    };
    combined: {
        searchAndStore(params: ISearchParams): Promise<IRestApiResponse<IEventOrPlanningItem>>;
        search(params: ISearchParams): Promise<IRestApiResponse<IEventOrPlanningItem>>;
        searchGetAll(params: ISearchParams): Promise<Array<IEventOrPlanningItem>>;
        getRecurringEventsAndPlanningItems(
            event: IEventItem,
            loadPlannings?: boolean,
            loadEvents?: boolean,
        ): Promise<{
            events: Array<IEventItem>;
            plannings: Array<IPlanningItem>;
        }>
        getSearchProfile(): ICombinedSearchProfile;
        getEventsAndPlanning(params: ISearchParams): Promise<{
            events: Array<IEventItem>;
            plannings: Array<IPlanningItem>;
        }>;
    }
    vocabularies: {
        getCustomVocabularies(): Array<IVocabulary>;
    };
    search<T>(args: ISearchAPIParams): Promise<IRestApiResponse<T>>;
    ui: {
        list: {
            changeFilterId(id: ISearchFilter['_id'], params?: ICombinedEventOrPlanningSearchParams): Promise<any>;
            changeCalendarId(id: ICalendar['qcode'], params?: IEventSearchParams): Promise<any>;
            changeAgendaId(id: IAgenda['_id'], params?: IPlanningSearchParams): Promise<any>;
            search(params: ISearchParams): Promise<any>;
            clearSearch(): Promise<any>;
            clearList(): void;
            setGroupListBy(value: GROUP_LIST_BY): Promise<any>;
            setViewType(value: IMainViewType): Promise<any>;
            changeCurrentView(view: PLANNING_VIEW): Promise<any>;
        };
    };
    locations: {
        create(location: Partial<ILocation>): Promise<ILocation>;
        getOrCreate(location: Partial<ILocation>): Promise<ILocation>;
        update(original: ILocation, updates: Partial<ILocation>): Promise<ILocation>;
        delete(location: ILocation): Promise<void>;
        closeEditor(): void;

        getByUniqueName(name: string): Promise<ILocation | undefined>;
        browse(searchText: string, page?: number): Promise<IRestApiResponse<ILocation>>;
        search(searchText?: string, page?: number): Promise<IRestApiResponse<ILocation>>;

        searchExternal(searchText: string, language?: string): Promise<Array<Partial<ILocation>>>;
        reloadList(): void;
    };
    autosave: {
        getById(
            type: IEventOrPlanningItem['type'],
            id: IEventOrPlanningItem['_id']
        ): Promise<IEventOrPlanningItem | null>;
        save(
            original: IEventOrPlanningItem | undefined,
            updates: Partial<IEventOrPlanningItem>
        ): Promise<IEventOrPlanningItem>;
        delete(item: IEventOrPlanningItem): Promise<void>;
        deleteById(itemType: IEventOrPlanningItem['type'], itemId: IEventOrPlanningItem['_id']): Promise<void>;
    };
    editor(type: EDITOR_TYPE): IEditorAPI;
    contentProfiles: {
        getAll(): Promise<Array<IPlanningContentProfile>>;
        get(contentType: string): IPlanningContentProfile;
        getCoverageProfile(coverage: IPlanningCoverageItem): IPlanningContentProfile;
        getSearchProfile(profile: IPlanningContentProfile): ISearchProfile;
        multilingual: {
            getLanguageSchema(profile: IPlanningContentProfile): IProfileSchemaTypeString
            isEnabled(profile: IPlanningContentProfile): boolean;
            getLanguages(profile: IPlanningContentProfile): Array<IVocabularyItem['qcode']>;
            getFields(profile: IPlanningContentProfile): Array<keyof IEventOrPlanningItem>;
            getConfig(contentType: string): IProfileMultilingualDetails;
        };
        getDefaultLanguage(
            profile: IPlanningContentProfile | Partial<IPlanningContentProfile>,
        ): IVocabularyItem['qcode'];
        getDefaultValues(profile: IPlanningContentProfile): DeepPartial<IEventOrPlanningItem | IPlanningCoverageItem>;
        patch(
            original: IPlanningContentProfile,
            updates: IPlanningContentProfile,
        ): Promise<IPlanningContentProfile>;
        showManagePlanningProfileModal(): Promise<void>;
        showManageEventProfileModal(): Promise<void>;
        reloadProfiles(): Promise<void>;
    };
    locks: {
        unlockEmbeddedItem<T extends IEventOrPlanningItem>(item: T, softOnly?: boolean): Promise<T>;
        loadLockedItems(types?: Array<'events_and_planning' | 'featured_planning' | 'assignments'>): Promise<void>;
        setItemAsLocked(data: IWebsocketMessageData['ITEM_LOCKED']): void;
        softLockItem(item: ISoftLockItemData): void;
        setItemAsUnlocked(data: IWebsocketMessageData['ITEM_UNLOCKED']): void;
        reloadSoftLocksForRelatedEvents(planning: IPlanningItem): void;
        reloadSoftLocksForAssociatedPlannings(event: IEventItem): void;
        lockItem<T extends IAssignmentOrPlanningItem>(item: T, action: string): Promise<T>;
        lockItemById<T extends IAssignmentOrPlanningItem>(
            itemId: T['_id'],
            itemType: T['type'],
            action: string
        ): Promise<T>;
        unlockItem<T extends IAssignmentOrPlanningItem>(item: T): Promise<T>;
        unlockItemById<T extends IAssignmentOrPlanningItem>(itemId: T['_id'], itemType: T['type']): Promise<T>;
        unlockThenLockItem<T extends IAssignmentOrPlanningItem>(item: T, action: string): Promise<T>;
        lockFeaturedPlanning(): Promise<void>;
        unlockFeaturedPlanning(): Promise<void>;
    };
}

export type ISearchQueryOperator = 'must' | 'must_not' | 'should';
