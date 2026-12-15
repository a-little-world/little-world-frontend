import { ComponentType, useState } from 'react';

import {
  BellIcon,
  Button,
  ButtonAppearance,
  ButtonSizes,
  Card,
  Loading,
  LoadingSizes,
  MailIcon,
  StatusMessage,
  StatusTypes,
  Tag,
  TagSizes,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled, { useTheme } from 'styled-components';
import useSWR from 'swr';

import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationCategory,
  NotificationChannel,
  NotificationSettings as Settings,
  updateNotificationSetting,
} from '../../../api/notificationSettings';
import { environment } from '../../../environment';
import useNotificationStore from '../../../features/stores/notification';
import { withChannelEnabled } from '../../../helpers/notificationSettings';
import useIsBelowBreakpoint from '../../../hooks/useIsBelowBreakpoint';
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

export const SwitchRow = styled.div`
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

const LastColumnCell = styled(Cell)`
  grid-column: -2;
`;

const CategoryText = styled.div`
  display: flex;
  flex-direction: column;
  padding-right: ${({ theme }) => theme.spacing.small};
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

const CategoryCard = styled(Card)`
  padding: ${({ theme }) => theme.spacing.small};
  gap: 0;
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
    Boolean(byCategory[category]);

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
      {NOTIFICATION_CATEGORIES.filter(isShown).map(category => (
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
      ))}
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
    Boolean(byCategory[category]);

  return (
    <>
      {NOTIFICATION_CATEGORIES.filter(isShown).map(category => (
        <CategoryCard key={category}>
          <CategoryDetails category={category} />
          {CHANNELS.filter(
            ({ channel }) => byCategory[category]?.[channel],
          ).map(({ channel, Icon }) => (
            <ChannelRow key={channel}>
              <Icon label="" width="20" height="20" />
              <ChannelLabel>
                <Text>{t(`notification_settings.channel.${channel}`)}</Text>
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
      ))}
    </>
  );
}

function SeparateSwitches({
  settings,
  onChange,
  isMobile,
}: {
  settings: Settings;
  onChange: ChangeHandler;
  isMobile: boolean;
}) {
  const { t } = useTranslation();
  const byCategory = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels]),
  );
  const shown = SEPARATE_SWITCHES.filter(({ category, channel }) => {
    const state = byCategory[category]?.[channel];
    return state && state !== 'unavailable';
  });

  return (
    <div>
      {shown.map(({ category, channel }) => {
        const details = (
          <CategoryText>
            <Text bold>
              {t(`notification_settings.switch.${channel}.title`)}
            </Text>
            <Muted type={TextTypes.Body6}>
              {t(`notification_settings.switch.${channel}.description`)}
            </Muted>
          </CategoryText>
        );
        const toggle = (
          <ChannelSwitch
            category={category}
            channel={channel}
            state={byCategory[category][channel]}
            onChange={onChange}
          />
        );
        // desktop: line the switch up with the table's last column
        return isMobile ? (
          <SwitchRow key={channel}>
            {details}
            {toggle}
          </SwitchRow>
        ) : (
          <Row key={channel} $columns={CHANNELS.length}>
            {details}
            <LastColumnCell>{toggle}</LastColumnCell>
          </Row>
        );
      })}
    </div>
  );
}

function EmailToggles({
  settings,
  onChange,
  isMobile,
}: {
  settings: Settings;
  onChange: ChangeHandler;
  isMobile: boolean;
}) {
  const emailStates = Object.fromEntries(
    settings.categories.map(entry => [entry.category, entry.channels.email]),
  );

  return (
    <div>
      <GroupTitle heading="emails" />
      {EMAIL_CATEGORIES.filter(category => emailStates[category]).map(
        category => {
          const toggle = (
            <ChannelSwitch
              category={category}
              channel="email"
              state={emailStates[category]}
              onChange={onChange}
            />
          );
          return isMobile ? (
            <SwitchRow key={category}>
              <CategoryDetails category={category} />
              {toggle}
            </SwitchRow>
          ) : (
            <Row key={category} $columns={CHANNELS.length}>
              <CategoryDetails category={category} />
              <LastColumnCell>{toggle}</LastColumnCell>
            </Row>
          );
        },
      )}
    </div>
  );
}

function PushPermissionNotice() {
  const { t } = useTranslation();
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
    <Notice type={StatusTypes.Info} visible fullWidth>
      {t(
        canAskAgain
          ? `notification_settings.push_not_allowed${platform}`
          : `notification_settings.push_blocked${platform}`,
      )}
      {canAskAgain && (
        <Button
          appearance={ButtonAppearance.Secondary}
          size={ButtonSizes.Small}
          onClick={requestPermission}
        >
          {t('notification_settings.allow_push')}
        </Button>
      )}
      {!canAskAgain && environment.isNative && (
        <Button
          appearance={ButtonAppearance.Secondary}
          size={ButtonSizes.Small}
          onClick={openNotificationSettings}
        >
          {t('notification_settings.open_device_settings')}
        </Button>
      )}
    </Notice>
  );
}

function NotificationSettings() {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useIsBelowBreakpoint(theme.breakpoints.medium);
  const [saveFailed, setSaveFailed] = useState(false);
  const {
    data: settings,
    error,
    mutate,
  } = useSWR<Settings>(NOTIFICATION_SETTINGS_ENDPOINT);

  if (!settings && error)
    return (
      <Notice type={StatusTypes.Error} visible fullWidth>
        {t('notification_settings.load_failed')}
        <Button
          appearance={ButtonAppearance.Secondary}
          size={ButtonSizes.Small}
          onClick={() => mutate()}
        >
          {t('notification_settings.retry')}
        </Button>
      </Notice>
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
      <SeparateSwitches
        settings={settings}
        onChange={onChange}
        isMobile={isMobile}
      />
      {isMobile ? (
        <Cards settings={settings} onChange={onChange} />
      ) : (
        <Matrix settings={settings} onChange={onChange} />
      )}
      <EmailToggles
        settings={settings}
        onChange={onChange}
        isMobile={isMobile}
      />
    </Wrapper>
  );
}

export default NotificationSettings;
