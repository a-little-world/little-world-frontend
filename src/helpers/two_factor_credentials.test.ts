import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clearPendingTwoFactorCredentials,
  getPendingTwoFactorCredentials,
  setPendingTwoFactorCredentials,
} from './two_factor_credentials.ts';

describe('pending two-factor credentials', () => {
  it('keeps the password in memory only and clears it on demand', () => {
    clearPendingTwoFactorCredentials();
    assert.equal(getPendingTwoFactorCredentials(), null);

    setPendingTwoFactorCredentials({
      email: 'matcher@little-world.com',
      password: 'Test123!',
    });

    assert.deepEqual(getPendingTwoFactorCredentials(), {
      email: 'matcher@little-world.com',
      password: 'Test123!',
    });

    clearPendingTwoFactorCredentials();
    assert.equal(getPendingTwoFactorCredentials(), null);
  });
});
