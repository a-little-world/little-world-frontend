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
import { Navigate } from 'react-router-dom';
import { mutate } from 'swr';

import { login } from '../../api';
import { IS_AUTHENTICATED_ENDPOINT, USER_ENDPOINT } from '../../api/endpoints';
import { onFormError, registerInput } from '../../helpers/form';
import {
  clearPendingTwoFactorCredentials,
  getPendingTwoFactorCredentials,
  type TwoFactorCredentials,
} from '../../helpers/two_factor_credentials';
import { LOGIN_ROUTE } from '../../router/routes';
import { StyledCard, StyledCta, StyledForm, Title } from './SignUp.styles';

const TwoFactorForm = ({ email, password }: TwoFactorCredentials) => {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    setFocus,
  } = useForm<{ code: string }>({ shouldUnregister: true });

  useEffect(() => {
    setFocus('code');
  }, [setFocus]);

  const onFormSubmit = async (data: { code: string }) => {
    setIsSubmitting(true);
    try {
      const loginData = await login({
        email,
        password,
        twoFactorCode: data.code,
      });
      if (loginData?.two_factor_required) {
        setError('root.serverError', {
          type: 'custom',
          message: 'login.two_factor_invalid',
        });
        setIsSubmitting(false);
        return;
      }
      clearPendingTwoFactorCredentials();
      mutate(USER_ENDPOINT, loginData, false);
      mutate(IS_AUTHENTICATED_ENDPOINT, true, false);
    } catch (e: any) {
      setIsSubmitting(false);
      onFormError({
        e,
        formFields: { ...data, email },
        setError: setError as any,
      });
    }
  };

  return (
    <StyledCard>
      <Title tag="h2" type={TextTypes.Heading4}>
        {t('login.two_factor_title')}
      </Title>
      <StyledForm onSubmit={handleSubmit(onFormSubmit)}>
        <StatusMessage visible type={StatusTypes.Info}>
          {t('login.two_factor_hint', { email })}
        </StatusMessage>
        <TextInput
          {...registerInput({
            register,
            name: 'code',
            options: {
              required: 'error.required',
              pattern: {
                value: /^\d{6}$/,
                message: 'login.two_factor_code_invalid',
              },
            },
          })}
          id="code"
          label={t('login.two_factor_code_label')}
          error={t(errors?.code?.message as string)}
          placeholder={t('login.two_factor_code_placeholder')}
        />
        <StatusMessage
          visible={Boolean(errors?.root?.serverError)}
          type={StatusTypes.Error}
        >
          {t(errors?.root?.serverError?.message as string)}
        </StatusMessage>
        <StyledCta
          type="submit"
          disabled={isSubmitting}
          loading={isSubmitting}
          size={ButtonSizes.Stretch}
        >
          {t('login.two_factor_submit_btn')}
        </StyledCta>
        <Link
          to={`/${LOGIN_ROUTE}`}
          buttonAppearance={ButtonAppearance.Secondary}
          buttonSize={ButtonSizes.Stretch}
          onClick={clearPendingTwoFactorCredentials}
        >
          {t('login.two_factor_back')}
        </Link>
      </StyledForm>
    </StyledCard>
  );
};

const TwoFactorLogin = () => {
  const credentials = getPendingTwoFactorCredentials();

  // Direct visits and refreshes lose the in-memory credentials; start the normal login again.
  if (!credentials?.email || !credentials?.password) {
    return <Navigate to={`/${LOGIN_ROUTE}`} replace />;
  }

  return (
    <TwoFactorForm email={credentials.email} password={credentials.password} />
  );
};

export default TwoFactorLogin;
