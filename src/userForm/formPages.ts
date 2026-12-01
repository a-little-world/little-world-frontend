import {
  ContentTypes,
  InputWidth,
  MultiSelectVariants,
  TextArea,
  TextAreaSize,
} from '@a-little-world/little-world-design-system';
import { isBoolean } from 'lodash';

import { COUNTRIES, LANGUAGES, TARGET_GROUPS, USER_TYPES } from '../constants';
import { ONBOARDING_ROUTE, USER_FORM_ROUTES } from '../router/routes';
import { ComponentTypes, formatDataField } from './formContent';

const columnKeys = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
export const restrictedLangLevels = ['level-3', 'level-4'];

const NUM_STEPS_VOL = 8;
const NUM_STEPS_LEARNER = 8;

const getSteps = userType =>
  userType === USER_TYPES.volunteer ? NUM_STEPS_VOL : NUM_STEPS_LEARNER;

export const constructCheckboxes = (options, t) =>
  columnKeys.map(key =>
    options[key].map(({ value, tag }) => ({ name: t(tag), value, key })),
  );

const jobSearchOptions = [
  {
    tag: 'job_search.searching_label',
    value: 'true',
  },
  { tag: 'job_search.not_searching_label', value: 'false' },
];
// Object containing valid form pages, where key = route
const formPages = {
  'user-type': ({ options, userData }) => ({
    title: 'user_type.title',
    note: 'user_type.info_text',
    step: 1,
    totalSteps: getSteps(userData?.user_type),
    nextPage: USER_FORM_ROUTES.SELF_INFO_1,
    components: [
      {
        type: ComponentTypes.panelSelector,
        currentValue: userData?.user_type,
        dataField: 'user_type',
        formData: options?.user_type,
      },
    ],
  }),
  'self-info-1': ({
    options,
    userData,
    forceMatchEligible,
    isOnboarded,
    userFormCompleted,
  }) => ({
    title: 'self_info.title',
    step: 2,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.USER_TYPE,
    nextPage: USER_FORM_ROUTES.INTERESTS,
    components: [
      {
        type: ComponentTypes.select,
        currentValue: userData?.gender,
        dataField: 'gender',
        formData: options?.gender,
        getProps: t => ({
          label: t('self_info.gender_label'),
          labelTooltip: t('self_info.gender_tooltip'),
          errorRules: { required: t('validation.required') },
        }),
      },
      // Asked until the form is first finished; afterwards an onboarded user changes them through
      // support. A converted partner guest is onboarded but has not filled the form yet.
      ...(!isOnboarded || !userFormCompleted
        ? [
            {
              type: ComponentTypes.combobox,
              currentValue: userData?.country_of_residence,
              dataField: 'country_of_residence',
              formData: options?.country_of_residence,
              pinValue: COUNTRIES.DE,
              grouped: true,
              getProps: t => ({
                label: t('self_info.country_of_residence_label'),
                labelTooltip:
                  userData?.user_type === USER_TYPES.volunteer
                    ? null
                    : t('self_info.country_of_residence_tooltip'),
                errorRules: { required: t('validation.required') },
              }),
            },
            {
              type: ComponentTypes.textInput,
              currentValue: userData?.postal_code,
              dataField: 'postal_code',
              formData: options?.postal_code,
              grouped: true,
              getProps: t => ({
                label: t('self_info.post_code_label'),
                labelTooltip: t('self_info.post_code_tooltip'),
                width: InputWidth.Small,
              }),
            },
          ]
        : []),
      ...(userData?.user_type === USER_TYPES.volunteer
        ? []
        : [
            ...(forceMatchEligible === false
              ? [
                  {
                    type: ComponentTypes.warning,
                    dataField: 'country_of_residence',
                    allowedValues: [COUNTRIES.DE],
                    getProps: t => ({
                      children: t('self_info.country_of_residence_warning'),
                    }),
                  },
                ]
              : []),
            {
              type: ComponentTypes.checkboxGroupWithInput,
              checkboxGroup: {
                currentValue: userData?.target_groups,
                dataField: 'target_groups',
                formData: options?.target_groups,
                getProps: t => ({
                  heading: t('self_info.target_group_label'),
                  errorRules: { required: t('validation.required') },
                }),
                textInputVal: TARGET_GROUPS.other,
              },
              textInput: {
                currentValue: userData?.other_target_group,
                dataField: 'other_target_group',
                getProps: t => ({
                  label: t('self_info.other_target_group_label'),
                  labelTooltip: t('self_info.target_group_tooltip'),
                  width: InputWidth.Medium,
                }),
              },
            },
          ]),
      {
        type: ComponentTypes.multiSelect,
        currentValue: userData?.lang_skill,
        dataField: 'lang_skill',
        getProps: t => ({
          addMoreLabel: t('self_info.language_add_more'),
          label: t('self_info.language_skills_label'),
          labelTooltip: t('self_info.language_skills_tooltip'),
          maxSegments: 8,
          variant: MultiSelectVariants.Combobox,
          restrictions:
            userData?.user_type === USER_TYPES.volunteer
              ? { german: restrictedLangLevels }
              : {},
          firstSelect: {
            dataField: 'lang',
            ariaLabel: t('self_info.language_selector_label'),
            placeholder: t('self_info.language_selector_placeholder'),
            options: formatDataField(options?.lang_skill.lang, t),
            values: userData?.lang_skill?.map(el => el.lang),
            lockedValue: 'german',
            errors: [],
          },
          secondSelect: {
            dataField: 'level',
            ariaLabel: t('self_info.language_level_label'),
            placeholder: t('self_info.language_level_placeholder'),
            options: formatDataField(options?.lang_skill.level, t),
            values: userData?.lang_skill?.map(el => el.level),
            errors: [],
          },
        }),
      },
    ],
  }),
  interests: ({ options, userData }) => ({
    title: 'interests.title',
    note: 'interests.info_text',
    step: 3,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.SELF_INFO_1,
    nextPage: USER_FORM_ROUTES.PICTURE,
    components: [
      {
        type: ComponentTypes.multiSelection,
        currentValue: userData?.interests,
        dataField: 'interests',
        formData: options?.interests,
        getProps: t => ({
          label: t('interests.selection_label'),
          labelTooltip: t('interests.selection_tooltip'),
          errorRules: { required: t('validation.required') },
        }),
      },
      {
        type: ComponentTypes.textArea,
        formData: options?.description,
        currentValue: userData?.description,
        dataField: 'description',
        getProps: t => ({
          label: t('interests.description_label'),
          labelTooltip: t('interests.description_tooltip'),
          placeholder: t(
            `interests.description_placeholder_${userData?.user_type}`,
          ),
          size: TextAreaSize.Medium,
        }),
      },
    ],
  }),
  picture: ({ userData }) => ({
    title: 'profile_pic.title',
    step: 4,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.INTERESTS,
    nextPage: USER_FORM_ROUTES.PARTNER_1,
    components: [{ type: ComponentTypes.picture }],
  }),
  'partner-1': ({ options, userData }) => ({
    title: 'partner1.title',
    note: 'partner1.info_text',
    step: 5,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.PICTURE,
    nextPage: USER_FORM_ROUTES.AVAILABILITY,
    components: [
      ...(userData?.user_type === USER_TYPES.volunteer
        ? [
            {
              type: ComponentTypes.radio,
              currentValue: userData?.target_group,
              dataField: 'target_group',
              formData: options?.target_group,
              getProps: t => ({
                label: t('partner1.target_group'),
                errorRules: { required: t('validation.required') },
              }),
            },
          ]
        : []),
      {
        type: ComponentTypes.radio,
        currentValue: userData?.partner_gender,
        dataField: 'partner_gender',
        formData: options?.partner_gender,
        getProps: t => ({
          label: t('partner1.partner_gender'),
          errorRules: { required: t('validation.required') },
        }),
      },
      {
        type: ComponentTypes.infoText,
        getProps: t => ({
          children: t('partner1.preference_note'),
          center: false,
          withIcon: false,
        }),
      },
    ],
  }),
  availability: ({ options, userData }) => ({
    title: 'availability.title',
    step: 6,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.PARTNER_1,
    nextPage: USER_FORM_ROUTES.NOTIFICATIONS,
    components: [
      {
        type: ComponentTypes.text,
        getProps: t => ({ children: t('availability.description') }),
      },
      {
        type: ComponentTypes.warning,
        alwaysVisible: userData?.country_of_residence !== COUNTRIES.DE,
        dataField: 'country_of_residence',
        getProps: t => ({
          children: t('availability.info_text'),
        }),
      },
      {
        type: ComponentTypes.checkboxGrid,
        currentValue: userData?.availability,
        dataField: 'availability',
        formData: options?.availability,
        getProps: t => ({
          label: t('availability.label'),
          labelTooltip: t('availability.tooltip'),
          columnHeadings: Array(8)
            .fill()
            .map((_, index) => t(`availability.column${index + 1}`)),
          rowHeadings: Array(7)
            .fill()
            .map((_, index) => t(`availability.row${index + 1}`)),
          checkboxesByColumn: constructCheckboxes(options?.availability, t),
          preSelected: userData?.availability,
          errorRules: { required: t('validation.required') },
        }),
      },
    ],
  }),
  notifications: ({ options, userData, forceMatchEligible }) => ({
    title: 'user_form_notifications.title',
    step: 7,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.AVAILABILITY,
    nextPage: USER_FORM_ROUTES.CONDITIONS,
    components: [
      {
        type: ComponentTypes.text,
        getProps: t => ({
          children: t('user_form_notifications.description'),
          bold: true,
        }),
      },
      {
        type: ComponentTypes.radioWithInput,
        id: 'notify_channel',
        radioGroup: {
          currentValue: forceMatchEligible ? 'sms' : userData?.notify_channel,
          dataField: 'notify_channel',
          formData: forceMatchEligible
            ? [options?.notify_channel?.find(item => item.value === 'sms')]
            : options?.notify_channel,
          textInputVal: forceMatchEligible
            ? options?.notify_channel?.find(item => item.value === 'sms')?.value
            : options?.notify_channel?.[1]?.value,
          getProps: t => ({
            errorRules: { required: t('validation.required') },
          }),
        },
        textInput: {
          currentValue: userData?.phone_mobile,
          dataField: 'phone_mobile',
          getProps: t => ({
            label: t('user_form_notifications.phone_number_label'),
            labelTooltip: t('user_form_notifications.phone_number_tooltip'),
            type: 'tel',
            onlyCountries: forceMatchEligible ? undefined : [LANGUAGES.de],
            width: InputWidth.Medium,
            errorRules: { required: t('validation.required') },
          }),
          infoText: 'user_form_notifications.info',
        },
      },
      ...(userData?.user_type === USER_TYPES.volunteer
        ? []
        : [
            {
              type: ComponentTypes.radioWithInput,
              id: 'job_search',
              radioGroup: {
                currentValue: isBoolean(userData?.job_search) // radioGroup doesn't work with boolean values
                  ? userData?.job_search.toString()
                  : userData?.job_search,
                dataField: 'job_search',
                formData: jobSearchOptions,
                textInputVal: jobSearchOptions[0].value,
                getProps: t => ({
                  label: t('job_search.label'),
                  labelTooltip: t('job_search.label_tooltip'),
                  errorRules: { required: t('validation.required') },
                }),
              },
              textInput: {
                Component: TextArea,
                currentValue: userData?.job_skill_description,
                dataField: 'job_skill_description',
                getProps: t => ({
                  label: t('job_search.skills_label'),
                  placeholder: t('job_search.skills_placeholder'),
                  size: TextAreaSize.Medium,
                }),
              },
            },
          ]),
    ],
  }),
  conditions: ({ userData }) => ({
    title: 'conditions.title',
    note: 'conditions.info_text',
    step: 8,
    totalSteps: getSteps(userData?.user_type),
    prevPage: USER_FORM_ROUTES.NOTIFICATIONS,
    nextPage:
      userData?.user_type === USER_TYPES.volunteer ? ONBOARDING_ROUTE : '',
    components: [
      {
        type: ComponentTypes.textContent,
        getProps: t => ({
          content: [
            { type: ContentTypes.Emphasize, text: t('conditions.heading') },
            {
              type: ContentTypes.List,
              listItems: [
                t('conditions.point1'),
                t('conditions.point2'),
                t('conditions.point3'),
                t('conditions.point4'),
              ],
            },
            { type: ContentTypes.Paragraph, text: t('conditions.disclaimer') },
          ],
          marginBottom: '12px',
        }),
      },
      {
        type: ComponentTypes.checkbox,
        currentValue: userData?.liability_accepted,
        dataField: 'liability_accepted',
        getProps: t => ({
          label: t('conditions.checkbox_label'),
          errorRules: { required: t('validation.required') },
          id: 'conditions checkbox',
        }),
      },
    ],
  }),
};

const getFormPage = ({
  slug,
  formOptions,
  userData,
  forceMatchEligible,
  isOnboarded,
  userFormCompleted,
}) =>
  formPages[slug]({
    options: formOptions,
    userData,
    forceMatchEligible,
    isOnboarded,
    userFormCompleted,
  });

export default getFormPage;
