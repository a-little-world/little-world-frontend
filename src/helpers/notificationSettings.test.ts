import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { NotificationSettings } from '../api/notificationSettings.ts';
import {
  hasUnavailableSms,
  withChannelEnabled,
} from './notificationSettings.ts';

const settings: NotificationSettings = {
  email: 'mila@example.com',
  categories: [
    {
      category: 'messages',
      channels: { push: 'on', in_app: 'on', email: 'on' },
    },
    { category: 'matching', channels: { push: 'on', sms: 'unavailable' } },
  ],
};

describe('withChannelEnabled', () => {
  it('changes only the given category and channel', () => {
    const updated = withChannelEnabled(settings, 'messages', 'push', false);

    assert.deepEqual(updated.categories[0].channels, {
      push: 'off',
      in_app: 'on',
      email: 'on',
    });
    assert.equal(updated.categories[1], settings.categories[1]);
  });
});

describe('hasUnavailableSms', () => {
  it('is true while any category offers SMS without a number', () => {
    assert.equal(hasUnavailableSms(settings), true);
    assert.equal(
      hasUnavailableSms(withChannelEnabled(settings, 'matching', 'sms', true)),
      false,
    );
  });
});
