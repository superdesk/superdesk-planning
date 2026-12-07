import React from 'react';
import classNames from 'classnames';
import {connect} from 'react-redux';
import {get, isEqual} from 'lodash';
import {Menu, Tooltip} from 'superdesk-ui-framework/react';

import {superdeskApi, planningApi} from '../../superdeskApi';
import {
    IPlanningListItemProps,
    GROUP_LIST_BY,
    SORT_FIELD,
    IPlanningNewsCoverageStatus,
} from '../../interfaces';
import {PLANNING, EVENTS, MAIN, ICON_COLORS, WORKFLOW_STATE} from '../../constants';

import {Item, Border, ItemType, PubStatus, Column, Row} from '../UI/List';
import {Button as NavButton} from '../UI/Nav';
import {CreatedUpdatedColumn} from '../UI/List/CreatedUpdatedColumn';
import {EditCoveragesModal} from '../Coverages/EditCoveragesModal';

import {
    planningUtils,
    lockUtils,
    onEventCapture,
    isItemPosted,
    getItemId,
    isItemExpired,
    isItemDifferent,
    getItemWorkflowState,
} from '../../utils';
import {renderFields} from '../fields';
import * as actions from '../../actions';
import * as selectors from '../../selectors';
import planningApis from '../../actions/planning/api';
import {getUserInterfaceLanguageFromCV} from '../../utils/users';
import {LineItems} from '../../components/UI/List/LineItems';
import {getPlanningSecondLineConfig, planningFirstLineConfig} from '../../config';
import {ILineConfig} from 'globals';
import Icon from '../UI/Icon';

interface IState {
    hover: boolean;
    actionsLoaded: boolean;
    showCoverageModal: boolean;
}

interface IProps extends IPlanningListItemProps {
    dispatch(action: any): any;
}

class PlanningItemComponent extends React.Component<IProps, IState> {
    constructor(props) {
        super(props);
        this.state = {hover: false, actionsLoaded: false, showCoverageModal: false};

        this.onAddCoverageButtonClick = this.onAddCoverageButtonClick.bind(this);
        this.onItemHoverOn = this.onItemHoverOn.bind(this);
        this.onItemHoverOff = this.onItemHoverOff.bind(this);
        this.loadActions = this.loadActions.bind(this);
        this.openCoverageModal = this.openCoverageModal.bind(this);
        this.closeCoverageModal = this.closeCoverageModal.bind(this);
        this.renderItemActions = this.renderItemActions.bind(this);
    }

    onAddCoverageButtonClick(event) {
        onEventCapture(event);
        this.props.onAddCoverageClick();
    }

    shouldComponentUpdate(nextProps: Readonly<IProps>, nextState: Readonly<IState>) {
        return isItemDifferent(this.props, nextProps) ||
            this.state.hover !== nextState.hover ||
            this.state.actionsLoaded !== nextState.actionsLoaded ||
            this.state.showCoverageModal !== nextState.showCoverageModal ||
            !isEqual(
                planningUtils.getAgendaNames(this.props.item, this.props.agendas),
                planningUtils.getAgendaNames(nextProps.item, nextProps.agendas)
            ) ||
            this.props.minTimeWidth !== nextProps.minTimeWidth ||
            this.props.filterLanguage !== nextProps.filterLanguage ||
            this.props.isAgendaEnabled !== nextProps.isAgendaEnabled ||
            this.props.relatedEventsUI?.visible !== nextProps.relatedEventsUI?.visible;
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
        const {session, privileges, item, lockedItems, hideItemActions, agendas, contentTypes} = this.props;
        const itemActionsCallBack = {
            [PLANNING.ITEM_ACTIONS.PREVIEW.actionName]:
                () => {
                    this.props.dispatch(actions.main.openPreview(item, true));
                },
            [PLANNING.ITEM_ACTIONS.EDIT_PLANNING.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.EDIT_PLANNING.actionName],
            [PLANNING.ITEM_ACTIONS.EDIT_PLANNING_MODAL.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.EDIT_PLANNING_MODAL.actionName],
            [PLANNING.ITEM_ACTIONS.DUPLICATE.actionName]: this.props[PLANNING.ITEM_ACTIONS.DUPLICATE.actionName],
            [PLANNING.ITEM_ACTIONS.UNSPIKE.actionName]: this.props[PLANNING.ITEM_ACTIONS.UNSPIKE.actionName],
            [PLANNING.ITEM_ACTIONS.SPIKE.actionName]: this.props[PLANNING.ITEM_ACTIONS.SPIKE.actionName],
            [PLANNING.ITEM_ACTIONS.CANCEL_PLANNING.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.CANCEL_PLANNING.actionName],
            [PLANNING.ITEM_ACTIONS.CANCEL_ALL_COVERAGE.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.CANCEL_ALL_COVERAGE.actionName],
            [PLANNING.ITEM_ACTIONS.ADD_AS_EVENT.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.ADD_AS_EVENT.actionName],
            [PLANNING.ITEM_ACTIONS.ASSIGN_TO_AGENDA.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.ASSIGN_TO_AGENDA.actionName],
            [PLANNING.ITEM_ACTIONS.ADD_COVERAGE_FROM_LIST.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.ADD_COVERAGE_FROM_LIST.actionName],
            // Only add Edit Coverages action if item is not locked by someone else
            ...(!lockUtils.isLockRestricted(item, session, lockedItems) ? {
                [PLANNING.ITEM_ACTIONS.ADD_COVERAGE_ADVANCED.actionName]: this.openCoverageModal,
            } : {}),
            [PLANNING.ITEM_ACTIONS.ADD_TO_FEATURED.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.ADD_TO_FEATURED.actionName],
            [PLANNING.ITEM_ACTIONS.REMOVE_FROM_FEATURED.actionName]:
                this.props[PLANNING.ITEM_ACTIONS.REMOVE_FROM_FEATURED.actionName],
            [EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName],
            [EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName],
            [EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName]:
                this.props[EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName],
        };
        const event = get(item, 'event');

        if (hideItemActions) {
            return null;
        }

        const actionsLoaded = this.state.actionsLoaded || this.props.active === true;
        const itemActions = !actionsLoaded ? [] :
            planningUtils.getPlanningActionsForUiFrameworkMenu({
                item: item,
                events: [event], // TAG: MULTIPLE_PRIMARY_EVENTS
                session: session,
                privileges: privileges,
                lockedItems: lockedItems,
                agendas: agendas,
                contentTypes: contentTypes,
                callBacks: itemActionsCallBack,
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
        const {
            item,
            onItemClick,
            lockedItems,
            date,
            onMultiSelectClick,
            multiSelected,
            activeFilter,
            showAddCoverage,
            active,
            refNode,
            groupListBy,
            filterLanguage,
            isAgendaEnabled,
        } = this.props;

        if (!item) {
            return null;
        }

        const {gettext} = superdeskApi.localization;
        const isItemLocked = lockUtils.isItemLocked(item, lockedItems);
        const borderState = isItemLocked ? 'locked' : false;
        const isExpired = isItemExpired(item);

        const renderFieldsWithProps = (fields: Array<ILineConfig>) => renderFields(
            fields,
            item,
            {
                fieldsProps: {
                    related_events: {
                        relatedEventsUI: this.props.relatedEventsUI,
                    },
                    coverages: {
                        prepare: (coverages) => planningUtils.filterCoveragesForList(
                            item,
                            coverages,
                            {date, activeFilter, filterLanguage},
                        ),
                    },
                },
            },
            language,
        );

        const {querySelectorParent} = superdeskApi.utilities;
        const language = filterLanguage || item.language || getUserInterfaceLanguageFromCV();

        return (
            <Item
                shadow={1}
                activated={multiSelected || active}
                onClick={(e) => {
                    // don't trigger preview if click went to a three dot menu or other button inside the list item
                    if (querySelectorParent(e.target, 'button', {self: true})) {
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
                    dragEvent.dataTransfer.setData(
                        'application/superdesk.planning.planning_item',
                        JSON.stringify(item),
                    );
                    dragEvent.dataTransfer.effectAllowed = 'link';
                }}
            >
                <Border state={borderState} />
                <ItemType
                    item={item}
                    hasCheck={this.props.hideItemActions === true ? false : activeFilter !== MAIN.FILTERS.COMBINED}
                    checked={multiSelected}
                    onCheckToggle={onMultiSelectClick.bind(null, item)}
                    color={!isExpired && ICON_COLORS.LIGHT_BLUE}
                />
                <PubStatus
                    item={item}
                    isPublic={isItemPosted(item) &&
                        getItemWorkflowState(item) !== WORKFLOW_STATE.KILLED}
                />

                <Column
                    grow={true}
                    border={false}
                >
                    <LineItems
                        firstLine={this.props.customTemplate?.firstLine ?? planningFirstLineConfig}
                        secondLine={
                            this.props.customTemplate?.secondLine ?? getPlanningSecondLineConfig({isAgendaEnabled})
                        }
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
                {showAddCoverage && !isItemLocked && (
                    <Column border={false}>
                        <Tooltip
                            content={gettext('Add as coverage')}
                            placement="left"
                        >
                            <NavButton
                                className="dropdown sd-create-btn"
                                aria-label={gettext('Add as coverage')}
                                onClick={this.onAddCoverageButtonClick}
                                icon="icon-plus-large"
                            >
                                <span className="circle" />
                            </NavButton>
                        </Tooltip>
                    </Column>
                )}
                {this.state.showCoverageModal && (
                    <EditCoveragesModal item={item} onClose={this.closeCoverageModal} />
                )}
                {this.renderItemActions()}
            </Item>
        );
    }
}

export const PlanningItem = connect()(PlanningItemComponent);
