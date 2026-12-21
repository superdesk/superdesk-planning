import React from 'react';
import {mount, ReactWrapper} from 'enzyme';

import '../../../../utils/testUtils';

import {EditorFieldTextArea} from './textArea';
import {EditorFieldExpandableTextArea} from './expandableTextArea';

describe('editor text area fields', () => {
    const components = [
        {name: 'EditorFieldTextArea', Component: EditorFieldTextArea},
        {name: 'EditorFieldExpandableTextArea', Component: EditorFieldExpandableTextArea},
    ];

    components.forEach(({name, Component}) => {
        describe(`<${name} />`, () => {
            const render = (item): ReactWrapper => mount(
                <Component
                    field="ednote"
                    label="Ed Note"
                    item={item}
                    onChange={() => undefined}
                />
            );

            const getValue = (wrapper: ReactWrapper) => wrapper.find('textarea').prop('value');

            it('shows a value that arrives after mount', () => {
                const wrapper = render({});

                expect(getValue(wrapper)).toBe('');

                wrapper.setProps({item: {ednote: 'from story'}});
                wrapper.update();

                expect(getValue(wrapper)).toBe('from story');
            });

            it('keeps what the user typed when the prop changes later', () => {
                const wrapper = render({});

                wrapper.find('textarea').simulate('change', {target: {value: 'typed'}});
                wrapper.setProps({item: {ednote: 'from story'}});
                wrapper.update();

                expect(getValue(wrapper)).toBe('typed');
            });

            it('clears the field when the prop is cleared from outside', () => {
                const wrapper = render({ednote: 'old'});

                wrapper.find('textarea').simulate('change', {target: {value: 'typed'}});
                wrapper.setProps({item: {ednote: 'typed'}});
                wrapper.setProps({item: {}});
                wrapper.update();

                expect(getValue(wrapper)).toBe('');
            });
        });
    });
});
