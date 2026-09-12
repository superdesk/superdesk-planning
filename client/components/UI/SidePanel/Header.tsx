import React from 'react';
import classNames from 'classnames';

// Mirrors the `color` and `theme` props of the ui-framework's PanelHeader
type IHeaderColor = 'light' | 'darker' | 'blueGrey' | 'blueGreyDarker';

interface IProps {
    children?: React.ReactNode;
    className?: string;
    color?: IHeaderColor;
    theme?: 'light-ui' | 'dark-ui';
    'data-test-id'?: string;
}

// These backgrounds stay dark under either theme, so the subtree is flipped to dark-ui
const DARK_COLORS: Array<IHeaderColor> = ['blueGrey', 'blueGreyDarker'];

export const Header: React.FC<IProps> = ({
    children,
    className,
    color,
    theme,
    'data-test-id': testId
}) => (
    <div
        data-test-id={testId}
        data-theme={theme ?? (color != null && DARK_COLORS.includes(color) ? 'dark-ui' : undefined)}
        className={classNames(
            'side-panel__header',
            {[`side-panel__header--${color}`]: color != null},
            className
        )}
    >
        <div className="side-panel__header-inner">
            {children}
        </div>
    </div>
);
