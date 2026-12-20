/**
 * Credentials for the second login step live only in this module's memory.
 *
 * Router state is persisted in `window.history.state` (surviving a reload and possibly being
 * written to disk for session restore), so the password must never be handed to `navigate()`.
 * A refresh or direct visit to `/login/2fa` has no credentials and falls back to the login form.
 */
export interface TwoFactorCredentials {
  email: string;
  password: string;
}

let pendingCredentials: TwoFactorCredentials | null = null;

export const setPendingTwoFactorCredentials = (
  credentials: TwoFactorCredentials,
): void => {
  pendingCredentials = credentials;
};

export const getPendingTwoFactorCredentials = (): TwoFactorCredentials | null =>
  pendingCredentials;

export const clearPendingTwoFactorCredentials = (): void => {
  pendingCredentials = null;
};
