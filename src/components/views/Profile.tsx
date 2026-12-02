import { useEffect, useState } from 'react';

import {
  MultiSelect,
  MultiSelectVariants,
  StatusTypes,
  Tags,
  Text,
  TextAreaSize,
} from '@a-little-world/little-world-design-system';
import { TFunction } from 'i18next';
import { isEmpty } from 'lodash';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';

import {
  API_OPTIONS_ENDPOINT,
  MATCHES_ENDPOINT,
  USER_ENDPOINT,
} from '../../api/endpoints';
import { mutateUserData } from '../../api/index';
import { fetchUserMatch } from '../../api/matches';
import { fetchProfile } from '../../api/profile';
import { COUNTRIES, USER_TYPES } from '../../constants/index';
import { revalidateMatches } from '../../features/swr';
import { onFormError } from '../../helpers/form';
import useSystemModalBlocker from '../../hooks/useSystemModalBlocker';
import { EDIT_FORM_ROUTE, getAppRoute } from '../../router/routes';
import {
  ComponentTypes,
  formatDataField,
  getFormComponent,
} from '../../userForm/formContent';
import {
  constructCheckboxes,
  restrictedLangLevels,
} from '../../userForm/formPages';
import Modal from '../atoms/Modal';
import PageHeader from '../atoms/PageHeader';
import PartnerActionCard from '../blocks/Cards/PartnerActionCard';
import ProfileCard from '../blocks/Cards/ProfileCard';
import FormStep from '../blocks/Form/FormStep';
import ProfileDetail from '../blocks/Profile/ProfileDetail';
import ProfileEditor from '../blocks/Profile/ProfileEditor';
import {
  PageContent,
  TextField,
  TopDetails,
  Warning,
} from '../blocks/Profile/styles';

const getProfileFields = ({
  profile,
  formOptions,
  t,
  isSelf,
  selfAvailability,
}: {
  t: TFunction;
  profile: any;
  formOptions: any;
  isSelf: boolean;
  selfAvailability: any;
}) => ({
  description: getFormComponent(
    {
      type: ComponentTypes.textArea,
      dataField: 'description',
      currentValue: profile.description,
      getProps: (trans: TFunction) => ({
        errorRules: { required: trans('validation.required') },
        size: TextAreaSize.Large,
      }),
    },
    t,
  ),
  interests: getFormComponent(
    {
      type: ComponentTypes.multiSelection,
      currentValue: profile.interests,
      dataField: 'interests',
      formData: formOptions?.interests,
      getProps: (trans: TFunction) => ({
        label: trans('interests.selection_label'),
        labelTooltip: trans('interests.selection_tooltip'),
      }),
    },
    t,
  ),
  availability: getFormComponent(
    {
      type: ComponentTypes.checkboxGrid,
      dataField: 'availability',
      currentValue: profile?.availability,
      getProps: (trans: TFunction) => ({
        label: trans('availability.label'),
        labelTooltip: trans('availability.tooltip'),
        columnHeadings: Array(8)
          .fill()
          .map((_, index) => trans(`availability.column${index + 1}`)),
        rowHeadings: Array(7)
          .fill()
          .map((_, index) => trans(`availability.row${index + 1}`)),
        checkboxesByColumn: constructCheckboxes(
          formOptions?.availability,
          trans,
        ),
        preSelected: profile?.availability,
        readOnly: !isSelf,
        highlightCells: isSelf ? undefined : selfAvailability,
        legendText: trans('availability.legend_text'),
      }),
    },
    t,
  ),
  lang_skill: getFormComponent(
    {
      type: ComponentTypes.multiSelect,
      dataField: 'lang_skill',
      currentValue: profile.lang_skill,
      getProps: (trans: TFunction) => ({
        addMoreLabel: trans('self_info.language_add_more'),
        label: trans('self_info.language_skills_label'),
        labelTooltip: trans('self_info.language_skills_tooltip'),
        maxSegments: 8,
        variant: MultiSelectVariants.Combobox,
        inModal: true,
        restrictions:
          profile?.user_type === USER_TYPES.volunteer
            ? { german: restrictedLangLevels }
            : {},
        firstSelect: {
          dataField: 'lang',
          ariaLabel: trans('self_info.language_selector_label'),
          placeholder: trans('self_info.language_selector_placeholder'),
          options: formatDataField(formOptions?.lang_skill.lang, trans),
          values: profile?.lang_skill?.map(el => el.lang),
          lockedValue: 'german',
          errors: [],
        },
        secondSelect: {
          dataField: 'level',
          ariaLabel: trans('self_info.language_level_label'),
          placeholder: trans('self_info.language_level_placeholder'),
          options: formatDataField(formOptions?.lang_skill.level, trans),
          values: profile?.lang_skill?.map(el => el.level),
          errors: [],
        },
      }),
    },
    t,
  ),
});

function Profile() {
  const { t } = useTranslation();
  const { userId } = useParams();
  const navigate = useNavigate();
  const { control, getValues, handleSubmit, setError, watch } = useForm();

  const formOptions = useSWR(API_OPTIONS_ENDPOINT).data?.profile;

  const [editingField, setEditingField] = useState(null);
  useSystemModalBlocker(Boolean(editingField), 'profile-edit-field');
  const [partnerActionData, setPartnerActionData] = useState(null);
  useSystemModalBlocker(Boolean(partnerActionData), 'profile-partner-action');

  const { data: matches } = useSWR(MATCHES_ENDPOINT);
  const match = !matches
    ? undefined
    : [
        ...matches.support.results,
        ...matches.confirmed.results,
        ...(matches.unconfirmed?.results ?? []),
      ].find(m => m.partner.id === userId);

  const { data: user } = useSWR(USER_ENDPOINT);
  const isSelf = user?.id === userId || !userId;

  const [profile, setProfile] = useState(
    isSelf ? user?.profile : match?.partner,
  );

  const [profileFields, setProfileFields] = useState(
    profile && formOptions
      ? getProfileFields({
          profile,
          formOptions,
          t,
          isSelf,
          selfAvailability: user?.profile?.availability,
        })
      : {},
  );

  // The last partner the profile endpoint returned, with the id it was asked
  // for. A deactivated partner comes back censored (id "censored"), so the
  // partner's own id can't tell us the fetch is done; this can, and stops it
  // from repeating.
  const [fetched, setFetched] = useState<{
    userId: string;
    partner: typeof profile;
  } | null>(null);
  const fetchedPartner =
    fetched && fetched.userId === userId ? fetched.partner : null;
  const matchPartner = match?.partner;

  useEffect(() => {
    if (isSelf || !userId || matchPartner || fetchedPartner) {
      return undefined;
    }

    let cancelled = false;
    fetchProfile({ userId })
      .then(data => {
        if (!cancelled) setFetched({ userId, partner: data.match.partner });
      })
      .catch(error => {
        if (!cancelled) throw error;
      });

    return () => {
      cancelled = true;
    };
  }, [isSelf, userId, matchPartner, fetchedPartner]);

  const profileTitle = isSelf
    ? t('profile.self_profile_title')
    : t('profile.match_profile_title', { userName: profile?.first_name });

  const onError = e => {
    onFormError({ e, formFields: getValues(), setError });
  };

  const onFormSuccess = () => {
    mutate(USER_ENDPOINT);
  };

  const onFormSubmit = data => {
    mutateUserData(data, onFormSuccess, onError);
  };

  useEffect(() => {
    if (isSelf) {
      if (user?.profile) setProfile(user.profile);
      else setProfile(current => (current?.id ? undefined : current));
      return;
    }

    if (match?.partner) {
      setProfile(match.partner);
      return;
    }

    if (fetchedPartner) {
      setProfile(fetchedPartner);
      return;
    }

    // Keep the partner already on screen while their match row is still settling.
    setProfile(current => (current?.id === userId ? current : undefined));
  }, [isSelf, user, match, userId, fetchedPartner]);

  useEffect(() => {
    if (profile && formOptions)
      setProfileFields(
        getProfileFields({
          profile,
          formOptions,
          t,
          isSelf,
          selfAvailability: user?.profile?.availability,
        }),
      );
  }, [profile, formOptions]);

  useEffect(() => {
    const subscription = watch(() => handleSubmit(onFormSubmit)());
    return () => subscription.unsubscribe();
  }, [handleSubmit, watch]);

  useEffect(() => {
    if (!isSelf && !match) {
      fetchUserMatch({
        userId,
        onSuccess: revalidateMatches,
        onError: error => console.error(error),
      });
    }
  }, [isSelf, match, userId]);

  const profileForPage =
    profile &&
    (isSelf ? !profile.id : profile.id === userId || profile === fetchedPartner)
      ? profile
      : undefined;

  if (isEmpty(profileForPage) || isEmpty(profileFields)) return null;

  const selectedInterests = formOptions?.interests
    ?.filter(option => profile.interests.includes(option.value))
    .map(interest => t(interest.tag));

  return (
    <>
      <PageHeader canGoBack={!isSelf} text={profileTitle} />
      <PageContent>
        <TopDetails>
          <ProfileCard
            chatId={match?.chatId}
            matchId={match?.id}
            userPk={userId}
            profile={profile}
            isSelf={isSelf}
            isMatch={Boolean(match) && !match?.partner?.isSupport}
            isSupport={Boolean(match?.partner?.isSupport)}
            isOnline={Boolean(match?.partner?.isOnline)}
            onProfile
            openPartnerModal={setPartnerActionData}
            bothActiveCallMinutes={match?.both_active_call_minutes}
            successMinutes={match?.success_minutes}
            progressNudge={match?.progress_nudge}
            openEditImage={() =>
              navigate(getAppRoute(`${EDIT_FORM_ROUTE}/picture`))
            }
          />
          <ProfileDetail
            editable={isSelf}
            content={profileFields.description}
            setEditingField={setEditingField}
            fieldIsFlex
          >
            <TextField>{profile.description}</TextField>
          </ProfileDetail>
        </TopDetails>

        <ProfileDetail
          description={
            isSelf ? t('profile.availability_instructions') : undefined
          }
          editable={false}
          content={profileFields.availability}
          setEditingField={setEditingField}
        >
          {isSelf && profile.country_of_residence !== COUNTRIES.DE && (
            <Warning type={StatusTypes.Warning} visible withBorder>
              {t('availability.info_text')}
            </Warning>
          )}
          <FormStep control={control} content={profileFields.availability} />
        </ProfileDetail>
        <ProfileDetail
          editable={isSelf}
          content={profileFields.interests}
          setEditingField={setEditingField}
        >
          <Tags content={selectedInterests} />
        </ProfileDetail>
        <ProfileDetail
          editable={isSelf}
          content={profileFields.lang_skill}
          setEditingField={setEditingField}
        >
          {profile.lang_skill?.length ? (
            <MultiSelect
              {...profileFields.lang_skill}
              locked
              label={undefined}
            />
          ) : (
            <Text>
              {t(`profile.lang_skill${isSelf ? '_self' : ''}_undefined`)}
            </Text>
          )}
        </ProfileDetail>
      </PageContent>
      <Modal
        open={!!editingField}
        onClose={() => setEditingField(null)}
        label={
          editingField
            ? t(
                `profile.editor_title_${(profileFields as Record<string, any>)[editingField]?.dataField}`,
              )
            : undefined
        }
      >
        <ProfileEditor
          onClose={() => setEditingField(null)}
          field={editingField}
          content={profileFields[editingField]}
        />
      </Modal>
      <Modal
        open={Boolean(partnerActionData)}
        onClose={() => setPartnerActionData(null)}
      >
        {!!partnerActionData && (
          <PartnerActionCard
            data={partnerActionData}
            onClose={() => setPartnerActionData(null)}
          />
        )}
      </Modal>
    </>
  );
}

export default Profile;
