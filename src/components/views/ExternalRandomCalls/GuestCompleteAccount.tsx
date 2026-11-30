import { useEffect, useMemo, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  Checkbox,
  CustomThemeProvider,
  InputWidth,
  Label,
  Loading,
  LoadingSizes,
  StatusMessage,
  StatusTypes,
  Text,
  TextInput,
  TextTypes,
  ThemeVariants,
} from '@a-little-world/little-world-design-system';
import { Controller, FieldValues, useForm } from 'react-hook-form';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import {
  completePartnerAccount,
  CompletePartnerAccountData,
} from '../../../api/partnerLanding';
import { LANGUAGES } from '../../../constants/index';
import { maxBirthYearForMinimumAge } from '../../../helpers/date';
import { onFormError, registerInput } from '../../../helpers/form';
import {
  getAdventGuestLobbyRoute,
  getAppRoute,
  USER_FORM_ROUTE,
} from '../../../router/routes';
import Header from '../../blocks/Header';
import PageFooter from '../../blocks/PageFooter/PageFooter';
import { Column, Page } from '../RandomCalls/AfterRandomCall.styles';
import {
  NameContainer,
  NameInputs,
  StyledCard,
  StyledCta,
  StyledForm,
  Title,
} from '../SignUp.styles';
import { isGuestUser, readGuestFirstName, SignedInGuest } from './guestSession';
import SessionUserChip from './SessionUserChip';

/**
 * The guest's own account form. It is not the sign-up page: the guest is signed in, the e-mail is
 * already confirmed and the newsletter consent already stored, so it only asks for what a full
 * account adds. Submitting converts the same user (`/api/partner/complete-account/`); the app then
 * opens the user form, as for any new account.
 */
const CompleteAccountForm = ({
  user,
  lobbyId,
}: {
  user: SignedInGuest;
  lobbyId: string;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const maxBirthYear = maxBirthYearForMinimumAge();
  const firstName =
    user.profile?.first_name?.trim() || readGuestFirstName(lobbyId);

  const {
    control,
    getValues,
    register,
    handleSubmit,
    formState: { errors },
    setError,
    setFocus,
  } = useForm<FieldValues>({
    defaultValues: { firstName, terms: false },
  });

  useEffect(() => {
    setFocus(firstName ? 'lastName' : 'firstName');
  }, [firstName, setFocus]);

  const onSubmit = async (data: FieldValues) => {
    setIsSubmitting(true);
    try {
      const userData = await completePartnerAccount(
        data as CompletePartnerAccountData,
      );
      // A full account now, with the user form still open: the app's guard sends them there.
      await mutate(USER_ENDPOINT, userData, false);
      navigate(getAppRoute(USER_FORM_ROUTE), { replace: true });
    } catch (e) {
      setIsSubmitting(false);
      onFormError({
        e: e as { cause: string; message?: string; status?: number },
        formFields: getValues(),
        setError,
      });
    }
  };

  return (
    <StyledCard>
      <Title tag="h2" type={TextTypes.Heading4}>
        {t('external_random_calls.account.title')}
      </Title>
      <StyledForm onSubmit={handleSubmit(onSubmit)}>
        <Text>{t('external_random_calls.account.intro')}</Text>
        <TextInput
          id="email"
          name="email"
          label={t('sign_up.email_label')}
          value={user.email ?? ''}
          type="email"
          readOnly
          disabled
        />
        <NameContainer>
          <Label bold htmlFor="firstName">
            {t('sign_up.name_label')}
          </Label>
          <NameInputs>
            <TextInput
              {...registerInput({
                register,
                name: 'firstName',
                options: { required: 'error.required' },
              })}
              id="firstName"
              error={t(String(errors?.firstName?.message ?? ''))}
              placeholder={t('sign_up.first_name_placeholder')}
              type="text"
            />
            <TextInput
              {...registerInput({
                register,
                name: 'lastName',
                options: { required: 'error.required' },
              })}
              id="lastName"
              error={t(String(errors?.lastName?.message ?? ''))}
              placeholder={t('sign_up.second_name_placeholder')}
              type="text"
            />
          </NameInputs>
        </NameContainer>
        <TextInput
          {...registerInput({
            register,
            name: 'password',
            options: {
              required: 'error.required',
              minLength: { message: 'error.password_min_length', value: 8 },
            },
          })}
          id="password"
          error={t(String(errors?.password?.message ?? ''))}
          label={t('sign_up.password_label')}
          placeholder={t('sign_up.password_placeholder')}
          type="password"
        />
        <TextInput
          {...registerInput({
            register,
            name: 'confirmPassword',
            options: {
              required: 'error.required',
              validate: (v, values) =>
                values.password === v || t('error.passwords_do_not_match'),
              minLength: { message: 'error.password_min_length', value: 8 },
            },
          })}
          label={t('sign_up.confirm_password_label')}
          id="confirmPassword"
          error={t(String(errors?.confirmPassword?.message ?? ''))}
          type="password"
        />
        <TextInput
          {...registerInput({
            register,
            name: 'birthYear',
            options: { required: 'error.required' },
          })}
          label={t('sign_up.birth_year_label')}
          labelTooltip={t('sign_up.birth_year_tooltip')}
          id="birthYear"
          error={t(String(errors?.birthYear?.message ?? ''))}
          placeholder={t('sign_up.birth_year_placeholder')}
          type="number"
          width={InputWidth.Small}
          min={1900}
          max={maxBirthYear}
        />
        <Controller
          name="terms"
          control={control}
          rules={{ required: 'error.required' }}
          render={({
            field: { onChange, onBlur, value, name, ref },
            fieldState: { error },
          }) => (
            <Checkbox
              id="terms"
              name={name}
              inputRef={ref}
              onCheckedChange={val => onChange({ target: { value: val } })}
              onBlur={onBlur}
              value={value}
              error={t(error?.message ?? '')}
              label={t('sign_up.terms_label')}
            />
          )}
        />
        <Text>{t('sign_up.privacy_policy')}</Text>
        <StatusMessage
          visible={Boolean(errors?.root?.serverError)}
          type={StatusTypes.Error}
        >
          {t(String(errors?.root?.serverError?.message ?? ''))}
        </StatusMessage>
        <StyledCta
          type="submit"
          disabled={isSubmitting}
          loading={isSubmitting}
          size={ButtonSizes.Stretch}
        >
          {t('sign_up.submit_btn')}
        </StyledCta>
      </StyledForm>
    </StyledCard>
  );
};

const GuestCompleteAccountPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { lobbyId = '' } = useParams<{ lobbyId: string }>();
  const { data: user, isLoading } = useSWR<SignedInGuest>(USER_ENDPOINT);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = t('external_random_calls.account.page_title');
    return () => {
      document.title = previousTitle;
    };
  }, [t]);

  // Someone who already has a full account has nothing to complete.
  if (!isLoading && user && !isGuestUser(user)) {
    return <Navigate to={getAppRoute()} replace />;
  }

  let content = (
    <StyledCard>
      <Title tag="h2" type={TextTypes.Heading4}>
        {t('external_random_calls.account.signed_out_title')}
      </Title>
      <Button
        appearance={ButtonAppearance.Secondary}
        size={ButtonSizes.Stretch}
        onClick={() => navigate(getAdventGuestLobbyRoute(lobbyId))}
      >
        {t('external_random_calls.offer.later_home')}
      </Button>
    </StyledCard>
  );
  if (isLoading) content = <Loading size={LoadingSizes.Medium} />;
  else if (user)
    content = <CompleteAccountForm user={user} lobbyId={lobbyId} />;

  return (
    <Page>
      <Header
        logoLinksOut={false}
        endSlot={
          user ? (
            <SessionUserChip
              firstName={user.profile?.first_name?.trim() ?? ''}
              isGuest
            />
          ) : null
        }
      />
      <Column>{content}</Column>
      <PageFooter />
    </Page>
  );
};

/** Same German, light-only frame as the account offer that links here. */
const GuestCompleteAccount = () => {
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
        <GuestCompleteAccountPage />
      </CustomThemeProvider>
    </I18nextProvider>
  );
};

export default GuestCompleteAccount;
