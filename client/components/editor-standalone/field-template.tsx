import React from 'react';
import {Spacer, SpacerBlock} from 'superdesk-ui-framework/react';
import {IEditor3Config, IPropsAuthoringFieldTemplate} from 'superdesk-api';

const requiredIndicator = (
    <span style={{color: 'var(--color-alert-text)', fontSize: '1.1rem'}}>*</span>
);

export class FieldTemplate extends React.PureComponent<IPropsAuthoringFieldTemplate> {
    render() {
        const {field, input, validationError, miniToolbar} = this.props;
        const compactMode = miniToolbar == null || (field.fieldConfig as IEditor3Config).compact;


        const labelJsx = (() => {
            if (field.id === 'dates') {
                return null;
            }

            if (compactMode) {
                return (
                    <div
                        style={{
                            color: 'var(--color-text-muted)',
                            fontSize: '1.1rem',
                            textTransform: 'uppercase',
                            fontWeight: 500,
                            letterSpacing: 0.08,
                        }}
                    >
                        <Spacer h gap="4" justifyContent="start" noWrap>
                            {field.name}
                            {field.fieldConfig.required && requiredIndicator}
                        </Spacer>
                    </div>
                );
            } else {
                return (
                    <Spacer h gap="4" justifyContent="space-between" noWrap>
                        <Spacer h gap="4" justifyContent="start" noWrap>
                            <div
                                style={{
                                    fontSize: '1.6rem',
                                    fontWeight: 'bold',
                                    color: 'var(--color-text-default)',
                                }}
                            >
                                {field.name}
                            </div>
                            {field.fieldConfig.required && requiredIndicator}
                        </Spacer>

                        <div>
                            {miniToolbar}
                        </div>
                    </Spacer>
                );
            }
        })();

        if (compactMode) {
            return (
                <div>
                    {labelJsx}

                    {input != null && input}

                    {validationError != null && (
                        <>
                            <SpacerBlock v gap="4" />

                            <div style={{color: 'var(--color-alert-text)'}}>
                                {validationError}
                            </div>
                        </>
                    )}
                </div>
            );
        } else {
            return (
                <div>
                    {labelJsx}
                    {miniToolbar != null && <SpacerBlock v gap="16" />}
                    {validationError != null && (
                        <>
                            <SpacerBlock v gap="4" />

                            <div style={{color: 'var(--color-alert-text)'}}>
                                {validationError}
                            </div>

                            <SpacerBlock v gap="4" />
                        </>
                    )}

                    {input != null && input}
                </div>
            );
        }
    }
}
