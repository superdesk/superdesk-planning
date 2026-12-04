import React from 'react';
import {mount, ReactWrapper} from 'enzyme';
import {Provider} from 'react-redux';
import sinon from 'sinon';

import {getTestActionStore, restoreSinonStub} from '../../../utils/testUtils';
import {createTestStore} from '../../../utils';
import * as actions from '../../../actions';
import * as helpers from '../../tests/helpers';

import {LockContainer} from '../../';
import {AssignmentPreviewContainer} from './';
import {AssignmentPreview} from './AssignmentPreview';
import {AssignmentPreviewHeader} from './AssignmentPreviewHeader';
import {ItemActionsMenu} from '../../ItemActionsMenu';

describe('<AssignmentPreviewContainer />', () => {
    let store;
    let astore;
    let services;
    let data;
    let assignment;

    beforeEach(() => {
        astore = getTestActionStore();
        services = astore.services;
        data = astore.data;
        assignment = data.assignments[0];
    });

    const initStore = () => {
        astore.initialState.assignment.currentAssignmentId = assignment._id;
        astore.init();
        store = createTestStore({
            initialState: astore.initialState,
            extraArguments: {api: services.api},
        });
        return store;
    };

    const getWrapper = (props) => mount(
        <Provider store={initStore()}>
            <AssignmentPreviewContainer {...props} />
        </Provider>
    );

    it('renders preview sections', () => {
        assignment.planning_item = 'p2';
        assignment.assigned_to.state = 'assigned';
        let wrapper = getWrapper().find('.AssignmentPreview');

        expect(wrapper.hasClass('AssignmentPreview')).toBe(true);

        expect(wrapper.childAt(0).type()).toEqual(AssignmentPreviewHeader);
        expect(wrapper.childAt(1).hasClass('AssignmentPreview__coverage')).toBe(true);
        expect(wrapper.find(ItemActionsMenu).length).toBe(1);

        wrapper = getWrapper({
            showFulfilAssignment: true,
            hideItemActions: true,
        }).find('.AssignmentPreview');

        expect(wrapper.hasClass('AssignmentPreview')).toBe(true);
        expect(wrapper.childAt(0).type()).toEqual(AssignmentPreviewHeader);
        expect(wrapper.childAt(1).hasClass('AssignmentPreview__fulfil')).toBe(true);
        expect(wrapper.childAt(2).hasClass('AssignmentPreview__coverage')).toBe(true);
        expect(wrapper.find(ItemActionsMenu).length).toBe(0);
    });

    describe('top toolbar', () => {
        beforeEach(() => {
            sinon.stub(actions.assignments.ui, 'startWorking').returns({type: 'Test'});
            sinon.stub(actions.assignments.ui, 'reassign').returns({type: 'Test'});
            sinon.stub(actions.assignments.ui, 'complete').returns({type: 'Test'});
            sinon.stub(actions.assignments.ui, 'editPriority').returns({type: 'Test'});
            sinon.stub(actions.assignments.ui, 'openArchivePreview').returns({type: 'Test'});
        });

        afterEach(() => {
            restoreSinonStub(actions.assignments.ui.startWorking);
            restoreSinonStub(actions.assignments.ui.reassign);
            restoreSinonStub(actions.assignments.ui.complete);
            restoreSinonStub(actions.assignments.ui.editPriority);
            restoreSinonStub(actions.assignments.ui.openArchivePreview);
        });

        it('renders icons, labels and menu items', () => {
            assignment.priority = 1;
            assignment.assigned_to.state = 'assigned';
            const wrapper: ReactWrapper = getWrapper();
            const topTools = wrapper.find('.side-panel__top-tools');
            const audit = wrapper.find('.AssignmentPreview__audit');

            expect(topTools.find('.sd-list-item__inline-icon.icon-text').hostNodes()
                .exists()).toBe(true);

            // Renders Assignment Priority
            expect(topTools.find('.priority-label--1').exists()).toBe(true);

            // Renders Assignment State label
            expect(topTools.contains(
                <span className="label label--draft label--hollow" data-test-id="item-state-badge--assigned">
                    Assigned
                </span>
            )).toBe(true);

            const menu = new helpers.actionMenu(audit);

            expect(menu.isAvailable()).toBe(true);

            menu.expectActions([
                'Start Working',
                'Edit Planning Item',
                'Reassign',
                'Edit Priority',
                'Remove Assignment',
            ]);
        });

        it('`Start Working` executes `assignments.ui.startWorking`', () => {
            assignment.assigned_to.state = 'assigned';
            assignment.planning.g2_content_type = 'text';
            const wrapper = getWrapper();
            const menu = new helpers.actionMenu(wrapper);

            expect(menu.actionLabels()).toContain('Start Working');
            menu.invokeAction('Start Working');
            expect(actions.assignments.ui.startWorking.callCount).toBe(1);
        });

        it('`Reassign` executes `assignments.ui.reassign`', () => {
            assignment.assigned_to.state = 'assigned';
            const wrapper = getWrapper();
            const menu = new helpers.actionMenu(wrapper);

            expect(menu.actionLabels()).toContain('Reassign');
            menu.invokeAction('Reassign');
            expect(actions.assignments.ui.reassign.callCount).toBe(1);
        });

        it('`Edit Priority` executes `assignments.ui.editPriority`', () => {
            assignment.assigned_to.state = 'assigned';
            const wrapper = getWrapper();
            const menu = new helpers.actionMenu(wrapper);

            expect(menu.actionLabels()).toContain('Edit Priority');
            menu.invokeAction('Edit Priority');
            expect(actions.assignments.ui.editPriority.callCount).toBe(1);
        });

        it('`Complete Assignment` executes `assignments.ui.complete`', () => {
            assignment.assigned_to.state = 'in_progress';
            const wrapper = getWrapper();
            const menu = new helpers.actionMenu(wrapper);

            expect(menu.actionLabels()).toContain('Complete Assignment');
            menu.invokeAction('Complete Assignment');
            expect(actions.assignments.ui.complete.callCount).toBe(1);
        });

        it('`Open Coverage` executes `assignments.ui.openArchivePreview`', () => {
            assignment.item_ids = ['item1'];
            const wrapper = getWrapper();
            const menu = new helpers.actionMenu(wrapper);

            expect(menu.actionLabels()).toContain('Open Coverage');
            menu.invokeAction('Open Coverage');
            expect(actions.assignments.ui.openArchivePreview.callCount).toBe(1);
        });
    });

    it('renders Assignment preview', () => {
        const wrapper = getWrapper();

        expect(wrapper.find(AssignmentPreview).length).toBe(1);
        expect(wrapper.find(LockContainer).length).toBe(0);
    });

    it('renders planning profile only fields sourced from the planning item', () => {
        // subject and anpa_category are enabled in the planning profile but not in the coverage profile
        const wrapper = getWrapper();
        const html = wrapper.find(AssignmentPreview).html();

        expect(html).toContain('>Subjects<');
        expect(html).toContain('>ANPA Category<');
    });
});
