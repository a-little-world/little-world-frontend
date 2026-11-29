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

import { IS_AUTHENTICATED_ENDPOINT, USER_ENDPOINT } from '../../../api/endpoints';
import {
  PartnerNotStartedResult,
  openPartnerAccess,
} from '../../../api/partnerLanding';
import { LANGUAGES } from '../../../constants/index';
import { formatTimeRange } from '../../../helpers/date';
import { WP_HOME_ROUTE } from '../../../router/routes';
import Garland from '../../blocks/Garland/Garland';
import AdventStatusPage from './AdventStatusPage';
import { eventFromLanding } from './constants';
import PartnerConfirmation, {
  PartnerConfirmationIntro,
} from './PartnerConfirmation';
import {
  ConfirmHero,
  HomeLink,
  NavBar,
  Page,
  StatusWrap,
  WhiteLogo,
} from './PartnerLanding.styles';

type AccessError = 'missing' | 'invalid' | 'session_ended' | 'already_active';

type AccessFailureData = {
  code?: string;
  starts_at?: string;
  ends_at?: string;
  door_number?: number;
  company_name?: string;
  access_url?: string;
};

type AccessFailure = { data?: AccessFailureData };

const isNotStarted = (
  data: AccessFailureData | undefined,
): data is PartnerNotStartedResult =>
  data?.code === 'session_not_started' &&
  Boolean(data.starts_at) &&
  Boolean(data.ends_at) &&
  data.door_number !== undefined;

const tokenFromHash = () =>
  new URLSearchParams(window.location.hash.replace(/^#/, '')).get('token');

/**
 * Before the sign-in window opens the link is not an error: the page shows the appointment the
 * mail is for - the same card as the email confirmation, with the date, the personal link and the
 * calendar entry - so someone opening an early mail knows they are expected and keeps the link.
 */
const PartnerNotStarted = ({ result }: { result: PartnerNotStartedResult }) => {
  const { t } = useTranslation();
  const event = eventFromLanding(result);
  const startsAt = new Date(result.starts_at);
  const endsAt = new Date(result.ends_at);

  return (
    <Page>
      <ConfirmHero>
        <Garland />
        <NavBar>
          <HomeLink href={WP_HOME_ROUTE} target="_blank" rel="noreferrer">
            <WhiteLogo stacked={false} asLink={false} />
          </HomeLink>
        </NavBar>
        <PartnerConfirmationIntro
          event={event}
          lead={t('partner_landing.access.not_started_lead', {
            time: formatTimeRange(startsAt, endsAt),
          })}
        />
      </ConfirmHero>
      <PartnerConfirmation
        event={event}
        accessUrl={result.access_url ?? window.location.href}
      />
    </Page>
  );
};

/** The access mail's magic link: signs the person in, then opens the session's partner page. */
const PartnerAccessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<AccessError | null>(null);
  const [notStarted, setNotStarted] = useState<PartnerNotStartedResult | null>(
    null,
  );

  useEffect(() => {
    const token = tokenFromHash();
    if (!token) {
      setError('missing');
      return undefined;
    }
    let cancelled = false;
    openPartnerAccess(token)
      .then(async response => {
        if (cancelled) return;
        // The session changed: drop every cached signed-out answer before the page loads. The
        // route guard reads `/api/user/authenticated`, so revalidating only `/api/user` left a
        // learner - whose destination is the guarded `/app/random-calls/<uuid>` - on the sign-in
        // page even though the link had just signed them in.
        await Promise.all([
          mutate(USER_ENDPOINT),
          mutate(IS_AUTHENTICATED_ENDPOINT),
        ]);
        navigate(response.personal_path, { replace: true });
      })
      .catch((accessError: AccessFailure) => {
        if (cancelled) return;
        const data = accessError?.data;
        if (isNotStarted(data)) {
          setNotStarted(data);
          return;
        }
        setError(
          data?.code === 'session_ended' || data?.code === 'already_active'
            ? data.code
            : 'invalid',
        );
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (notStarted) {
    return <PartnerNotStarted result={notStarted} />;
  }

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
