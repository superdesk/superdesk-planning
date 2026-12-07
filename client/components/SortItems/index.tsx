import React from 'react';
import classNames from 'classnames';
import {SortableList} from 'superdesk-ui-framework/react';

import './style.scss';

interface IProps {
    items: Array<any>;
    useCustomStyle?: boolean;
    onSortChange(items: Array<any>): void;
    getListElement?(item: any): React.ReactNode;
}

class SortItems extends React.PureComponent<IProps> {
    render() {
        const {items, onSortChange, getListElement, useCustomStyle} = this.props;

        return (
            <SortableList
                items={items ?? []}
                getId={(item) => item.id ?? item._id}
                onReorder={onSortChange}
                disabled={(items ?? []).length < 2}
                renderList={({listProps, children}) => (
                    <ul {...listProps} className={classNames(listProps.className, 'sortable-list')}>
                        {children}
                    </ul>
                )}
                renderItem={(item, {itemProps, handleProps}) => (
                    <li
                        {...itemProps}
                        {...handleProps}
                        className={classNames(
                            itemProps.className,
                            useCustomStyle ? 'sortable-list__item--custom' : [
                                'sortable-list__item',
                                {'sortable-list__item--no-padding': getListElement},
                            ]
                        )}
                    >
                        {getListElement ? getListElement(item) : item.label}
                    </li>
                )}
            />
        );
    }
}

export default SortItems;
