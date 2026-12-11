import React from 'react';
import {connect} from 'react-redux';

import {superdeskApi} from '../../../superdeskApi';
import {ITEM_TYPE, EVENTS, PLANNING} from '../../../constants';
import {getItemType, eventUtils, planningUtils, isEvent, isPlanning} from '../../../utils';
import eventsApi from '../../../actions/events/api';
import * as allActions from '../../../actions';

import {ItemActionsMenu} from '../../index';
import {
    IEventItem, IEventOrPlanningItem, ILockedItems, IPrivileges, ISession, IPlanningContentProfile,
} from 'interfaces';
import * as selectors from '../../../selectors';
import {ItemManager} from './ItemManager';
import {AutoSave} from './AutoSave';

interface IProps {
    item: IEventOrPlanningItem;
    eventProfile: IPlanningContentProfile;
    events: Array<IEventItem>;
    session: ISession;
    privileges: IPrivileges;
    lockedItems: ILockedItems;
    itemActions: any;
    contentTypes: Array<any>;
    itemManager: ItemManager;
    autoSave: AutoSave;
    dispatch(action: any): any;
}

const EditorItemActionsComponent = (props: IProps) => {
    const {gettext} = superdeskApi.localization;
    const {
        item,
        eventProfile,
        events,
        session,
        privileges,
        lockedItems,
        itemActions,
        contentTypes,
        itemManager,
        autoSave,
        dispatch,
    } = props;

    const itemType = getItemType(item);
    const withMultiPlanningDate = true;
    let actions = [], callBacks;

    if (isEvent(item)) {
        callBacks = {
            [EVENTS.ITEM_ACTIONS.DUPLICATE.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.DUPLICATE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.CREATE_PLANNING.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.CREATE_PLANNING.actionName],
            [EVENTS.ITEM_ACTIONS.UNSPIKE.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.UNSPIKE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.SPIKE.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.SPIKE.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.CREATE_AND_OPEN_PLANNING.actionName]:
                (...args) => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[
                                EVENTS.ITEM_ACTIONS.CREATE_AND_OPEN_PLANNING.actionName
                            ](...args)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName](item)
                        ))

                ),
            [EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName](item)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName](item)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName](item)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName].bind(null, item),
            [EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.UPDATE_REPETITIONS.actionName](item)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.SAVE_AS_TEMPLATE.actionName]:
                () => {
                    const message = gettext('Save changes before creating a template?');

                    dispatch(allActions.main.openActionModalFromEditor(item, message, () => {
                        dispatch(eventsApi.createEventTemplate(item));
                    }));
                },
            [EVENTS.ITEM_ACTIONS.MARK_AS_COMPLETED.actionName]:
                () => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[EVENTS.ITEM_ACTIONS.MARK_AS_COMPLETED.actionName](item, true)
                        ))
                ),
        };
        actions = eventUtils.getEventActions({
            item,
            eventProfile,
            session,
            privileges,
            lockedItems,
            callBacks,
            withMultiPlanningDate,
        });
    }

    if (isPlanning(item)) {
        callBacks = {
            [PLANNING.ITEM_ACTIONS.ADD_COVERAGE.actionName]: itemManager.addCoverage,
            [PLANNING.ITEM_ACTIONS.DUPLICATE.actionName]: itemActions[PLANNING.ITEM_ACTIONS.DUPLICATE.actionName],
            [PLANNING.ITEM_ACTIONS.UNSPIKE.actionName]: itemActions[PLANNING.ITEM_ACTIONS.UNSPIKE.actionName],
            [PLANNING.ITEM_ACTIONS.SPIKE.actionName]: itemActions[PLANNING.ITEM_ACTIONS.SPIKE.actionName],
            [PLANNING.ITEM_ACTIONS.CANCEL_PLANNING.actionName]:
                itemActions[PLANNING.ITEM_ACTIONS.CANCEL_PLANNING.actionName],
            [PLANNING.ITEM_ACTIONS.CANCEL_ALL_COVERAGE.actionName]:
                itemActions[PLANNING.ITEM_ACTIONS.CANCEL_ALL_COVERAGE.actionName],
            [PLANNING.ITEM_ACTIONS.ADD_TO_FEATURED.actionName]:
                (item, remove) => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[PLANNING.ITEM_ACTIONS.ADD_TO_FEATURED.actionName](item, remove)
                        ))
                ),
            [PLANNING.ITEM_ACTIONS.REMOVE_FROM_FEATURED.actionName]:
                (item, remove) => (
                    autoSave.flushAutosave()
                        .then(() => (
                            itemActions[PLANNING.ITEM_ACTIONS.REMOVE_FROM_FEATURED.actionName](item, remove)
                        ))
                ),
            [EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.CANCEL_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName]:
                    itemActions[EVENTS.ITEM_ACTIONS.POSTPONE_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.UPDATE_TIME.actionName],
            [EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.RESCHEDULE_EVENT.actionName],
            [EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName]:
                itemActions[EVENTS.ITEM_ACTIONS.CONVERT_TO_RECURRING.actionName],
        };
        actions = planningUtils.getPlanningActions({
            item,
            events,
            session,
            privileges,
            lockedItems,
            callBacks,
            contentTypes,
        });
    }


    return actions.length === 0 ? null : (
        <ItemActionsMenu
            className="navbtn"
            actions={actions}
            wide={itemType === ITEM_TYPE.EVENT}
        />
    );
};

export const EditorItemActions = connect((state) => ({
    eventProfile: selectors.forms.eventProfile(state),
}))(EditorItemActionsComponent);
