import React from 'react';
import {Row, LineInput, TextArea, Label} from './';
import {IconButton} from '../';
import {gettext} from '../utils';
import {get, isArrayLikeObject} from 'lodash';
import './style.scss';
import {IFile} from '../../../interfaces';
import {KEYCODES} from '../../../constants';
import {DropZone, IconV2} from 'superdesk-ui-framework/react';

interface IProps {
    field: string;
    label?: string;
    value: Array<IFile> | IFile; // TODO: Check this type
    readOnly?: boolean;
    noMargin?: boolean; // defaults to true
    files: Array<IFile>;
    hideInput?: boolean;
    formats?: string;

    createLink(file: IFile): string;
    onAddFiles(fileList: FileList | Array<File>): void;
    onRemoveFile(file: IFile): void;
    onFocus?(): void;
}

/**
 * @ngdoc react
 * @name FileInput
 * @description Component to sattach files as input
 */
export class FileInput extends React.PureComponent<IProps> {
    dom: {
        container: React.RefObject<HTMLDivElement>;
    };

    constructor(props) {
        super(props);
        this.dom = {
            container: React.createRef(),
        };
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleOnFocus = this.handleOnFocus.bind(this);
        this.onAdd = this.onAdd.bind(this);
        this.onDrop = this.onDrop.bind(this);
        this.getComponent = this.getComponent.bind(this);
        this.onRemove = this.onRemove.bind(this);
    }

    getFileInput(): HTMLInputElement | null {
        return this.dom.container.current?.querySelector('input[type="file"]') ?? null;
    }

    handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        const fileInput = this.getFileInput();

        if (event.keyCode === KEYCODES.ENTER && fileInput != null && event.target === fileInput) {
            event.preventDefault();
            fileInput.click();
        }
    }

    handleOnFocus() {
        if (this.props.onFocus) {
            this.props.onFocus();
        }
    }

    onDrop(event: DragEvent) {
        this.handleOnFocus();
        if (event.dataTransfer != null) {
            this.onAdd(event.dataTransfer.files);
        }
    }

    onAdd(fileList: FileList | Array<File>) {
        this.props.onAddFiles(fileList);
    }

    onRemove(index) {
        this.handleOnFocus();
        this.props.onRemoveFile(this.props.files[this.props.value[index]]);
    }

    getComponent(val, index = 0) {
        const {readOnly, onFocus, field, createLink, noMargin = true} = this.props;

        return readOnly ? (
            <Row key={index} noPadding>
                {get(val, 'media') && (
                    <LineInput noMargin={noMargin}>
                        <a
                            href={createLink(val)}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {val.media.name}&nbsp;
                        ({Math.round(val.media.length / 1024)}kB)
                        </a>
                    </LineInput>
                )}
            </Row>
        ) : (
            <Row className="file-input" key={index} noPadding>
                {get(val, 'media') && (
                    <LineInput>
                        <a
                            tabIndex={0}
                            className="icn-btn sd-line-input__icon-right"
                            aria-label={gettext('Remove')}
                            onClick={this.onRemove.bind(null, index)}
                        >
                            <IconV2 name="trash-2" />
                        </a>
                        <a
                            className="file-input__file"
                            href={createLink(val)}
                            onFocus={onFocus}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {val.media.name}&nbsp;
                            ({Math.round(val.media.length / 1024)}kB)
                        </a>
                    </LineInput>
                ) ||
                (
                    <LineInput readOnly={readOnly} noMargin={noMargin}>
                        <TextArea
                            className="file-input__file"
                            field={field}
                            value={get(val, 'name')}
                            readOnly={true}
                            paddingRight60={true}
                            autoFocus
                            tabIndex={0}
                            multiLine={false}
                            onFocus={onFocus}
                        />

                        <span className="sd-line-input__icon-bottom-right">
                            <IconButton
                                onClick={this.onRemove.bind(null, index)}
                                tabIndex={0}
                                icon="icon-trash"
                                enterKeyIsClick={true}
                                aria-label={gettext('Remove')}
                            />
                        </span>
                    </LineInput>
                )}
            </Row>
        );
    }

    getFileItems() {
        const {value, files} = this.props;

        if (!value) {
            return null;
        }

        const objectValues = (Array.isArray(value) ? value : [value]).map((v) =>
            (isArrayLikeObject(v) ? v[0] : files[v]));

        return objectValues.map((val, index) => this.getComponent(val, index));
    }

    focus() {
        this.getFileInput()?.focus();
    }

    render() {
        const {readOnly, hideInput, label, formats} = this.props;

        return (
            <Row>
                <Label text={label} />
                {this.getFileItems()}
                {!hideInput && !readOnly && (
                    <div
                        ref={this.dom.container}
                        onFocus={this.handleOnFocus}
                        onKeyDown={this.handleKeyDown}
                    >
                        <DropZone
                            icon
                            iconSmall
                            text={gettext('Drag files here or') + ' ' + gettext('browse')}
                            fileAccept={formats}
                            canDrop={(event) => event.dataTransfer?.types.includes('Files') === true}
                            onDrop={this.onDrop}
                            onFileSelect={this.onAdd}
                        />
                    </div>
                )}
            </Row>
        );
    }
}
