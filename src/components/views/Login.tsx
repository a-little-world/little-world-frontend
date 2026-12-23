import { useEffect, useState } from 'react';

import {
  ButtonAppearance,
  ButtonSizes,
  Link,
  StatusMessage,
  StatusTypes,
  TextInput,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import useSWR, { mutate } from 'swr';

import { login } from '../../api';
import { IS_AUTHENTICATED_ENDPOINT, USER_ENDPOINT } from '../../api/endpoints';
import { onFormError, registerInput } from '../../helpers/form';
import { setPendingTwoFactorCredentials } from '../../helpers/two_factor_credentials';
import useQueryParam, { useRemoveQueryParam } from '../../hooks/useQueryParam';
import {
  FORGOT_PASSWORD_ROUTE,
  passAuthenticationBoundary,
  SIGN_UP_ROUTE,
  TWO_FACTOR_LOGIN_ROUTE,
} from '../../router/routes';
import { StyledCard, StyledCta, StyledForm, Title } from './SignUp.styles';

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const sessionExpired = useQueryParam('sessionExpired') === 'true';
  const next = useQueryParam('next');
  const showRedirectNotice = Boolean(next) && !sessionExpired;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
    setError,
    setFocus,
  } = useForm({ shouldUnregister: true });

  const removeQueryParam = useRemoveQueryParam();

  useEffect(() => {
    setFocus('email');
  }, [setFocus]);

  const onError = (e: any) => {
    setIsSubmitting(false);
    onFormError({ e, formFields: getValues(), setError });
  };

  const { data: isAuthenticated } = useSWR(IS_AUTHENTICATED_ENDPOINT);
  const { data: userData } = useSWR(isAuthenticated ? USER_ENDPOINT : null);

  useEffect(() => {
    if (!userData) {
      return;
    }

    passAuthenticationBoundary();
  }, [userData]);

  const onFormSubmit = async (data: any) => {
    setIsSubmitting(true);

    if (sessionExpired) {
      removeQueryParam('sessionExpired');
    }

    login(data)
      .then(loginData => {
        setIsSubmitting(false);
        if (loginData?.two_factor_required) {
          // The password was accepted, but no session exists yet. Keep the credentials in
          // memory only (never in router/history state) for the second step.
          setPendingTwoFactorCredentials({
            email: data.email,
            password: data.password,
          });
          navigate({
            pathname: `/${TWO_FACTOR_LOGIN_ROUTE}`,
            search: location.search,
          });
          return;
        }
        mutate(USER_ENDPOINT, loginData, false);
        mutate(IS_AUTHENTICATED_ENDPOINT, true, false);
      })
      .catch(onError);
  };

  return (
    <StyledCard>
      <Title tag="h2" type={TextTypes.Heading4}>
        {t('login.title')}
      </Title>
      <StyledForm onSubmit={handleSubmit(onFormSubmit)}>
        <TextInput
          {...registerInput({
            register,
            name: 'email',
            options: { required: 'error.required' },
          })}
          id="email"
          label={t('login.email_label')}
          error={t(errors?.email?.message)}
          placeholder={t('login.email_placeholder')}
          type="email"
        />
        <TextInput
          {...registerInput({
            register,
            name: 'password',
            options: { required: 'error.required' },
          })}
          id="password"
          error={t(errors?.password?.message)}
          label={t('login.password_label')}
          placeholder={t('login.password_placeholder')}
          type="password"
        />

        <Link to={`/${FORGOT_PASSWORD_ROUTE}/`}>
          {t('login.forgot_password')}
        </Link>
        <StatusMessage
          visible={
            Boolean(errors?.root?.serverError) ||
            sessionExpired ||
            showRedirectNotice
          }
          type={
            sessionExpired || showRedirectNotice
              ? StatusTypes.Info
              : StatusTypes.Error
          }
        >
          {sessionExpired
            ? t('login.session_expired')
            : errors?.root?.serverError
              ? t(errors?.root?.serverError?.message as string)
              : t('login.redirect_notice')}
        </StatusMessage>

        <StyledCta
          type="submit"
          disabled={isSubmitting}
          loading={isSubmitting}
          size={ButtonSizes.Stretch}
        >
          {t('login.submit_btn')}
        </StyledCta>
        <Link
          to={`/${SIGN_UP_ROUTE}`}
          buttonAppearance={ButtonAppearance.Secondary}
          buttonSize={ButtonSizes.Stretch}
        >
          {t('login.change_location_cta')}
        </Link>
      </StyledForm>
    </StyledCard>
  );
};

export default Login;
