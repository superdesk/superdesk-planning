import React from 'react';
import PropTypes from 'prop-types';
import {IconV2} from 'superdesk-ui-framework/react';

/**
 * @ngdoc react
 * @name PanelInfo
 * @description Information displayed in the middle of a panel
 */
const PanelInfo = ({heading, description, showIcon}) => (
    <div className="panel-info">
        {showIcon && (
            <div className="panel-info__icon text-color-subdued">
                <IconV2 name="calendar-off" size="x-large" />
            </div>
        )}
        {heading &&
            <h3 className="panel-info__heading">{heading}</h3>
        }
        {description &&
            <p className="panel-info__description">{description}</p>
        }
    </div>
);

PanelInfo.propTypes = {
    heading: PropTypes.string,
    description: PropTypes.string,
    showIcon: PropTypes.bool,
};

PanelInfo.defaultProps = {
    showIcon: true,
};

export default PanelInfo;
