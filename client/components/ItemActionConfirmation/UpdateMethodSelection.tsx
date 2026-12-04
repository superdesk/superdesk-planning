import React from 'react';
import PropTypes from 'prop-types';
import {Alert} from 'superdesk-ui-framework/react';
import './style.scss';
import {EventUpdateMethodInput} from '../Events';
import {RelatedEvents, RelatedPlannings} from '../index';
import {gettext} from '../../utils';

export const UpdateMethodSelection = ({
    field,
    value,
    onChange,
    showMethodSelection,
    updateMethodLabel,
    relatedPlannings,
    relatedEvents,
    action,
    showSpace,
    originalEvent,
    readOnly,
    eventsInUse,
}) => (
    <div>
        { showMethodSelection && (
            <div className="MethodSelect">
                <p><strong>{gettext('This event is a recurring event!')}</strong></p>
                <EventUpdateMethodInput
                    field={field}
                    value={value}
                    onChange={onChange}
                    disabled={readOnly}
                    label={updateMethodLabel}
                />
            </div>
        )}

        { relatedPlannings.length > 0 && (
            <Alert style="hollow" type="alert" margin="none" className="sd-alert--flex-direction">
                <strong>{gettext('This will also {{action}} the following planning items', {action})}</strong>
                <RelatedPlannings
                    plannings={relatedPlannings}
                    openPlanningItem={true}
                    short={true}
                />
            </Alert>
        )}

        { relatedEvents.length > 0 && (
            <Alert style="hollow" type="alert" margin="none" className="sd-alert--flex-direction">
                <strong>{gettext('This will also {{action}} the following events', {action})}</strong>
                <RelatedEvents
                    events={relatedEvents}
                    originalEvent={originalEvent}
                />
            </Alert>
        )}

        { showSpace && showMethodSelection && relatedPlannings.length === 0 && relatedEvents.length === 0 && (
            <div className="spacing" />
        )}
    </div>
);

UpdateMethodSelection.defaultProps = {
    relatedPlannings: [],
    relatedEvents: [],
    action: 'affect',
    showSpace: true,
    readOnly: false,
};

UpdateMethodSelection.propTypes = {
    field: PropTypes.string,
    value: PropTypes.object,
    onChange: PropTypes.func,
    showMethodSelection: PropTypes.bool,
    updateMethodLabel: PropTypes.string,
    relatedPlannings: PropTypes.array,
    relatedEvents: PropTypes.array,
    action: PropTypes.string,
    showSpace: PropTypes.bool,
    readOnly: PropTypes.bool,
    originalEvent: PropTypes.object,
    eventsInUse: PropTypes.array,
};
