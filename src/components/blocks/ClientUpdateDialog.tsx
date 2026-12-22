import { useEffect, useState } from 'react';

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

import { SNOOZE_UPDATE_PROMPTS_ENDPOINT } from '../../api/endpoints';
import { apiFetch } from '../../api/helpers';
import { useClientUpdateStore } from '../../features/stores/clientUpdate';
import ButtonsContainer from '../atoms/ButtonsContainer';
import Modal from '../atoms/Modal';

function ClientUpdateDialog() {
  const { t } = useTranslation();
  const { update, dismissed, inCall, dismiss } = useClientUpdateStore();
  // asked only once a prompt is due: 'later' on any of the user's devices
  const [snoozed, setSnoozed] = useState<boolean | null>(null);
  const optionalPromptDue = update === 'available' && !dismissed;

  useEffect(() => {
    if (!optionalPromptDue || snoozed !== null) return;
    apiFetch<{ snoozed: boolean }>(SNOOZE_UPDATE_PROMPTS_ENDPOINT)
      .then(response => setSnoozed(response.snoozed))
      .catch(() => setSnoozed(false));
  }, [optionalPromptDue, snoozed]);

  if (!update || inCall) return null;

  const later = () => {
    dismiss();
    apiFetch(SNOOZE_UPDATE_PROMPTS_ENDPOINT, { method: 'POST' }).catch(
      () => null,
    );
  };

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
          <Button appearance={ButtonAppearance.Secondary} onClick={later}>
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
    <Modal
      open={optionalPromptDue && snoozed === false}
      onClose={later}
      label={title}
    >
      {card}
    </Modal>
  );
}

export default ClientUpdateDialog;
