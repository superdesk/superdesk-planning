import React from 'react';
import PropTypes from 'prop-types';

import {get} from 'lodash';
import Icon from '../UI/Icon';


export const files = ({item}) => {
    if (get(item, 'files.length', 0) <= 0) {
        return null;
    }

    return (<Icon icon="icon-attachment" />);
};

files.propTypes = {
    item: PropTypes.shape({
        description_text: PropTypes.string,
    }).isRequired,
};
