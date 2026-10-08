import * as React from 'react';

import {IEditorProfileGroup} from '../../../interfaces';
import {superdeskApi} from '../../../superdeskApi';

import {Button} from 'superdesk-ui-framework/react';
import * as List from '../../UI/List';
import {arrayMove, WithSortable} from '@sourcefabric/common';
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
                <WithSortable
                    items={this.props.groups}
                    getId={(item) => item._id}
                    itemTemplate={({item}) => (
                        <GroupElementTemplate
                            group={item}
                            selectedGroup={this.props.selectedGroup}
                            onClick={this.props.onClick}
                            isLastGroup={item._id === this.props.groups[this.props.groups.length - 1]?._id}
                            insertGroup={this.props.insertGroup}
                            removeGroup={this.props.removeGroup}
                        />
                    )}
                    options={{
                        distance: 10,
                        onSortEnd: ({
                            oldIndex,
                            newIndex
                        }) => {
                            const itemsSorted = arrayMove(this.props.groups, oldIndex, newIndex);

                            this.props.onSortChange(itemsSorted);
                        }
                    }}
                />
            </List.Group>
        );
    }
}
