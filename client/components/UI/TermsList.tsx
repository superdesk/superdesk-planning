import React from 'react';
import {getVocabularyItemFieldTranslated} from '../../utils/vocabularies';
import {superdeskApi} from '../../superdeskApi';
import Icon from './Icon';

type Term = {[key: string]: any};

interface IProps {
    terms?: Array<Term>;
    displayField?: string;
    onClick?(index: number, term: Term): void;
    readOnly?: boolean;
    language?: string;
}

export default class TermsList extends React.PureComponent<IProps> {
    render() {
        const {
            terms,
            displayField = 'name',
            onClick,
            readOnly = false,
            language,
        } = this.props;

        if (!terms?.length) {
            return null;
        }

        const {gettext} = superdeskApi.localization;
        const classes = readOnly ?
            'terms-list terms-list--disabled' :
            'terms-list';
        const clickEnabled = !readOnly && onClick != null;

        return (
            <div className={classes}>
                <ul>
                    {terms.map((term, index) => (
                        <li
                            key={index}
                            onClick={clickEnabled ?
                                () => onClick(index, term) :
                                null
                            }
                        >
                            {getVocabularyItemFieldTranslated(term, displayField, language) || term}
                            {!clickEnabled ? null : (
                                <span className="d-contents" role="button" aria-label={gettext('Remove')}>
                                    <Icon icon="icon-close-small" />
                                </span>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        );
    }
}
