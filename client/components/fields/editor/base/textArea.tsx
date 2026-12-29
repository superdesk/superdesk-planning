import * as React from 'react';
import {debounce, get} from 'lodash';

import {IEditorFieldProps, IProfileSchemaTypeString} from '../../../../interfaces';

import {Row, TextAreaInput} from '../../../UI/Form';

interface IProps extends IEditorFieldProps {
    maxLength?: number;
    schema?: IProfileSchemaTypeString;
    multiLine?: boolean;
    autoHeight?: boolean;
    rows?: number;
    labelIcon?: string;
    noPadding?: boolean;
}

interface IState {
    value: string;
    userHasModified: boolean;
}

export class EditorFieldTextArea extends React.PureComponent<IProps, IState> {
    node: React.RefObject<HTMLDivElement>;

    constructor(props) {
        super(props);

        this.node = React.createRef();

        this.state = {
            value: get(props.item, props.field, props.defaultValue || ''),
            userHasModified: false,
        };

        this.onChange = this.onChange.bind(this);
        this.propsOnChange = debounce(
            this.propsOnChange.bind(this),
            props.debounce ?? 0,
            {maxWait: 1000},
        );
    }

    /**
     * Picks up a value that arrives after mount (like with 'add-to-planning')
     * unless the user has already typed into the field.
     */
    static getDerivedStateFromProps(nextProps: IProps, prevState: IState): Partial<IState> | null {
        const nextValue = get(nextProps.item, nextProps.field, nextProps.defaultValue || '');

        if (nextValue !== prevState.value && !prevState.userHasModified) {
            return {value: nextValue};
        }

        return null;
    }

    componentDidUpdate = (prevProps: Readonly<IProps>): void => {
        if (prevProps.item?._id !== this.props.item?._id) {
            this.setState({userHasModified: false});
        }

        // Honor an external clear (e.g. the "Clear" button) when the prop transitions to empty
        const prevValue = get(prevProps.item, prevProps.field, prevProps.defaultValue || '');
        const nextValue = get(this.props.item, this.props.field, this.props.defaultValue || '');

        if (prevValue !== nextValue && !nextValue && this.state.value !== '') {
            this.setState({value: '', userHasModified: false});
        }
    }

    focus() {
        if (this.node.current != null) {
            this.node.current.getElementsByTagName('textarea')[0]?.focus();
        }
    }

    onChange(field: string, value: string) {
        this.setState({value: value, userHasModified: true}, () => {
            this.propsOnChange(this.state.value);
        });
    }

    propsOnChange(value: string) {
        this.props.onChange(this.props.field, value);
    }

    render() {
        const field = this.props.field;
        const value = this.state.value;
        const error = get(this.props.errors ?? {}, field);

        return (
            <Row
                testId={this.props.testId}
                refNode={this.node}
                noPadding={this.props.noPadding}
            >
                <TextAreaInput
                    {...this.props}
                    readOnly={this.props.disabled}
                    value={value}
                    required={this.props.required ?? this.props.schema?.required}
                    maxLength={this.props.maxLength ?? this.props.schema?.maxlength}
                    invalid={this.props.invalid ?? (error != null && this.props.showErrors)}
                    noMargin={true}
                    onChange={this.onChange}
                />
            </Row>
        );
    }
}
