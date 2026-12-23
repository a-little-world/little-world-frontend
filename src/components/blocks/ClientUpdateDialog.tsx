import { useEffect, useEffectEvent, useRef } from 'react';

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

const RELOAD_AFTER_HIDDEN_MS = 30 * 60 * 1000;
const NOTIFICATION_NAVIGATION_MS = 1000;

function ClientUpdateDialog() {
  const { t } = useTranslation();
  const { update, snoozed, inCall, setSnoozed } = useClientUpdateStore();

  useEffect(() => {
    if (update !== 'available' || snoozed !== null) return;
    apiFetch<{ snoozed: boolean }>(SNOOZE_UPDATE_PROMPTS_ENDPOINT)
      .then(response => setSnoozed(response.snoozed))
      .catch(() => setSnoozed(false));
  }, [update, snoozed, setSnoozed]);

  const hiddenAt = useRef<number | null>(null);
  const onVisibilityChange = useEffectEvent(() => {
    if (document.hidden) {
      hiddenAt.current = Date.now();
      return;
    }
    if (hiddenAt.current === null) return;
    const hiddenFor = Date.now() - hiddenAt.current;
    hiddenAt.current = null;

    const reloadDue = hiddenFor >= RELOAD_AFTER_HIDDEN_MS;
    if (update && !inCall && reloadDue && navigator.onLine)
      // let a clicked notification open its page first, the reload stays on it
      setTimeout(() => {
        if (!useClientUpdateStore.getState().inCall) window.location.reload();
      }, NOTIFICATION_NAVIGATION_MS);
    // may have expired
    else if (snoozed)
      apiFetch<{ snoozed: boolean }>(SNOOZE_UPDATE_PROMPTS_ENDPOINT)
        .then(response => setSnoozed(response.snoozed))
        .catch(() => null);
  });

  useEffect(() => {
    const listener = () => onVisibilityChange();
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
  }, []);

  if (!update || inCall) return null;

  const later = () => {
    setSnoozed(true);
    apiFetch(SNOOZE_UPDATE_PROMPTS_ENDPOINT, { method: 'POST' }).catch(
      () => null,
    );
  };

  const required = update === 'required';
  const title = t(
    required ? 'client_update.required_title' : 'client_update.available_title',
  );
  return (
    <Modal
      open={required || snoozed === false}
      locked={required}
      onClose={later}
      label={title}
    >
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
    </Modal>
  );
}

export default ClientUpdateDialog;
