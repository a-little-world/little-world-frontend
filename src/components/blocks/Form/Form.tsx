import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import useSWR from 'swr';

import { completeForm, mutateUserData } from '../../../api';
import { API_OPTIONS_ENDPOINT, USER_ENDPOINT } from '../../../api/endpoints';
import { USER_FIELDS, USER_TYPES } from '../../../constants';
import { onFormError } from '../../../helpers/form';
import {
  EDIT_FORM_ROUTE,
  getAppRoute,
  PROFILE_ROUTE,
  sanitizeNext,
  USER_FORM_PARTNER_1,
} from '../../../router/routes';
import {
  ComponentTypes,
  getFormComponent,
} from '../../../userForm/formContent';
import getFormPage from '../../../userForm/formPages';
import ProfilePic from '../Profile/ProfilePic/ProfilePic';
import CheckboxGroupWithInput from '../WithInput/CheckboxGroupWithInput/CheckboxGroupWithInput';
import CheckboxWithInput from '../WithInput/CheckboxWithInput/CheckboxWithInput';
import RadioGroupWithInput from '../WithInput/RadioGroupWithInput/RadioGroupWithInput';
import SelectWithInput from '../WithInput/SelectWithInput/SelectWithInput';
import FormStep from './FormStep';
import {
  FormButtons,
  GroupedRow,
  StyledCard,
  StyledForm,
  StyledNote,
  StyledProgress,
  SubmitError,
  Title,
} from './styles';

const Form = () => {
  const { t } = useTranslation();

  const {
    control,
    clearErrors,
    getValues,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    setError,
    watch,
  } = useForm({ shouldUnregister: true });

  const { data: userData, mutate: mutateUserDataApi } = useSWR(USER_ENDPOINT, {
    revalidateOnMount: false,
    revalidateOnFocus: false,
  });
  const { data: apiOptions } = useSWR(API_OPTIONS_ENDPOINT, {
    revalidateOnMount: false,
    revalidateOnFocus: false,
  });
  const formOptions = apiOptions?.profile;

  const navigate = useNavigate();
  const location = useLocation();
  const paths = location.pathname.split('/');
  const slug = paths.slice(-1)[0];
  const isEditPath = paths[2] === EDIT_FORM_ROUTE;

  const { title, note, step, totalSteps, components, nextPage, prevPage } =
    getFormPage({
      slug,
      formOptions,
      userData: userData.profile,
      forceMatchEligible: userData.forceMatchEligible,
      isOnboarded: userData.isOnboarded,
      userFormCompleted: userData.userFormCompleted,
    });
  const isLastStep = step === totalSteps;

  // Carry a deep link (`/login?next=`) through the multi-step user form so the
  // destination the user followed is not lost after the required entry forms.
  const nextTarget = sanitizeNext(
    new URLSearchParams(location.search).get('next'),
  );
  const withNext = (route: string) =>
    nextTarget ? `${route}?next=${encodeURIComponent(nextTarget)}` : route;

  const onFormSuccess = async response => {
    let updatedUser = {
      ...userData,
      profile: { ...userData.profile, ...response },
    };
    if (isLastStep && !userData?.userFormCompleted) {
      updatedUser = await completeForm();
    }

    await mutateUserDataApi(updatedUser);

    const defaultTarget = getAppRoute(isEditPath ? PROFILE_ROUTE : nextPage);
    // The user form is the last required gate for learners (their nextPage is
    // the app home): send them on to the deep link they originally followed.
    // Volunteers still go through onboarding, which is a required gate itself.
    const target =
      !isEditPath && isLastStep && nextTarget && !nextPage
        ? nextTarget
        : withNext(defaultTarget);
    await navigate(target);
  };

  const handleBackClick = e => {
    e.preventDefault();
    reset({ values: {} });
    navigate(withNext(getAppRoute(isEditPath ? PROFILE_ROUTE : prevPage)));
  };

  const onError = e => {
    onFormError({ e, formFields: getValues(), setError });
  };

  const onFormSubmit = async data => {
    mutateUserData(data, onFormSuccess, onError);
  };

  const renderComponent = component => {
    // ProfilePic updates multiple data fields
    if (component?.type === ComponentTypes.picture)
      return (
        <ProfilePic
          key={ProfilePic.name}
          control={control}
          setValue={setValue}
          setError={setError}
          clearErrors={clearErrors}
        />
      );

    if (component?.type === ComponentTypes.radioWithInput)
      return (
        <RadioGroupWithInput
          key={`${RadioGroupWithInput.name} ${component?.id}`}
          control={control}
          {...component}
        />
      );

    if (component?.type === ComponentTypes.selectWithInput)
      return (
        <SelectWithInput
          key={SelectWithInput.name}
          control={control}
          {...component}
        />
      );

    if (component?.type === ComponentTypes.checkboxWithInput)
      return (
        <CheckboxWithInput
          key={CheckboxWithInput.name}
          control={control}
          {...component}
        />
      );

    if (component?.type === ComponentTypes.checkboxGroupWithInput)
      return (
        <CheckboxGroupWithInput
          key={CheckboxGroupWithInput.name}
          control={control}
          {...component}
        />
      );

    const displayWarning =
      component.type === ComponentTypes.warning &&
      (component.alwaysVisible ||
        (watch(component.dataField) &&
          !component.allowedValues?.includes(watch(component.dataField))));

    const warningTypeButHidden =
      component.type === ComponentTypes.warning && !displayWarning;

    return warningTypeButHidden ? null : (
      <FormStep
        key={`FormStep Component ${component?.dataField}`}
        control={control}
        content={getFormComponent(component, t)}
      />
    );
  };

  const renderComponents = () => {
    const result = [];
    let groupBuffer = [];

    components.forEach((component, index) => {
      if (component.grouped) {
        groupBuffer.push(renderComponent(component));
      } else {
        // If we have grouped components in buffer, render them first
        if (groupBuffer.length > 0) {
          result.push(
            <GroupedRow key={`group-${component.dataField || index}`}>
              {groupBuffer}
            </GroupedRow>,
          );

          groupBuffer = [];
        }

        // Render current ungrouped component
        result.push(renderComponent(component));
      }
    });

    // Don't forget any remaining grouped components
    if (groupBuffer.length > 0) {
      result.push(<GroupedRow key="group-final">{groupBuffer}</GroupedRow>);
    }

    return result;
  };

  // Determine which error to display (prioritize server errors, then field errors)
  const serverError = errors?.root?.serverError;
  const imageError = errors?.[USER_FIELDS.image];
  const displayError = serverError || imageError;

  const lastStepButtonText = userData?.isOnboarded
    ? 'complete'
    : userData?.profile?.user_type === USER_TYPES.learner
      ? 'to_appointment_booking'
      : 'to_onboarding';

  const noBackButton =
    Boolean(!prevPage) ||
    (userData?.userFormCompleted && slug === USER_FORM_PARTNER_1);

  return (
    <StyledCard>
      <Title tag="h2" type={TextTypes.Heading4}>
        {t(title)}
      </Title>
      <StyledForm onSubmit={handleSubmit(onFormSubmit)}>
        {step && !isEditPath && (
          <StyledProgress max={totalSteps} value={step} />
        )}
        {note && <StyledNote>{t(note)}</StyledNote>}
        {renderComponents()}
        <SubmitError $visible={!!displayError}>
          {t(displayError?.message)}
        </SubmitError>
        <FormButtons $onlyOneBtn={noBackButton}>
          {!noBackButton && (
            <Button
              appearance={ButtonAppearance.Secondary}
              onClick={handleBackClick}
              size={ButtonSizes.Small}
              type="button"
            >
              {t('form.btn_back')}
            </Button>
          )}
          <Button type="submit" size={ButtonSizes.Small}>
            {t(`form.btn_${isLastStep ? lastStepButtonText : 'next'}`)}
          </Button>
        </FormButtons>
      </StyledForm>
    </StyledCard>
  );
};

export default Form;
