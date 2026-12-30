import { useMemo } from 'react';

import {
  Button,
  ButtonVariations,
  DashboardIcon,
  HeartIcon,
  LogoutIcon,
  MessageIcon,
  ProfileIcon,
  QuestionIcon,
  SettingsIcon,
  StackIcon,
  UserSearchIcon,
} from '@a-little-world/little-world-design-system';
import { reduce } from 'lodash';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import styled, { css, useTheme } from 'styled-components';
import useSWR from 'swr';

import { logout } from '../../api';
import {
  CHATS_ENDPOINT,
  NOTIFICATIONS_ENDPOINT,
  USER_ENDPOINT,
} from '../../api/endpoints';
import { unregisterFirebaseDeviceToken } from '../../firebase-util';
import {
  COMMUNITY_EVENTS_ROUTE,
  FORUMS_ROUTE,
  getAppRoute,
  HELP_CONTACT_ROUTE,
  HELP_ROUTE,
  isActiveRoute,
  MESSAGES_ROUTE,
  OUR_WORLD_ROUTE,
  PROFILE_ROUTE,
  RANDOM_CALLS_ROUTE,
  RESOURCES_ROUTE,
  SETTINGS_ROUTE,
} from '../../router/routes';
import Logo from '../atoms/Logo';
import MenuLink, { MenuLinkText } from '../atoms/MenuLink';
import ScrollFade from '../atoms/ScrollFade';

const SIDEBAR_WIDTH_MOBILE = '192px';
const SIDEBAR_WIDTH_DESKTOP = '174px';

const SidebarContainer = styled.nav`
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  box-shadow: 1px 2px 5px rgb(0 0 0 / 7%);
  background: ${({ theme }) => theme.color.surface.primary};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  width: ${SIDEBAR_WIDTH_MOBILE};
  height: auto;
  position: fixed;
  top: 0;
  bottom: 0;
  z-index: 3;
  margin: 0;
  left: ${({ $visibleOnMobile }) => ($visibleOnMobile ? '0' : '-100%')};
  transition: left 0.4s;
  padding: ${({ theme }) => `${theme.spacing.medium} 0 0 0`};

  ${({ theme, $isVH }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      position: relative;
      margin-bottom: auto;
      width: ${SIDEBAR_WIDTH_DESKTOP};
      border-radius: ${theme.radius.xlarge};
      overflow-y: visible;
      left: 0;

      ${$isVH &&
      css`
        flex-shrink: 0;
        min-height: 0;
        max-height: 100%;
        overflow: hidden;
      `}
    }
  `};
`;

const StyledLogo = styled(Logo)`
  margin-bottom: ${({ theme }) => theme.spacing.xxsmall};
  padding: 0 ${({ theme }) => theme.spacing.medium};
`;

const SidebarContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  overflow-y: auto;
  position: relative;
  width: 100%;
  /* Sized by flex rather than a percentage height. ScrollFade's wrapper takes its own
     height from the flex algorithm, which is not a definite height to take 100% of,
     and flex sizing is also the only kind that counts this padding as part of the box
     without a border-box reset. min-height: 0 is what lets it shrink far enough to
     scroll — overflow-y already zeroes the automatic minimum, but only while this is
     a flex item. */
  flex: 1;
  min-height: 0;
  padding: ${({ theme }) =>
    `${theme.spacing.xxsmall} ${theme.spacing.medium} ${theme.spacing.medium}`};
`;

const LogoutButton = styled(Button)`
  flex-shrink: 0;
`;

const MobileOverlay = styled.div`
  opacity: ${({ $visibleOnMobile }) => ($visibleOnMobile ? 1 : 0)};
  pointer-events: none;
  display: ${({ $visibleOnMobile }) => ($visibleOnMobile ? 'block' : 'none')};
  background: rgb(0 0 0 / 30%);
  z-index: 2;
  position: fixed;
  inset: 0;
  pointer-events: all;
  transition: opacity 0.5s;

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      display: none;
    }
  `};
`;

function Sidebar({ isVH, sidebarMobile }) {
  const location = useLocation();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useTheme();

  let startPath = getAppRoute('');
  if (getAppRoute(COMMUNITY_EVENTS_ROUTE) === location.pathname) {
    startPath = getAppRoute(COMMUNITY_EVENTS_ROUTE);
  }
  if (getAppRoute(RANDOM_CALLS_ROUTE) === location.pathname) {
    startPath = getAppRoute(RANDOM_CALLS_ROUTE);
  }

  const { data: notifications } = useSWR(NOTIFICATIONS_ENDPOINT);
  const { data: chats } = useSWR(CHATS_ENDPOINT);
  const { data: user } = useSWR(USER_ENDPOINT);
  const canOpenManagementPanel = Boolean(user?.canOpenManagementPanel);

  const buttonData = useMemo(
    () => [
      {
        label: 'start',
        path: startPath,
        Icon: DashboardIcon,
      },
      {
        label: 'messages',
        path: getAppRoute(MESSAGES_ROUTE),
        Icon: MessageIcon,
      },
      {
        label: 'forum',
        path: getAppRoute(FORUMS_ROUTE),
        Icon: MessageIcon,
      },
      {
        label: 'my_profile',
        path: getAppRoute(PROFILE_ROUTE),
        Icon: ProfileIcon,
      },
      {
        label: 'resources',
        path: getAppRoute(RESOURCES_ROUTE),
        Icon: StackIcon,
      },
      {
        label: 'about_us',
        path: getAppRoute(OUR_WORLD_ROUTE),
        Icon: HeartIcon,
      },
      {
        label: 'help',
        path: getAppRoute(HELP_CONTACT_ROUTE),
        activePath: getAppRoute(HELP_ROUTE),
        Icon: QuestionIcon,
      },
      {
        label: 'settings',
        path: getAppRoute(SETTINGS_ROUTE),
        Icon: SettingsIcon,
      },
      ...(canOpenManagementPanel
        ? [
            {
              label: 'management',
              path: '/matching/',
              Icon: UserSearchIcon,
              reloadDocument: true,
            },
          ]
        : []),
      {
        label: 'log_out',
        clickEvent: async () => {
          try {
            await unregisterFirebaseDeviceToken();
          } catch (_e) {
            // ignore
          }
          logout(navigate);
        },
      },
    ],
    [canOpenManagementPanel, startPath, navigate],
  );

  const [showSidebarMobile, setShowSidebarMobile] = [
    sidebarMobile?.get,
    sidebarMobile?.set,
  ];

  const unread = {
    notifications: notifications?.unread?.results.filter(
      ({ status }) => status === 'unread',
    ),
    messages: reduce(chats?.results, (sum, chat) => sum + chat.unread_count, 0),
  };

  return (
    <>
      <SidebarContainer
        $visibleOnMobile={showSidebarMobile}
        $isVH={isVH && !showSidebarMobile}
      >
        <StyledLogo asLink />
        {/* Always filling, unlike $isVH: those styles are scoped to the desktop media
            query, but this prop is not, and the container bounds its height on mobile
            too (fixed, top and bottom pinned). Harmless where it does not: a
            content-height container has no free space to grow into, so every child
            stays at its content size. */}
        <ScrollFade axis="vertical" fill>
          <SidebarContent>
            {buttonData.map(
              ({
                label,
                path,
                activePath,
                clickEvent,
                Icon,
                reloadDocument,
              }) => {
                const isActive = isActiveRoute(
                  location.pathname,
                  activePath ?? path,
                );
                const unreadCount = unread[label] ?? 0;

                return typeof clickEvent === typeof undefined ? (
                  <MenuLink
                    to={path}
                    key={label}
                    active={isActive}
                    Icon={Icon}
                    text={t(`nbs_${label}`)}
                    unreadCount={unreadCount}
                    reloadDocument={reloadDocument}
                  />
                ) : (
                  <LogoutButton
                    key={label}
                    type="button"
                    variation={ButtonVariations.Stacked}
                    onClick={clickEvent}
                  >
                    <LogoutIcon
                      color={theme.color.text.tertiary}
                      width={32}
                      height={32}
                    />
                    <MenuLinkText>{t(`nbs_${label}`)}</MenuLinkText>
                  </LogoutButton>
                );
              },
            )}
          </SidebarContent>
        </ScrollFade>
      </SidebarContainer>
      <MobileOverlay
        onClick={() => setShowSidebarMobile(false)}
        $visibleOnMobile={showSidebarMobile}
      />
    </>
  );
}

export default Sidebar;
