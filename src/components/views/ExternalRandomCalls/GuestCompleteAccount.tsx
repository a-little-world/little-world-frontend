import { useEffect, useState } from 'react';

import {
  ButtonAppearance,
  ButtonSizes,
  CardHeader,
  Checkbox,
  InputWidth,
  Label,
  Link,
  StatusMessage,
  StatusTypes,
  Text,
  TextInput,
} from '@a-little-world/little-world-design-system';
import { Controller, FieldValues, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTheme } from 'styled-components';
import useSWR, { mutate } from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import {
  completePartnerAccount,
  CompletePartnerAccountData,
} from '../../../api/partnerLanding';
import { maxBirthYearForMinimumAge } from '../../../helpers/date';
import { onFormError, registerInput } from '../../../helpers/form';
import {
  getAdventGuestLobbyRoute,
  getAppRoute,
  USER_FORM_ROUTE,
} from '../../../router/routes';
import {
  NameContainer,
  NameInputs,
  StyledCard,
  StyledCta,
  StyledForm,
} from '../SignUp.styles';
import { isGuestUser, readGuestFirstName, SignedInGuest } from './guestSession';

/**
 * The guest's own account form, laid out like the sign-up page. The guest is signed in, the e-mail
 * is already confirmed and the newsletter consent already stored, so it only asks for what a full
 * account adds. Submitting converts the same user (`/api/partner/complete-account/`); the app then
 * opens the user form, as for any new account.
 */
const GuestCompleteAccount = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useTheme();
  const { lobbyId = '' } = useParams<{ lobbyId: string }>();
  const { data: user, isLoading } = useSWR<SignedInGuest>(USER_ENDPOINT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const maxBirthYear = maxBirthYearForMinimumAge();
  const firstName =
    user?.profile?.first_name?.trim() || readGuestFirstName(lobbyId);

  const {
    control,
    getValues,
    register,
    handleSubmit,
    formState: { errors },
    setError,
    setFocus,
  } = useForm<FieldValues>({
    // The user loads after the first render; keep anything typed by then.
    values: { firstName, terms: false },
    resetOptions: { keepDirtyValues: true },
  });

  const hasUser = Boolean(user);
  useEffect(() => {
    if (hasUser) setFocus(firstName ? 'lastName' : 'firstName');
  }, [hasUser, firstName, setFocus]);

  if (isLoading) return null;

  // Someone who already has a full account has nothing to complete.
  if (user && !isGuestUser(user)) {
    return <Navigate to={getAppRoute()} replace />;
  }

  const backToLobby = (
    <Link
      to={getAdventGuestLobbyRoute(lobbyId)}
      buttonAppearance={ButtonAppearance.Primary}
      buttonSize={ButtonSizes.Stretch}
    >
      {t('external_random_calls.offer.later_home')}
    </Link>
  );

  if (!user) {
    return (
      <StyledCard>
        <CardHeader textColor={theme.color.text.title}>
          {t('external_random_calls.account.signed_out_title')}
        </CardHeader>
        {backToLobby}
      </StyledCard>
    );
  }

  const onSubmit = async (data: FieldValues) => {
    setIsSubmitting(true);
    try {
      const userData = await completePartnerAccount(
        data as CompletePartnerAccountData,
      );
      // A full account now, with the user form still open.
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
      <CardHeader textColor={theme.color.text.title}>
        {t('external_random_calls.account.title')}
      </CardHeader>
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
        {backToLobby}
      </StyledForm>
    </StyledCard>
  );
};

export default GuestCompleteAccount;
