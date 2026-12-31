import { ComponentType, useState } from 'react';

import {
  BellIcon,
  Button,
  ButtonVariations,
  Loading,
  LoadingSizes,
  MailIcon,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled, { useTheme } from 'styled-components';
import useSWR from 'swr';

import {
  CategorySettings,
  ChannelState,
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationCategory,
  NotificationChannel,
  NotificationSettings as Settings,
  updateNotificationSetting,
} from '../../../api/notificationSettings';
import { environment } from '../../../environment';
import useNotificationStore from '../../../features/stores/notification';
import { withChannelEnabled } from '../../../helpers/notificationSettings';
import Note from '../../atoms/Note';
import ChannelSwitch from './ChannelSwitch';

type IconProps = { label: string; width?: string; height?: string };

const CHANNELS: {
  channel: NotificationChannel;
  Icon: ComponentType<IconProps>;
}[] = [
  { channel: 'push', Icon: BellIcon },
  { channel: 'email', Icon: MailIcon },
];

const SEPARATE_SWITCHES: {
  category: NotificationCategory;
  channel: NotificationChannel;
}[] = [
  { category: 'messages', channel: 'in_app' },
  { category: 'matching', channel: 'sms' },
];

const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  'messages',
  'calls',
  'matching',
];

const EMAIL_CATEGORIES: NotificationCategory[] = [
  'journeys',
  'community',
  'newsletter',
  'account',
];

export const GROUPS: {
  heading: string;
  categories: NotificationCategory[];
}[] = [
  { heading: 'notifications', categories: NOTIFICATION_CATEGORIES },
  { heading: 'emails', categories: EMAIL_CATEGORIES },
];

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xsmall};
  max-width: 720px;
`;

const Row = styled.div<{ $columns: number }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) repeat(
      ${({ $columns }) => $columns},
      84px
    );
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xsmall} 0;
`;

const HeaderRow = styled(Row)`
  padding: ${({ theme }) => theme.spacing.medium} 0
    ${({ theme }) => theme.spacing.xxsmall};
`;

const ChannelHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  color: ${({ theme }) => theme.color.text.link};
`;

const Cell = styled.div`
  display: flex;
  justify-content: flex-end;
`;

const LastColumnCell = styled(Cell)`
  grid-column: -2;
`;

const SpanToLastColumn = styled.div`
  grid-column: 1 / -2;
`;

const SettingText = styled.div`
  display: flex;
  flex-direction: column;
  padding-right: ${({ theme }) => theme.spacing.small};
`;

const Muted = styled(Text)`
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const Eyebrow = styled(Text)`
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const GroupHeading = styled(Eyebrow)`
  padding: ${({ theme }) => theme.spacing.medium} 0
    ${({ theme }) => theme.spacing.xxsmall};
`;

export function GroupTitle({ heading }: { heading: string }) {
  const { t } = useTranslation();

  return (
    <GroupHeading type={TextTypes.Body7} bold>
      {t(`notification_settings.group.${heading}`)}
    </GroupHeading>
  );
}

export function SettingDetails({ labelKey }: { labelKey: string }) {
  const { t } = useTranslation();

  return (
    <SettingText>
      <Text bold>{t(`${labelKey}.title`)}</Text>
      <Muted type={TextTypes.Body6}>{t(`${labelKey}.description`)}</Muted>
    </SettingText>
  );
}

type ChangeHandler = (
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean,
) => void;

type ChannelsByCategory = Partial<
  Record<NotificationCategory, CategorySettings['channels']>
>;

function Matrix({
  channelsByCategory,
  onChange,
}: {
  channelsByCategory: ChannelsByCategory;
  onChange: ChangeHandler;
}) {
  const { t } = useTranslation();

  return (
    <div>
      <HeaderRow $columns={CHANNELS.length}>
        <Eyebrow type={TextTypes.Body7} bold>
          {t('notification_settings.group.notifications')}
        </Eyebrow>
        {CHANNELS.map(({ channel, Icon }) => (
          <ChannelHeading key={channel}>
            <Icon label="" width="16" height="16" />
            <Text type={TextTypes.Body6} bold color="inherit">
              {t(`notification_settings.channel.${channel}`)}
            </Text>
          </ChannelHeading>
        ))}
      </HeaderRow>
      {NOTIFICATION_CATEGORIES.filter(
        category => channelsByCategory[category],
      ).map(category => (
        <Row key={category} $columns={CHANNELS.length}>
          <SettingDetails
            labelKey={`notification_settings.category.${category}`}
          />
          {CHANNELS.map(({ channel }) => (
            <Cell key={channel}>
              <ChannelSwitch
                category={category}
                channel={channel}
                state={channelsByCategory[category]?.[channel]}
                onChange={onChange}
              />
            </Cell>
          ))}
        </Row>
      ))}
    </div>
  );
}

function SingleSwitchRow({
  labelKey,
  category,
  channel,
  state,
  onChange,
}: {
  labelKey: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  state?: ChannelState;
  onChange: ChangeHandler;
}) {
  return (
    <Row $columns={CHANNELS.length}>
      <SpanToLastColumn>
        <SettingDetails labelKey={labelKey} />
      </SpanToLastColumn>
      <LastColumnCell>
        <ChannelSwitch
          category={category}
          channel={channel}
          state={state}
          onChange={onChange}
        />
      </LastColumnCell>
    </Row>
  );
}

function PushPermissionNotice() {
  const { t } = useTranslation();
  const theme = useTheme();
  const {
    deviceSupported,
    devicePermissionGranted,
    canAskAgain,
    requestPermission,
    openNotificationSettings,
  } = useNotificationStore();

  if (!deviceSupported || devicePermissionGranted) return null;

  const platform = environment.isNative ? '_native' : '';

  return (
    <Note center={false}>
      {t(
        canAskAgain
          ? `notification_settings.push_not_allowed${platform}`
          : `notification_settings.push_blocked${platform}`,
      )}{' '}
      {canAskAgain && (
        <Button
          color={theme.color.text.link}
          variation={ButtonVariations.Inline}
          onClick={requestPermission}
        >
          {t('notification_settings.allow_push')}
        </Button>
      )}
      {!canAskAgain && environment.isNative && (
        <Button
          color={theme.color.text.link}
          variation={ButtonVariations.Inline}
          onClick={openNotificationSettings}
        >
          {t('notification_settings.open_device_settings')}
        </Button>
      )}
    </Note>
  );
}

function NotificationSettings() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [saveFailed, setSaveFailed] = useState(false);
  const {
    data: settings,
    error,
    mutate,
  } = useSWR<Settings>(NOTIFICATION_SETTINGS_ENDPOINT);

  if (!settings && error)
    return (
      <Note center={false}>
        {t('notification_settings.load_failed')}{' '}
        <Button
          color={theme.color.text.link}
          variation={ButtonVariations.Inline}
          onClick={() => mutate()}
        >
          {t('notification_settings.retry')}
        </Button>
      </Note>
    );
  if (!settings) return <Loading size={LoadingSizes.Medium} />;

  const channelsByCategory: ChannelsByCategory = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels]),
  );
  const separateSwitches = SEPARATE_SWITCHES.filter(({ category, channel }) => {
    const state = channelsByCategory[category]?.[channel];
    return state && state !== 'unavailable';
  });
  const emailCategories = EMAIL_CATEGORIES.filter(
    category => channelsByCategory[category]?.email,
  );

  const onChange: ChangeHandler = (category, channel, enabled) => {
    setSaveFailed(false);
    mutate(updateNotificationSetting(category, channel, enabled), {
      optimisticData: (_committed, displayed) =>
        withChannelEnabled(displayed ?? settings, category, channel, enabled),
      rollbackOnError: true,
      revalidate: false,
    }).catch(() => {
      setSaveFailed(true);
      mutate();
    });
  };

  return (
    <Wrapper>
      <PushPermissionNotice />
      <Note center={false}>{t('notification_settings.while_active')}</Note>
      {saveFailed && (
        <Note center={false}>{t('notification_settings.save_failed')}</Note>
      )}
      <div>
        {separateSwitches.map(({ category, channel }) => (
          <SingleSwitchRow
            key={channel}
            labelKey={`notification_settings.switch.${channel}`}
            category={category}
            channel={channel}
            state={channelsByCategory[category]?.[channel]}
            onChange={onChange}
          />
        ))}
      </div>
      <Matrix channelsByCategory={channelsByCategory} onChange={onChange} />
      <div>
        <GroupTitle heading="emails" />
        {emailCategories.map(category => (
          <SingleSwitchRow
            key={category}
            labelKey={`notification_settings.category.${category}`}
            category={category}
            channel="email"
            state={channelsByCategory[category]?.email}
            onChange={onChange}
          />
        ))}
      </div>
    </Wrapper>
  );
}

export default NotificationSettings;
