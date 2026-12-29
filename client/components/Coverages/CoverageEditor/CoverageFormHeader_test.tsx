import React from 'react';
import {mount, ReactWrapper} from 'enzyme';
import {Provider} from 'react-redux';

import '../../../utils/testUtils';
import {createTestStore} from '../../../utils';
import {CoverageFormHeader} from './CoverageFormHeader';

describe('<CoverageFormHeader />', () => {
    const desks = [{_id: 'desk1', name: 'Finance'}];
    const users = [{_id: 'user1', display_name: 'Jane Doe'}];

    const draftCoverage = {
        coverage_id: 'cov1',
        workflow_status: 'draft',
        assigned_to: {desk: 'desk1'},
        planning: {g2_content_type: 'text'},
    };

    const draftScheduledUpdate = {
        coverage_id: 'cov1',
        scheduled_update_id: 'tempId-123',
        workflow_status: 'draft',
        assigned_to: {desk: 'desk1'},
        planning: {},
    };

    const activeScheduledUpdate = {
        coverage_id: 'cov1',
        scheduled_update_id: 'urn:newsml:localhost:su1',
        workflow_status: 'active',
        assigned_to: {
            desk: 'desk1',
            user: 'user1',
            assignment_id: 'as1',
            state: 'assigned',
        },
        planning: {},
    };

    const render = (value, field = 'scheduled_updates[0]'): ReactWrapper => {
        const store = createTestStore();
        const props = {
            field: field,
            value: value,
            users: users,
            desks: desks,
            onChange: () => undefined,
            onRemoveAssignment: () => Promise.resolve(),
            setCoverageDefaultDesk: () => undefined,
        } as unknown as React.ComponentProps<typeof CoverageFormHeader>;

        return mount(
            <Provider store={store}>
                <CoverageFormHeader {...props} />
            </Provider>
        );
    };

    const findButton = (wrapper: ReactWrapper, text: string) =>
        wrapper.find('button').filterWhere((b) => b.text() === text);

    it('shows Reassign for a draft coverage with a desk', () => {
        const wrapper = render(draftCoverage, 'coverages[0]');

        expect(wrapper.text()).toContain('Finance');
        expect(findButton(wrapper, 'Reassign').length).toBe(1);
        expect(findButton(wrapper, 'Remove').length).toBe(1);
    });

    it('shows Reassign but not Remove for a draft scheduled update with a desk', () => {
        const wrapper = render(draftScheduledUpdate);

        expect(wrapper.text()).toContain('Finance');
        expect(findButton(wrapper, 'Reassign').length).toBe(1);
        expect(findButton(wrapper, 'Remove').length).toBe(0);
    });

    it('hides Reassign and Remove for a scheduled update already in workflow', () => {
        const wrapper = render(activeScheduledUpdate);

        expect(findButton(wrapper, 'Reassign').length).toBe(0);
        expect(findButton(wrapper, 'Remove').length).toBe(0);
    });
});
