import React from 'react';
import {mount} from 'enzyme';
import {noop} from 'lodash';

import '../../../utils/testUtils';
import {users, desks} from '../../../utils/testData';
import {PlanningHistory} from '../PlanningHistory';

describe('<PlanningHistory />', () => {
    const edited = {
        _id: 'h1',
        item_id: 'p1',
        item_type: 'planning',
        operation: 'edited',
        _created: '2026-07-16T09:39:57+0000',
        user_id: 'ident1',
        update: {slugline: 'budget'},
    };

    const getWrapper = (historyItems) => mount(
        <PlanningHistory
            historyItems={historyItems}
            users={users}
            desks={desks}
            agendas={[]}
            contentTypes={[]}
            openItemPreview={noop}
        />
    );

    it('says when an AI agent edited the planning item', () => {
        const wrapper = getWrapper([{
            ...edited,
            ai: {kind: 'agent_edit', source: 'mcp', agent: 'superdesk-mcp', tool: 'update_planning_item'},
        }]);

        expect(wrapper.find('.history-list__ai').text())
            .toBe('AI: update_planning_item · via MCP');
    });

    it('says nothing about AI for an edit made by a person', () => {
        expect(getWrapper([edited]).find('.history-list__ai').length).toBe(0);
    });
});
