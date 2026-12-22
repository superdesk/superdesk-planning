import React from 'react';
import {mount} from 'enzyme';

import {EditorFieldText} from './text';

describe('<EditorFieldText />', () => {
    const render = (item) => mount(
        <EditorFieldText
            field="slugline"
            label="Slugline"
            item={item}
            onChange={() => undefined}
            noPadding={false}
        />
    );

    it('shows a value that arrives after mount', () => {
        const wrapper = render({});

        expect(wrapper.find('input').prop('value')).toBe('');

        wrapper.setProps({item: {slugline: 'from story'}});
        wrapper.update();

        expect(wrapper.find('input').prop('value')).toBe('from story');
    });

    it('keeps what the user typed when the prop changes later', () => {
        const wrapper = render({});

        wrapper.find('input').simulate('change', {target: {value: 'typed'}});
        wrapper.setProps({item: {slugline: 'from story'}});
        wrapper.update();

        expect(wrapper.find('input').prop('value')).toBe('typed');
    });

    it('clears the field when the prop is cleared from outside', () => {
        const wrapper = render({slugline: 'old'});

        wrapper.find('input').simulate('change', {target: {value: 'typed'}});
        wrapper.setProps({item: {slugline: 'typed'}});
        wrapper.setProps({item: {}});
        wrapper.update();

        expect(wrapper.find('input').prop('value')).toBe('');
    });
});
