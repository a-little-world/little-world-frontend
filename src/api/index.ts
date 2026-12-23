import { NavigateFunction } from 'react-router-dom';
import { mutate } from 'swr';

import { API_FIELDS, USER_FIELDS } from '../constants/index';
import { environment } from '../environment';
import {
  getIntegrityCheckRequestData,
  IntegrityCheck,
} from '../features/integrityCheck';
import useNativeStore from '../features/stores/nativeStore';
import useReceiveHandlerStore from '../features/stores/receiveHandler';
import { resetUserQueries } from '../features/swr';
import { LOGIN_ROUTE } from '../router/routes';
import { USER_ENDPOINT } from './endpoints';
import { apiFetch } from './helpers';

export const completeForm = async () => apiFetch(`/api/profile/completed/`);

export const mutateUserData = async (formData, onSuccess, onFailure) => {
  try {
    const { image } = formData;
    let data;
    // need to handle image file differently for api request
    if (image) {
      data = new FormData();
      // eslint-disable-next-line
      for (const key in formData) {
        if (key !== USER_FIELDS.avatar) data.append(key, formData[key]);
      }
    } else {
      data = formData;
    }

    try {
      const response = await apiFetch(`/api/profile/`, {
        method: 'POST',
        headers: {
          ...(image ? {} : { 'Content-Type': 'application/json' }),
        },
        useTagsOnly: true,
        body: data,
      });
      await mutate(
        USER_ENDPOINT,
        user =>
          user ? { ...user, profile: { ...user.profile, ...response } } : user,
        { revalidate: false },
      );
      onSuccess(response);
    } catch (error) {
      if (error?.status === 413)
        throw new Error('validation.image_upload_error', {
          cause: API_FIELDS.image,
        });
      else {
        throw error;
      }
    }
  } catch (error) {
    onFailure(error);
  }
};

export const submitHelpForm = async (formData, onSuccess, onFailure) => {
  try {
    const response = await apiFetch(`/api/help_message/`, {
      method: 'POST',
      body: formData,
    });

    onSuccess(response);
  } catch (error) {
    if (error?.status === 413) {
      onFailure(new Error('validation.image_upload_error'));
    } else {
      onFailure(error);
    }
  }
};

export const fetchFormData = async ({ handleError }) => {
  try {
    return apiFetch(`$/api/profile/?options=true`);
  } catch (error) {
    throw handleError?.(error);
  }
};

export const fetchUserMatch = async ({ userId }) =>
  apiFetch(`/api/profile/${userId}/match`);

export const postUserProfileUpdate = (
  updateData,
  onFailure,
  onSuccess,
  formTag,
) => {
  apiFetch(`/api/profile/`, {
    method: 'POST',
    headers: {
      'X-UseTagsOnly': true, // This automaticly requests error tags instead of direct translations!
    },
    body: JSON.stringify(updateData),
  })
    .then(() => onSuccess())
    .catch(error => {
      const errorTags = error[formTag];
      return onFailure(errorTags);
    });
};

export async function login({
  email,
  password,
  twoFactorCode,
}: {
  email: string;
  password: string;
  twoFactorCode?: string;
}) {
  if (!environment.isNative) {
    const loginData = await apiFetch(`/api/user/login/`, {
      method: 'POST',
      useTagsOnly: true,
      body: {
        email,
        password,
        ...(twoFactorCode ? { two_factor_code: twoFactorCode } : {}),
      },
    });
    return loginData;
  }

  const { sendMessageToReactNative } = useReceiveHandlerStore.getState();
  const { setAccessTokens } = useNativeStore.getState();
  if (!sendMessageToReactNative || !setAccessTokens) {
    throw new Error('Native bridge not available');
  }

  const challengeData: IntegrityCheck = await sendMessageToReactNative({
    action: 'GET_INTEGRITY_TOKEN',
    payload: {},
  }).then(res => {
    if (!res.ok) {
      throw new Error(res.error);
    }
    return res.data;
  });

  const loginData = await apiFetch(
    `/api/user/native-login/${challengeData.platform}`,
    {
      method: 'POST',
      useTagsOnly: true,
      body: {
        email,
        password,
        ...getIntegrityCheckRequestData(challengeData),
      },
    },
  );

  await setAccessTokens(
    loginData?.token_access || undefined,
    loginData?.token_refresh || undefined,
  );

  delete loginData?.token_access;
  delete loginData?.token_refresh;

  return loginData;
}

export async function logout(navigate: NavigateFunction) {
  try {
    await apiFetch(`/api/user/logout/`, {
      method: 'GET',
    });
  } finally {
    if (environment.isNative) {
      const { setAccessTokens } = useNativeStore.getState();
      await setAccessTokens(undefined, undefined);
    }
    resetUserQueries();
    await navigate(`/${LOGIN_ROUTE}/`);
  }
}

export async function signUp({
  email,
  birthYear,
  password,
  confirmPassword,
  firstName,
  lastName,
  mailingList,
  company = null,
  signupCampaign = null,
  userType,
}) {
  const requestBody = {
    email,
    password1: password,
    password2: confirmPassword,
    first_name: firstName,
    second_name: lastName,
    birth_year: birthYear,
    newsletter_subscribed: mailingList,
    company,
    signup_campaign: signupCampaign,
    user_type: userType,
  };

  if (!environment.isNative) {
    const signUpData = await apiFetch(`/api/register/`, {
      method: 'POST',
      useTagsOnly: true,
      body: requestBody,
    });

    return signUpData;
  }

  const { sendMessageToReactNative } = useReceiveHandlerStore.getState();
  const { setAccessTokens } = useNativeStore.getState();
  if (!sendMessageToReactNative || !setAccessTokens) {
    throw new Error('Native bridge not available');
  }

  const challengeData: IntegrityCheck = await sendMessageToReactNative({
    action: 'GET_INTEGRITY_TOKEN',
    payload: {},
  }).then(res => {
    if (!res.ok) {
      throw new Error(res.error);
    }
    return res.data;
  });

  const signUpData = await apiFetch(`/api/register/${challengeData.platform}`, {
    method: 'POST',
    useTagsOnly: true,
    body: {
      ...requestBody,
      ...getIntegrityCheckRequestData(challengeData),
    },
  });

  await setAccessTokens(
    signUpData?.token_access || undefined,
    signUpData?.token_refresh || undefined,
  );

  return signUpData;
}

export const requestPasswordReset = async ({ email }) =>
  apiFetch(`/api/user/resetpw/`, {
    method: 'POST',
    useTagsOnly: true,
    body: {
      email,
    },
  });

export const resetPassword = async ({ password, token }) =>
  apiFetch(`/api/user/resetpw/confirm/`, {
    method: 'POST',
    useTagsOnly: true,
    body: {
      password,
      token,
    },
  });

export const verifyEmail = async ({ verificationCode }) =>
  apiFetch(`/api/user/verify/email/${verificationCode}`, {
    method: 'POST',
    useTagsOnly: true,
  });

export const resendVerificationEmail = async () =>
  apiFetch(`/api/user/verify/email_resend/`, {
    method: 'POST',
    useTagsOnly: true,
  });

export const setNewEmail = async ({ email }) =>
  apiFetch(`/api/user/change_email/`, {
    useTagsOnly: true,
    method: 'POST',
    body: { email },
  });

export const setNewPassword = async data =>
  apiFetch(`/api/user/changepw/`, {
    useTagsOnly: true,
    method: 'POST',
    body: data,
  });
