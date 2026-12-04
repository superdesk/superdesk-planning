import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import './style.scss';
import Icon from '../Icon';

/**
 * @ngdoc react
 * @name Label
 * @description Form label component
 */
export const Label = ({text, row, invalid, noMinWidth, padding, marginLeft, icon, htmlFor}) => (
    !text ? null : (
        <label
            className={classNames({
                'sd-line-input__label': !row,
                'form-label': row,
                'form-label--invalid': row && invalid,
                'form-label--no-min-width': noMinWidth,
                'form-label--padding': padding,
                'form-label--left-margin': marginLeft,
            })}
            htmlFor={htmlFor}
        >
            {icon && <Icon icon={icon} />}
            {text}
        </label>
    )
);

Label.propTypes = {
    text: PropTypes.string,
    row: PropTypes.bool,
    invalid: PropTypes.bool,
    noMinWidth: PropTypes.bool,
    padding: PropTypes.bool,
    marginLeft: PropTypes.bool,
    icon: PropTypes.string,
    htmlFor: PropTypes.string,
};

Label.defaultProps = {
    row: false,
    invalid: false,
};
