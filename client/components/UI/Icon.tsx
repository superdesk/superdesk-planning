import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import {values} from 'lodash';
import {Icon as FrameworkIcon, Tooltip} from 'superdesk-ui-framework/react';

import {ICON_COLORS} from './constants';

/**
 * @ngdoc react
 * @name Icon
 * @description Generic Icon component with tooltip. `icon` is a sprite symbol id such as
 * `ellipsis-vertical`, or an icon-font class list such as `icon-time` or `icon-event icon--blue`
 * that renders from the SVG sprite wherever the sprite has an equivalent. A class list stays on the
 * rendered icon, because popups position themselves against it and tests and e2e selectors locate
 * icons by it; a symbol id adds no class.
 */
const Icon = ({icon, doubleSize, big, className, tooltip, color}) => {
    const iconElement = (
        <FrameworkIcon
            name={icon}
            scale={doubleSize ? '2x' : undefined}
            className={classNames(
                {
                    [icon]: icon?.startsWith('icon-'),
                    'icon--2x': doubleSize,
                    'double-size-icn': big,
                    [color]: color,
                },
                className
            )}
            ariaHidden
        />
    );

    return tooltip ? (
        <Tooltip content={tooltip}>
            {iconElement}
        </Tooltip>
    ) :
        iconElement;
};

Icon.propTypes = {
    icon: PropTypes.string,
    big: PropTypes.bool,
    doubleSize: PropTypes.bool,
    className: PropTypes.string,
    tooltip: PropTypes.string,
    color: PropTypes.oneOf(values(ICON_COLORS)),
};

Icon.defaultProps = {
    big: false,
    doubleSize: false,
};

export default Icon;
