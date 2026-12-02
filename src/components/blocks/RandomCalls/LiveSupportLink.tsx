import {
  Link,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const SupportNote = styled(Text).attrs({
  type: TextTypes.Body5,
})<{ $center?: boolean }>`
  color: ${({ theme }) => theme.color.text.primary};
  text-align: ${({ $center }) => ($center ? 'center' : 'left')};
`;

/** The session's live-support meeting. Render nothing when this partner has no link. */
const LiveSupportLink = ({
  url,
  center = false,
}: {
  url?: string | null;
  center?: boolean;
}) => {
  const { t } = useTranslation();
  if (!url) return null;

  return (
    <SupportNote $center={center}>
      {t('external_random_calls.live_support')}{' '}
      <Link href={url} target="_blank" textType={TextTypes.Body6}>
        {t('external_random_calls.live_support_link')}
      </Link>
      .
    </SupportNote>
  );
};

export default LiveSupportLink;
