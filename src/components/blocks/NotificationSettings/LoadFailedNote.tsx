import {
  Button,
  ButtonVariations,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useTheme } from 'styled-components';

import Note from '../../atoms/Note';

function LoadFailedNote({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Note center={false}>
      {t('notification_settings.load_failed')}{' '}
      <Button
        color={theme.color.text.link}
        variation={ButtonVariations.Inline}
        onClick={onRetry}
      >
        {t('notification_settings.retry')}
      </Button>
    </Note>
  );
}

export default LoadFailedNote;
