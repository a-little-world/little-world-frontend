import { apiFetch } from './helpers';

export const areUpdatePromptsSnoozed = async (): Promise<boolean | null> => {
  const { snoozed } = await apiFetch<{ snoozed: boolean | null }>(
    '/api/updates/snooze',
  );
  return snoozed;
};

export const snoozeUpdatePrompts = async (): Promise<void> => {
  await apiFetch('/api/updates/snooze', { method: 'POST' });
};
