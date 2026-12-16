import { Switch, Text } from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

import {
  ChannelState,
  NotificationCategory,
  NotificationChannel,
} from '../../../api/notificationSettings';

const NotOffered = styled(Text)`
  color: ${({ theme }) => theme.color.text.quaternary};
`;

interface ChannelSwitchProps {
  category: NotificationCategory;
  channel: NotificationChannel;
  state?: ChannelState;
  onChange: (
    category: NotificationCategory,
    channel: NotificationChannel,
    enabled: boolean,
  ) => void;
}

function ChannelSwitch({
  category,
  channel,
  state,
  onChange,
}: ChannelSwitchProps) {
  const { t } = useTranslation();

  if (!state) return <NotOffered aria-hidden>—</NotOffered>;

  return (
    <Switch
      id={`notification-${category}-${channel}`}
      aria-label={`${t(`notification_settings.category.${category}.title`)}: ${t(`notification_settings.channel.${channel}`)}`}
      checked={state === 'on' || state === 'locked'}
      disabled={state === 'locked' || state === 'unavailable'}
      onCheckedChange={enabled => onChange(category, channel, enabled)}
      cannotError
    />
  );
}

export default ChannelSwitch;
