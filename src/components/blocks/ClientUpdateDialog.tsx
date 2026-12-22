import {
  Button,
  ButtonAppearance,
  Card,
  CardContent,
  CardHeader,
  CardSizes,
  Text,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';

import { useClientUpdateStore } from '../../features/stores/clientUpdate';
import ButtonsContainer from '../atoms/ButtonsContainer';
import Modal from '../atoms/Modal';

function ClientUpdateDialog() {
  const { t } = useTranslation();
  const { update, dismissed, inCall, dismiss } = useClientUpdateStore();
  if (!update || inCall) return null;

  const required = update === 'required';
  const title = t(
    required ? 'client_update.required_title' : 'client_update.available_title',
  );
  const card = (
    <Card width={CardSizes.Small}>
      <CardHeader>{title}</CardHeader>
      <CardContent>
        <Text>
          {t(
            required
              ? 'client_update.required_text'
              : 'client_update.available_text',
          )}
        </Text>
      </CardContent>
      <ButtonsContainer>
        {!required && (
          <Button appearance={ButtonAppearance.Secondary} onClick={dismiss}>
            {t('client_update.later')}
          </Button>
        )}
        <Button onClick={() => window.location.reload()}>
          {t('client_update.reload')}
        </Button>
      </ButtonsContainer>
    </Card>
  );

  return required ? (
    <Modal open locked label={title}>
      {card}
    </Modal>
  ) : (
    <Modal open={!dismissed} onClose={dismiss} label={title}>
      {card}
    </Modal>
  );
}

export default ClientUpdateDialog;
