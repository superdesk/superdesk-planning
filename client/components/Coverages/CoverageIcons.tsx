import * as React from 'react';
import moment from 'moment-timezone';
import {getCustomAvatarContent, getUserInitials} from './../../components/UserAvatar';
import {appConfig} from 'appConfig';
import {IPlanningCoverageItem, IG2ContentType, IContactItem} from '../../interfaces';
import {IUser, IDesk, Dictionary} from 'superdesk-api';
import {superdeskApi} from '../../superdeskApi';
import {
    AvatarGroup,
    ContentDivider,
    IconV2,
    getSpriteIcon,
    Avatar,
    AvatarPlaceholder,
    SimpleList,
    SimpleListItem,
    Tooltip,
} from 'superdesk-ui-framework/react';
import {IPropsAvatarPlaceholder} from 'superdesk-ui-framework/react/components/Avatar/AvatarPlaceholder';
import {IPropsAvatar} from 'superdesk-ui-framework/react/components/Avatar/Avatar';
import {trimStartExact} from 'superdesk-core/scripts/core/helpers/utils';
import {getItemWorkflowStateLabel, planningUtils} from '../../utils';
import {getVocabularyItemFieldTranslated} from '../../utils/vocabularies';
import {getUserInterfaceLanguageFromCV} from '../../utils/users';
import './coverage-icons.scss';

interface IProps {
    coverages: Array<DeepPartial<IPlanningCoverageItem>>;
    users: Array<IUser>;
    desks: Array<IDesk>;
    contentTypes: Array<IG2ContentType>;
    contacts?: Dictionary<IContactItem['_id'], IContactItem>;
    tooltipDirection?: 'top' | 'right' | 'bottom' | 'left'; // defaults to 'right'
    iconWrapper?(children: React.ReactNode): React.ReactNode;
}

export function isAvatarPlaceholder(
    item: Omit<IPropsAvatar, 'size'> | Omit<IPropsAvatarPlaceholder, 'size'>
): item is Omit<IPropsAvatarPlaceholder, 'size'> {
    return (item as any)['kind'] != null;
}

export function getAvatarForCoverage(
    coverage: DeepPartial<IPlanningCoverageItem>,
    users: Array<IUser>,
    contentTypes: Array<IG2ContentType>,
    noIcon: boolean = false,
): Omit<IPropsAvatar, 'size'> | Omit<IPropsAvatarPlaceholder, 'size'> {
    const user = users.find((u) => u._id === coverage.assigned_to?.user);
    const statusDotColor = planningUtils.getNewsCoverageStatusDotColor(coverage);

    const icon: {name: string; color: string} | undefined =
        noIcon === true || coverage.planning?.g2_content_type == null ? undefined : {
            name: trimStartExact(
                planningUtils.getCoverageIcon(
                    planningUtils.getCoverageContentType(
                        coverage,
                        contentTypes,
                    ) || coverage.planning?.g2_content_type,
                    coverage,
                ),
                'icon-',
            ),
            color: planningUtils.getCoverageIconColor(coverage),
        };

    if (user == null) {
        const placeholder: Omit<IPropsAvatar, 'size'> = {
            initials: null,
            imageUrl: null,
            displayName: 'Unassigned',
            icon: icon,
            statusDot: statusDotColor != null ? {color: statusDotColor} : null,
        };

        return placeholder;
    } else {
        const avatar: Omit<IPropsAvatar, 'size'> = {
            initials: getUserInitials(user.display_name),
            imageUrl: user.picture_url,
            displayName: user.display_name,
            icon: icon,
            customContent: getCustomAvatarContent(user),
            statusDot: statusDotColor != null ? {color: statusDotColor} : null,
        };

        return avatar;
    }
}

export class CoverageIcons extends React.PureComponent<IProps> {
    renderPopoverItem(coverage: DeepPartial<IPlanningCoverageItem>, key: number) {
        const {users, desks, contentTypes} = this.props;
        const {gettext} = superdeskApi.localization;

        const language = coverage.planning?.language ?? getUserInterfaceLanguageFromCV();
        const desk = desks.find((d) => d._id === coverage.assigned_to?.desk);
        const dateFormat = appConfig.planning.dateformat;
        const timeFormat = appConfig.planning.timeformat;

        const assignmentStr = desk ?
            gettext('Desk: {{ desk }}', {desk: desk.name}) :
            gettext('Status: Unassigned');
        let scheduledStr = coverage.planning?.scheduled != null && dateFormat && timeFormat ?
            moment(coverage.planning.scheduled).format(dateFormat + ' ' + timeFormat) :
            null;

        if (coverage._time_to_be_confirmed) {
            scheduledStr = moment(coverage.planning.scheduled).format(dateFormat + ` @ ${gettext('TBC')}`);
        }

        const slugline = coverage.planning?.slugline ?? '';
        const contentType = getVocabularyItemFieldTranslated(
            contentTypes.find((type) => type.qcode === coverage.planning?.g2_content_type),
            'name',
            language,
        );
        const maybeAvatar = getAvatarForCoverage(coverage, users, contentTypes, true);
        const state = getItemWorkflowStateLabel(coverage.assigned_to);

        const iconTooltipInfo: Array<string> = [
            gettext('Type: {{ type }}', {type: contentType}),
        ];

        if (desk != null) {
            iconTooltipInfo.push(gettext('Status: {{ state }}', {state: state.label}));
        }

        const iconName = planningUtils.getCoverageIcon(
            planningUtils.getCoverageContentType(coverage, contentTypes) || coverage.planning?.g2_content_type,
            coverage,
        );

        return (
            <SimpleListItem key={key} gap="large">
                <Tooltip
                    content={() => (
                        <span className="d-flex flex-col">
                            {iconTooltipInfo.map((line) => <span key={line}>{line}</span>)}
                        </span>
                    )}
                >
                    {({attributes}) => (
                        <span {...attributes} className="d-flex flex-shrink-0">
                            <IconV2
                                name={getSpriteIcon(iconName) ?? trimStartExact(iconName, 'icon-')}
                                size="medium"
                                color={planningUtils.getCoverageIconColor(coverage)}
                            />
                        </span>
                    )}
                </Tooltip>

                <div className="d-flex flex-col flex-grow text-sm">
                    <span className="text-color-muted">
                        {gettext('Due:')} <span className="font-medium text-color-default">{scheduledStr}</span>
                    </span>

                    {(coverage.scheduled_updates ?? []).map((update, i) => (
                        update.planning?.scheduled == null ? null : (
                            <span key={i} className="text-color-muted">
                                {gettext('Update Due:')}
                                {' '}
                                <span className="font-medium text-color-default">
                                    {dateFormat && timeFormat ?
                                        moment(update.planning.scheduled).format(dateFormat + ' ' + timeFormat) :
                                        null}
                                </span>
                            </span>
                        )
                    ))}

                    <div className="d-flex items-center">
                        <span>{assignmentStr}</span>

                        {!slugline ? null : (
                            <>
                                <ContentDivider margin="x-small" orientation="vertical" type="dashed" />
                                <span className="sd-text__slugline">{slugline}</span>
                            </>
                        )}
                    </div>
                </div>

                <span className="flex-shrink-0">
                    {isAvatarPlaceholder(maybeAvatar) ? (
                        <AvatarPlaceholder {...maybeAvatar} size="medium" />
                    ) : (
                        <Avatar {...maybeAvatar} size="medium" />
                    )}
                </span>
            </SimpleListItem>
        );
    }

    render() {
        const {coverages, users} = this.props;

        return (
            <div data-test-id="coverage-icons">
                {coverages.length > 0 && (
                    <AvatarGroup
                        size="small"
                        items={coverages.map(
                            (coverage) => getAvatarForCoverage(coverage, users, this.props.contentTypes),
                        )}
                        popoverTrigger="group"
                        popoverPlacement="auto-end"
                        popoverContent={() => (
                            <div className="coverages-popup">
                                <SimpleList
                                    density="comfortable"
                                    border
                                    borderTop={false}
                                    borderBottom={false}
                                    paddingBottom={false}
                                >
                                    {coverages.map((coverage, i) => this.renderPopoverItem(coverage, i))}
                                </SimpleList>
                            </div>
                        )}
                    />
                )}
            </div>
        );
    }
}
