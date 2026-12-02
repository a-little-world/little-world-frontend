import { useEffect, useMemo, useState } from 'react';

import {
  CustomThemeProvider,
  Loading,
  LoadingSizes,
  Text,
  TextTypes,
  ThemeVariants,
} from '@a-little-world/little-world-design-system';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { mutate } from 'swr';

import {
  IS_AUTHENTICATED_ENDPOINT,
  USER_ENDPOINT,
} from '../../../api/endpoints';
import { openPartnerAccess } from '../../../api/partnerLanding';
import { LANGUAGES } from '../../../constants/index';
import { LOGIN_ROUTE } from '../../../router/routes';
import AdventStatusPage from './AdventStatusPage';
import { StatusWrap } from './PartnerLanding.styles';

type AccessError =
  | 'missing'
  | 'invalid'
  | 'session_ended'
  | 'already_active'
  | 'account_expired';

/** The access mail's magic link. `purpose=account` opens the guest's account form instead. */
const PartnerAccessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<AccessError | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = hash.get('token');
    const purpose = hash.get('purpose') || undefined;
    if (!token) {
      setError('missing');
      return undefined;
    }
    let cancelled = false;
    openPartnerAccess(token, purpose)
      .then(async response => {
        if (cancelled) return;
        // A full account opening the account link is not signed in: it is sent to log in with
        // its password, so nothing about the session changed.
        if (response.personal_path !== `/${LOGIN_ROUTE}`) {
          // The session changed: drop any cached signed-out answer before the page loads. The
          // guard reads both, and a stale "not authenticated" sent the fresh sign-in to login.
          await Promise.all([
            mutate(USER_ENDPOINT),
            mutate(IS_AUTHENTICATED_ENDPOINT, true, false),
          ]);
        }
        navigate(response.personal_path, { replace: true });
      })
      .catch((accessError: { data?: { code?: string } }) => {
        if (cancelled) return;
        const code = accessError?.data?.code;
        // The account link outlives the session; once it lapses the invitation has expired,
        // not the conversation.
        if (code === 'session_ended' && purpose === 'account') {
          setError('account_expired');
          return;
        }
        setError(
          code === 'session_ended' || code === 'already_active'
            ? code
            : 'invalid',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (error) {
    return (
      <AdventStatusPage>
        <Text type={TextTypes.Heading5} tag="h1">
          {t(`partner_landing.access.${error}`)}
        </Text>
      </AdventStatusPage>
    );
  }

  return (
    <StatusWrap>
      <Loading size={LoadingSizes.Medium} />
    </StatusWrap>
  );
};

const PartnerAccess = () => {
  const { i18n } = useTranslation();
  const germanI18n = useMemo(
    () => i18n.cloneInstance({ lng: LANGUAGES.de }),
    [i18n],
  );

  return (
    <I18nextProvider i18n={germanI18n}>
      <CustomThemeProvider
        defaultMode={ThemeVariants.light}
        enableDarkMode={false}
      >
        <PartnerAccessPage />
      </CustomThemeProvider>
    </I18nextProvider>
  );
};

export default PartnerAccess;
