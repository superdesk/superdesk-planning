import * as React from 'react';
import classNames from 'classnames';

import {IEditorProfileGroup} from '../../../interfaces';
import {superdeskApi} from '../../../superdeskApi';

import {Button, SortableList} from 'superdesk-ui-framework/react';
import * as List from '../../UI/List';
import GroupElementTemplate from './GroupElementTemplate';

interface IProps {
    groups: Array<IEditorProfileGroup>;
    selectedGroup?: IEditorProfileGroup;
    onClick(group: IEditorProfileGroup): void;
    onSortChange(groups: Array<IEditorProfileGroup>): void;
    insertGroup(index: number): void;
    removeGroup(group: IEditorProfileGroup): void;
}

export class GroupList extends React.PureComponent<IProps> {
    render() {
        const {gettext} = superdeskApi.localization;

        return !this.props.groups.length ? (
            <div className="planning-profile__empty-list sd-padding-x--2 sd-padding-y--3">
                <Button
                    text={gettext('Add first group')}
                    iconOnly={true}
                    icon="plus-large"
                    shape="round"
                    type="primary"
                    onClick={() => this.props.insertGroup(0)}
                />
            </div>
        ) : (
            <List.Group
                spaceBetween={true}
                className="sd-padding-x--2 sd-padding-y--3"
            >
                <SortableList
                    items={this.props.groups}
                    getId={(group) => group._id}
                    onReorder={this.props.onSortChange}
                    renderItem={(group, {itemProps, handleProps}) => (
                        <div
                            {...itemProps}
                            {...handleProps}
                            className={classNames(itemProps.className, 'mt-1')}
                        >
                            <GroupElementTemplate
                                group={group}
                                selectedGroup={this.props.selectedGroup}
                                onClick={this.props.onClick}
                                isLastGroup={group._id === this.props.groups[this.props.groups.length - 1]?._id}
                                insertGroup={this.props.insertGroup}
                                removeGroup={this.props.removeGroup}
                            />
                        </div>
                    )}
                />
            </List.Group>
        );
    }
}
