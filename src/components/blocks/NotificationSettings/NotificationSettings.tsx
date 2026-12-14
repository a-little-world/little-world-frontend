import { ComponentType, useState } from 'react';

import {
  BellIcon,
  Button,
  ButtonAppearance,
  ButtonSizes,
  ButtonVariations,
  Card,
  DashboardIcon,
  InfoIcon,
  Link,
  Loading,
  LoadingSizes,
  MailIcon,
  MobileIcon,
  Popover,
  PopoverSizes,
  StatusMessage,
  StatusTypes,
  Tag,
  TagSizes,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled, { css, useTheme } from 'styled-components';
import useSWR from 'swr';

import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationCategory,
  NotificationChannel,
  NotificationSettings as Settings,
  updateNotificationSetting,
} from '../../../api/notificationSettings';
import useNotificationStore from '../../../features/stores/notification';
import { getAppLinkProps } from '../../../helpers/links';
import {
  hasUnavailableSms,
  withChannelEnabled,
} from '../../../helpers/notificationSettings';
import useIsBelowBreakpoint from '../../../hooks/useIsBelowBreakpoint';
import { getAppRoute, RANDOM_CALLS_ROUTE } from '../../../router/routes';
import ChannelSwitch from './ChannelSwitch';

type IconProps = { label: string; width?: string; height?: string };

const CHANNELS: {
  channel: NotificationChannel;
  Icon: ComponentType<IconProps>;
}[] = [
  { channel: 'in_app', Icon: DashboardIcon },
  { channel: 'push', Icon: BellIcon },
  { channel: 'email', Icon: MailIcon },
  { channel: 'sms', Icon: MobileIcon },
];

const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  'onboarding',
  'messages',
  'calls',
  'matching',
  'random_call_reminder',
];

const EMAIL_CATEGORIES: NotificationCategory[] = [
  'journeys',
  'community',
  'newsletter',
  'account',
];

export const GROUPS: {
  heading?: string;
  categories: NotificationCategory[];
}[] = [
  { categories: NOTIFICATION_CATEGORIES },
  { heading: 'emails', categories: EMAIL_CATEGORIES },
];

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xsmall};
  max-width: 720px;
`;

const Notice = styled(StatusMessage)`
  justify-content: flex-start;
  text-align: left;

  button {
    margin-top: ${({ theme }) => theme.spacing.xxsmall};
  }
`;

const InfoLine = styled.span`
  display: list-item;
  margin-left: ${({ theme }) => theme.spacing.small};
`;

const Row = styled.div<{ $columns: number }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) repeat(
      ${({ $columns }) => $columns},
      84px
    );
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xsmall} 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.border.subtle};
`;

const HeaderRow = styled(Row)`
  margin-top: ${({ theme }) => theme.spacing.small};
  border-bottom-width: 2px;
`;

const ChannelHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  color: ${({ theme }) => theme.color.text.link};
`;

export const EmailRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.medium};
  padding: ${({ theme }) => theme.spacing.small} 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.border.subtle};

  > :first-child {
    flex: 1;
  }
`;

const Cell = styled.div`
  display: flex;
  justify-content: center;
`;

const CategoryText = styled.div<{ $disabled?: boolean }>`
  display: flex;
  flex-direction: column;
  padding-right: ${({ theme }) => theme.spacing.small};

  ${({ $disabled, theme }) =>
    $disabled &&
    css`
      color: ${theme.color.text.disabled};
    `}
`;

const CategoryTitle = styled.span`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
`;

const Muted = styled(Text)`
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const GroupHeading = styled.div`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.spacing.xsmall};
  padding: ${({ theme }) => theme.spacing.medium} 0
    ${({ theme }) => theme.spacing.xxsmall};
  border-bottom: 1px solid ${({ theme }) => theme.color.border.subtle};
`;

const Eyebrow = styled(Text)`
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const CategoryCard = styled(Card)<{ $disabled?: boolean }>`
  padding: ${({ theme }) => theme.spacing.small};
  gap: 0;

  ${({ $disabled, theme }) =>
    $disabled &&
    css`
      background: ${theme.color.surface.secondary};
      box-shadow: none;
    `}
`;

const ChannelRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  min-height: 48px;
  border-top: 1px solid ${({ theme }) => theme.color.border.subtle};
  margin-top: ${({ theme }) => theme.spacing.xxsmall};
  color: ${({ theme }) => theme.color.text.link};
`;

const ChannelLabel = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  color: ${({ theme }) => theme.color.text.primary};
`;

export function GroupTitle({ heading }: { heading: string }) {
  const { t } = useTranslation();

  return (
    <GroupHeading>
      <Eyebrow type={TextTypes.Body7} bold>
        {t(`notification_settings.group.${heading}`)}
      </Eyebrow>
    </GroupHeading>
  );
}

export function CategoryDetails({
  category,
}: {
  category: NotificationCategory;
}) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <CategoryText>
      <CategoryTitle>
        <Text bold>
          {t(`notification_settings.category.${category}.title`)}
        </Text>
        {category === 'account' && (
          <Tag size={TagSizes.small} color={theme.color.text.highlight}>
            {t('notification_settings.always_on')}
          </Tag>
        )}
      </CategoryTitle>
      <Muted type={TextTypes.Body6}>
        {t(`notification_settings.category.${category}.description`)}
      </Muted>
    </CategoryText>
  );
}

function RandomCallReminders() {
  const { t } = useTranslation();

  return (
    <CategoryText $disabled>
      <CategoryTitle>
        <Text bold color="inherit">
          {t('notification_settings.category.random_call_reminder.title')}
        </Text>
        <Popover
          asTooltip
          width={PopoverSizes.Medium}
          trigger={
            <Button
              variation={ButtonVariations.Icon}
              aria-label={t('notification_settings.random_call_reminder_info')}
            >
              <InfoIcon label="" width="16" height="16" />
            </Button>
          }
        >
          <Text type={TextTypes.Body6}>
            {t('notification_settings.random_call_reminder_info')}
          </Text>
          <Link {...getAppLinkProps(getAppRoute(RANDOM_CALLS_ROUTE))}>
            {t('notification_settings.random_call_reminder_link')}
          </Link>
        </Popover>
      </CategoryTitle>
      <Text type={TextTypes.Body6} color="inherit">
        {t('notification_settings.category.random_call_reminder.description')}
      </Text>
    </CategoryText>
  );
}

type ChangeHandler = (
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean,
) => void;

function Matrix({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: ChangeHandler;
}) {
  const { t } = useTranslation();
  const byCategory = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels]),
  );
  const isShown = (category: NotificationCategory) =>
    category === 'random_call_reminder' || Boolean(byCategory[category]);

  return (
    <div>
      <HeaderRow $columns={CHANNELS.length}>
        <Muted type={TextTypes.Body6}>
          {t('notification_settings.what_we_tell_you')}
        </Muted>
        {CHANNELS.map(({ channel, Icon }) => (
          <ChannelHeading key={channel}>
            <Icon label="" width="16" height="16" />
            <Text type={TextTypes.Body6} bold color="inherit">
              {t(`notification_settings.channel.${channel}`)}
            </Text>
          </ChannelHeading>
        ))}
      </HeaderRow>
      {NOTIFICATION_CATEGORIES.filter(isShown).map(category =>
        category === 'random_call_reminder' ? (
          <Row key={category} $columns={CHANNELS.length}>
            <RandomCallReminders />
          </Row>
        ) : (
          <Row key={category} $columns={CHANNELS.length}>
            <CategoryDetails category={category} />
            {CHANNELS.map(({ channel }) => (
              <Cell key={channel}>
                <ChannelSwitch
                  category={category}
                  channel={channel}
                  state={byCategory[category]?.[channel]}
                  onChange={onChange}
                />
              </Cell>
            ))}
          </Row>
        ),
      )}
    </div>
  );
}

function Cards({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: ChangeHandler;
}) {
  const { t } = useTranslation();
  const byCategory = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels]),
  );
  const isShown = (category: NotificationCategory) =>
    category === 'random_call_reminder' || Boolean(byCategory[category]);

  return (
    <>
      {NOTIFICATION_CATEGORIES.filter(isShown).map(category =>
        category === 'random_call_reminder' ? (
          <CategoryCard key={category} $disabled>
            <RandomCallReminders />
          </CategoryCard>
        ) : (
          <CategoryCard key={category}>
            <CategoryDetails category={category} />
            {CHANNELS.filter(
              ({ channel }) => byCategory[category]?.[channel],
            ).map(({ channel, Icon }) => (
              <ChannelRow key={channel}>
                <Icon label="" width="20" height="20" />
                <ChannelLabel>
                  <Text>{t(`notification_settings.channel.${channel}`)}</Text>
                  {byCategory[category][channel] === 'unavailable' && (
                    <Muted type={TextTypes.Body6}>
                      {t('notification_settings.sms_needs_number')}
                    </Muted>
                  )}
                </ChannelLabel>
                <ChannelSwitch
                  category={category}
                  channel={channel}
                  state={byCategory[category][channel]}
                  onChange={onChange}
                />
              </ChannelRow>
            ))}
          </CategoryCard>
        ),
      )}
    </>
  );
}

function EmailToggles({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: ChangeHandler;
}) {
  const emailStates = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels.email]),
  );

  return (
    <div>
      <GroupTitle heading="emails" />
      {EMAIL_CATEGORIES.filter(category => emailStates[category]).map(
        category => (
          <EmailRow key={category}>
            <CategoryDetails category={category} />
            <ChannelSwitch
              category={category}
              channel="email"
              state={emailStates[category]}
              onChange={onChange}
            />
          </EmailRow>
        ),
      )}
    </div>
  );
}

function PushPermissionNotice() {
  const { t } = useTranslation();
  const {
    deviceSupported,
    devicePermissionSet,
    devicePermissionGranted,
    setDevicePermissionSet,
    setDevicePermissionGranted,
  } = useNotificationStore();

  if (!deviceSupported || devicePermissionGranted) return null;

  const requestPermission = () =>
    Notification.requestPermission().then(permission => {
      setDevicePermissionSet(permission !== 'default');
      setDevicePermissionGranted(permission === 'granted');
    });

  return (
    <Notice type={StatusTypes.Info} visible fullWidth>
      {t(
        devicePermissionSet
          ? 'notification_settings.push_blocked'
          : 'notification_settings.push_not_allowed',
      )}
      {!devicePermissionSet && (
        <Button
          appearance={ButtonAppearance.Secondary}
          size={ButtonSizes.Small}
          onClick={requestPermission}
        >
          {t('notification_settings.allow_push')}
        </Button>
      )}
    </Notice>
  );
}

function NotificationSettings({
  onAddPhoneNumber,
}: {
  onAddPhoneNumber: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useIsBelowBreakpoint(theme.breakpoints.medium);
  const [saveFailed, setSaveFailed] = useState(false);
  const { data: settings, mutate } = useSWR<Settings>(
    NOTIFICATION_SETTINGS_ENDPOINT,
  );

  if (!settings) return <Loading size={LoadingSizes.Medium} />;

  const onChange: ChangeHandler = (category, channel, enabled) => {
    setSaveFailed(false);
    mutate(updateNotificationSetting(category, channel, enabled), {
      optimisticData: current =>
        withChannelEnabled(current ?? settings, category, channel, enabled),
      rollbackOnError: true,
      revalidate: false,
    }).catch(() => setSaveFailed(true));
  };

  return (
    <Wrapper>
      <PushPermissionNotice />
      {hasUnavailableSms(settings) && (
        <Notice type={StatusTypes.Info} visible fullWidth>
          {t('notification_settings.sms_offer')}
          <Button
            appearance={ButtonAppearance.Secondary}
            size={ButtonSizes.Small}
            onClick={onAddPhoneNumber}
          >
            {t('notification_settings.add_phone_number')}
          </Button>
        </Notice>
      )}
      <Notice type={StatusTypes.Info} visible fullWidth>
        <strong>{t('notification_settings.while_active.title')}</strong>
        <InfoLine>{t('notification_settings.while_active.in_app')}</InfoLine>
        <InfoLine>
          {t('notification_settings.while_active.everything_else')}
        </InfoLine>
      </Notice>
      {saveFailed && (
        <StatusMessage type={StatusTypes.Error} visible fullWidth>
          {t('notification_settings.save_failed')}
        </StatusMessage>
      )}
      {isMobile ? (
        <Cards settings={settings} onChange={onChange} />
      ) : (
        <Matrix settings={settings} onChange={onChange} />
      )}
      <EmailToggles settings={settings} onChange={onChange} />
    </Wrapper>
  );
}

export default NotificationSettings;
