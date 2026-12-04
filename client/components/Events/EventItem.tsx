import React from 'react';
import classNames from 'classnames';
import {connect} from 'react-redux';
import moment from 'moment';
import {Menu} from 'superdesk-ui-framework/react';
import {superdeskApi} from '../../superdeskApi';
import {IEventListItemProps, GROUP_LIST_BY, PLANNING_VIEW, SORT_FIELD} from '../../interfaces';

import {EVENTS, ICON_COLORS, WORKFLOW_STATE} from '../../constants';

import {Border, Column, Item, ItemType, PubStatus} from '../UI/List';
import {
    eventUtils,
    getItemWorkflowState,
    isItemDifferent,
    isItemExpired,
    isItemPosted,
    lockUtils,
    planningUtils,
} from '../../utils';
import {renderFields} from '../fields';
import {CreatedUpdatedColumn} from '../UI/List/CreatedUpdatedColumn';
import * as actions from '../../actions';
import {getUserInterfaceLanguageFromCV} from '../../utils/users';
import {LineItems} from '../../components/UI/List/LineItems';
import {eventFirstLineConfig, eventSecondLineConfig} from '../../config';
import {isSameDay} from '../../helpers';
import {ILineConfig} from 'globals';
import Icon from '../UI/Icon';
import * as selectors from '../../selectors';
import {EditCoveragesModal} from '../Coverages/EditCoveragesModal';

interface IState {
    hover: boolean;
    actionsLoaded: boolean;
    showCoverageModal: boolean;
}

interface IReduxStateProps {
    eventCoveragesEnabled: boolean;
}

interface IProps extends IEventListItemProps, IReduxStateProps {
    dispatch(action: any): void;
}

class EventItemComponent extends React.Component<IProps, IState> {
    constructor(props) {
        super(props);
        this.state = {hover: false, actionsLoaded: false, showCoverageModal: false};
        this.onItemHoverOn = this.onItemHoverOn.bind(this);
        this.onItemHoverOff = this.onItemHoverOff.bind(this);
        this.loadActions = this.loadActions.bind(this);
        this.openCoverageModal = this.openCoverageModal.bind(this);
        this.closeCoverageModal = this.closeCoverageModal.bind(this);
        this.renderItemActions = this.renderItemActions.bind(this);
    }

    shouldComponentUpdate(nextProps: Readonly<IProps>, nextState: Readonly<IState>) {
        return isItemDifferent(this.props, nextProps) ||
            this.state.hover !== nextState.hover ||
            this.state.actionsLoaded !== nextState.actionsLoaded ||
            this.state.showCoverageModal !== nextState.showCoverageModal ||
            this.props.eventCoveragesEnabled !== nextProps.eventCoveragesEnabled ||
            this.props.minTimeWidth !== nextProps.minTimeWidth ||
            this.props.lockedItems != nextProps.lockedItems ||
            (this.props.relatedEventsUI && this.props.relatedEventsUI.visible != nextProps.relatedEventsUI.visible) ||
            this.props.filterLanguage !== nextProps.filterLanguage;
    }

    onItemHoverOn() {
        this.setState({hover: true, actionsLoaded: true});
    }

    // The menu items are built on first hover or focus, not for every row up front.
    loadActions() {
        this.setState({actionsLoaded: true});
    }

    onItemHoverOff() {
        this.setState({hover: false});
    }

    openCoverageModal() {
        this.setState({showCoverageModal: true});
    }

    closeCoverageModal() {
        this.setState({showCoverageModal: false});
    }

    renderItemActions() {
        const {gettext} = superdeskApi.localization;
        const {session, privileges, item, lockedItems, calendars} = this.props;
        const getCallBacks = () => ({
            [EVENTS.ITEM_ACTIONS.PREVIEW.actionName]:
                () => {
                    this.props.dispatch(actions.main.openPreview(item, true));
                },
            [EVENTS.ITEM_ACTIONS.EDIT_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.EDIT_EVENT.actionName].bind(null, item, true),
            [EVENTS.ITEM_ACTIONS.EDIT_EVENT_MODAL.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.EDIT_EVENT_MODAL.actionName].bind(null, item, false, true),
            // Only offer Edit Coverages when the event profile has coverages enabled
            ...(this.props.eventCoveragesEnabled ? {
                [EVENTS.ITEM_ACTIONS.EDIT_COVERAGES.actionName]: this.openCoverageModal,
            } : {}),
            [EVENTS.ITEM_ACTIONS.DUPLICATE.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.DUPLICATE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.CREATE_PLANNING.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CREATE_PLANNING.actionName],
            [EVENTS.ITEM_ACTIONS.CREATE_AND_OPEN_PLANNING.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CREATE_AND_OPEN_PLANNING.actionName],
            [EVENTS.ITEM_ACTIONS.UNSPIKE.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.UNSPIKE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.SPIKE.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.SPIKE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.ASSIGN_TO_CALENDAR.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.ASSIGN_TO_CALENDAR.actionName],
            [EVENTS.ITEM_ACTIONS.SAVE_AS_TEMPLATE.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.SAVE_AS_TEMPLATE.actionName],
            [EVENTS.ITEM_ACTIONS.MARK_AS_COMPLETED.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.MARK_AS_COMPLETED.actionName].bind(null, item),
        });
        const actionsLoaded = this.state.actionsLoaded || this.props.active === true;
        const callBacks = actionsLoaded ? getCallBacks() : null;
        const itemActions = !actionsLoaded ? [] : eventUtils.getEventActionsForUiFrameworkMenu({
            item,
            session,
            privileges,
            lockedItems,
            callBacks,
            calendars,
        });

        if (actionsLoaded && itemActions.length === 0) {
            return null;
        }

        return (
            <div>
                <Menu items={itemActions}>
                    {
                        (toggle) => (
                            <div
                                style={{display: 'flex', height: '100%'}}
                                className={classNames(
                                    'sd-list-item__action-menu',
                                    'sd-list-item__action-menu--direction-row',
                                    'sd-list-item__action-menu--always-visible',
                                )}
                            >
                                <button
                                    className="icn-btn dropdown__toggle actions-menu-button"
                                    aria-label={gettext('Actions')}
                                    // Only the keyboard-active row's button is a tab stop, so Tab
                                    // moves from the list group to that button and then to the next group.
                                    tabIndex={this.props.active === false ? -1 : undefined}
                                    onFocus={this.loadActions}
                                    onClick={(e) => {
                                        toggle(e);
                                    }}
                                    data-test-id="menu-button"
                                >
                                    <Icon icon="ellipsis-vertical" />
                                </button>
                            </div>
                        )
                    }
                </Menu>
            </div>
        );
    }

    render() {
        const {querySelectorParent} = superdeskApi.utilities;

        const {
            item,
            onItemClick,
            lockedItems,
            activeFilter,
            onMultiSelectClick,
            active,
            refNode,
            groupListBy,
            filterLanguage
        } = this.props;

        if (!item) {
            return null;
        }

        const hasPlanning = eventUtils.eventHasPlanning(item);
        const isItemLocked = lockUtils.isItemLocked(item, lockedItems);
        let borderState: 'locked' | 'active' | false = false;

        if (isItemLocked) {
            borderState = 'locked';
        } else if (hasPlanning) {
            borderState = 'active';
        }

        const isExpired = isItemExpired(item);
        const eventStartDate = eventUtils.getStartDate(item);

        const renderFieldsWithProps = (fields: Array<ILineConfig>) => renderFields(
            fields,
            item,
            {
                fieldsProps: {
                    related_plannings: {
                        relatedEventsUI: this.props.relatedEventsUI,
                        relatedPlanningsCount: this.props.relatedPlanningsCount,
                    },
                    event_datetime: {
                        hasStartDateContext: this.props.planningProps?.date != null
                            && isSameDay(eventStartDate, moment(this.props.planningProps.date)),
                    },
                    coverages: {
                        prepare: (coverages) => planningUtils.filterCoveragesForList(
                            item,
                            coverages,
                            {
                                date: this.props.planningProps?.date,
                                activeFilter: activeFilter,
                                filterLanguage: filterLanguage,
                            },
                        ),
                    },
                },
            },
            language,
        );

        const language = filterLanguage || item.language || getUserInterfaceLanguageFromCV();

        return (
            <Item
                testId={`event-item-${item._id}`}
                shadow={1}
                activated={this.props.multiSelected || active}
                onClick={(e) => {
                    // don't trigger preview if click went to a three dot menu or other button inside the list item
                    if (e.target instanceof HTMLElement && querySelectorParent(e.target, 'button', {self: true})) {
                        return;
                    }

                    onItemClick(item);
                }}
                disabled={isExpired}
                onMouseLeave={this.onItemHoverOff}
                onMouseEnter={this.onItemHoverOn}
                refNode={refNode}
                draggable={!isItemLocked}
                onDragStart={(dragEvent) => {
                    dragEvent.dataTransfer.setData('application/superdesk.planning.event', JSON.stringify(item));
                    dragEvent.dataTransfer.effectAllowed = 'link';
                }}
            >
                <Border state={borderState} />

                <ItemType
                    item={item}
                    hasCheck={this.props.multiSelectDisabled !== true && activeFilter !== PLANNING_VIEW.COMBINED}
                    checked={this.props.multiSelected}
                    onCheckToggle={onMultiSelectClick.bind(null, item)}
                    color={!isExpired && ICON_COLORS.DARK_BLUE_GREY}
                />

                <PubStatus
                    item={item}
                    isPublic={isItemPosted(item) &&
                        getItemWorkflowState(item) !== WORKFLOW_STATE.KILLED
                    }
                />

                <Column
                    grow={true}
                    border={false}
                >
                    <LineItems
                        firstLine={this.props.customTemplate?.firstLine ?? eventFirstLineConfig}
                        secondLine={this.props.customTemplate?.secondLine ?? eventSecondLineConfig}
                        renderFieldsWithProps={renderFieldsWithProps}
                    />
                </Column>

                {groupListBy === GROUP_LIST_BY.DATE ? null : (
                    <CreatedUpdatedColumn
                        item={item}
                        field={this.props.sortField === SORT_FIELD.CREATED ?
                            'firstcreated' :
                            'versioncreated'
                        }
                        minTimeWidth={this.props.minTimeWidth}
                    />
                )}

                {this.state.showCoverageModal && (
                    <EditCoveragesModal item={item} onClose={this.closeCoverageModal} />
                )}
                {this.renderItemActions()}
            </Item>
        );
    }
}

const mapStateToProps = (state): IReduxStateProps => ({
    eventCoveragesEnabled: selectors.forms.eventProfile(state)?.editor?.coverages?.enabled === true,
});

export const EventItem = connect(mapStateToProps)(EventItemComponent);
