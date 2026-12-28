/* eslint-disable jsx-a11y/media-has-caption */
import { useCallback, useState } from 'react';

import {
  Button,
  ButtonVariations,
  FullScreenExitIcon,
  FullScreenIcon,
  Gradients,
  MessageIcon,
  MessageWithQuestionIcon,
  PhoneIcon,
  ScreenShareIcon,
  ScreenShareStopIcon,
  tokens,
  Tooltip,
  TranslatorIcon,
} from '@a-little-world/little-world-design-system';
import {
  MediaDeviceMenu,
  TrackToggle,
  useDisconnectButton,
  useLocalParticipant,
} from '@livekit/components-react';
import { LocalAudioTrack, LocalVideoTrack, Track } from 'livekit-client';
import { useTranslation } from 'react-i18next';
import styled, { css, useTheme } from 'styled-components';

import { environment } from '../../../environment';
import useIsBelowBreakpoint from '../../../hooks/useIsBelowBreakpoint';
import useMediaQuery from '../../../hooks/useMediaQuery';
import Timer from '../../atoms/Timer';
import UnreadDot from '../../atoms/UnreadDot';
import {
  DESKTOP,
  MEDIA_DEVICE_MENU_CSS,
  SINGLE_CONTROL_BAR,
} from '../../views/VideoCall.styles';

const TOGGLE_BACKGROUND = tokens.color.theme.light.surface.quaternary;
const TOGGLE_BACKGROUND_DENIED = '#ea4335';
const TOGGLE_BACKGROUND_DENIED_HOVER = '#cd3a2e';

const Bar = styled.div<{ $position: 'top' | 'bottom' }>`
  width: 100%;
  position: absolute;
  transform: translateX(50%);
  right: 50%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: nowrap;
  padding: ${({ theme }) => theme.spacing.small};
  gap: ${({ theme }) => theme.spacing.xxsmall};
  overflow: visible;
  z-index: 10;

  ${({ $position, theme }) => {
    if ($position === 'top')
      return css`
        top: 0;
        @media ${SINGLE_CONTROL_BAR} {
          display: none;
        }
      `;
    if ($position === 'bottom')
      return css`
        bottom: 0;
        /* safe-area inset already spaces it from the screen edge */
        padding-bottom: max(
          ${theme.spacing.xxsmall},
          calc(${theme.spacing.small} - var(--safe-bottom))
        );
      `;
    return null;
  }}
`;

const TOGGLE_CSS = css`
  background: ${TOGGLE_BACKGROUND};
  color: ${tokens.color.theme.light.text.reversed};
  border-color: ${TOGGLE_BACKGROUND};
  border-radius: ${({ theme }) => theme.radius.half};
  transition: filter 0.5s ease;

  &:hover {
    svg {
      filter: brightness(70%);
      transition: filter 0.5s ease;
    }
  }

  svg {
    overflow: visible;
  }
`;

export function supportsScreenSharing(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    !!navigator.mediaDevices.getDisplayMedia
  );
}

const Toggle = styled(TrackToggle)<{
  $circular?: boolean;
  $withBackground?: boolean;
  $permissionDenied?: boolean;
}>`
  ${TOGGLE_CSS};
  height: 100%;
  padding: ${({ theme, $circular }) =>
    $circular ? '0' : `0 ${theme.spacing.xxxsmall} 0 ${theme.spacing.small}`};

  ${({ $circular }) =>
    $circular &&
    css`
      width: 44px;
      height: 44px;
      align-items: center;
      justify-content: center;

      &:not(:disabled):hover {
        background-color: ${TOGGLE_BACKGROUND};
        transition: opacity 0.3s ease;
        opacity: 0.6;
      }
    `}

  ${({ $withBackground, $permissionDenied, theme }) =>
    $withBackground &&
    css`
      background: ${$permissionDenied
        ? TOGGLE_BACKGROUND_DENIED
        : TOGGLE_BACKGROUND};
      border-color: ${$permissionDenied
        ? TOGGLE_BACKGROUND_DENIED
        : TOGGLE_BACKGROUND};

      &[data-lk-source='screen_share'][data-lk-enabled='true'] {
        background: ${theme.color.gradient.orange20};
        border-color: ${TOGGLE_BACKGROUND_DENIED};
      }
    `}
`;

const ToggleBtn = styled(Button)<{ $desktopOnly?: boolean }>`
  ${TOGGLE_CSS};

  ${({ $desktopOnly }) => css`
    display: ${$desktopOnly ? 'none' : 'flex'};
    @media ${SINGLE_CONTROL_BAR} {
      display: flex;
    }
  `}

  svg {
    height: 24px;
    width: 24px;
  }
`;

const DisconnectBtn = styled(Button)`
  background: ${({ theme }) => theme.color.gradient.orange20};
`;

const Section = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  align-items: center;
`;

const StyledTimer = styled(Timer)<{ $desktopOnly?: boolean }>`
  ${({ $desktopOnly }) => css`
    display: ${$desktopOnly ? 'none' : 'flex'};
    @media ${SINGLE_CONTROL_BAR} {
      display: flex;
    }
  `}
`;

const LeaveCallIcon = styled(PhoneIcon)`
  transform: rotate(135deg);
`;

const MediaControl = styled.div<{ $permissionDenied?: boolean }>`
  --lk-control-active-bg: ${TOGGLE_BACKGROUND};
  --lk-control-active-hover-bg: ${TOGGLE_BACKGROUND};
  --lk-control-hover-bg: ${TOGGLE_BACKGROUND};
  background: ${TOGGLE_BACKGROUND};
  color: ${tokens.color.theme.light.text.reversed};
  border-color: ${TOGGLE_BACKGROUND};
  border-radius: ${({ theme }) => theme.radius.large};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  height: 44px;

  ${MEDIA_DEVICE_MENU_CSS};

  ${({ $permissionDenied }) =>
    $permissionDenied &&
    css`
      background: ${TOGGLE_BACKGROUND_DENIED};
      border-color: ${TOGGLE_BACKGROUND_DENIED};
      &:hover {
        background-color: ${TOGGLE_BACKGROUND_DENIED_HOVER};
        border-color: ${TOGGLE_BACKGROUND_DENIED_HOVER};
      }
    `}
`;

interface SharedControlBarProps {
  activeOption?: string;
  onChatToggle: () => void;
  onTranslatorToggle: () => void;
  unreadChatCount?: number;
}

interface ControlBarProps extends SharedControlBarProps {
  hide: boolean;
  onFullScreenToggle: () => void;
  onQuestionCardsToggle: () => void;
  isFullScreen: boolean;
  onDisconnectClick?: () => void;
  onPermissionModalOpen: (permissions: {
    audio: boolean;
    video: boolean;
  }) => void;
}

export const TopControlBar = ({
  activeOption,
  onChatToggle,
  onQuestionCardsToggle,
  onTranslatorToggle,
  unreadChatCount,
}: { onQuestionCardsToggle: () => void } & SharedControlBarProps) => {
  const { t } = useTranslation();
  return (
    <Bar $position="top">
      <ToggleBtn onClick={onChatToggle} variation={ButtonVariations.Circle}>
        {unreadChatCount ? <UnreadDot count={unreadChatCount} /> : null}
        <MessageIcon
          label={t('call.chat_label')}
          gradient={activeOption === 'chat' ? Gradients.Orange : undefined}
        />
      </ToggleBtn>
      <ToggleBtn
        onClick={onTranslatorToggle}
        variation={ButtonVariations.Circle}
      >
        <TranslatorIcon
          label={t('call.translation_toggle_tooltip')}
          gradient={
            activeOption === 'translator' ? Gradients.Orange : undefined
          }
        />
      </ToggleBtn>
      <ToggleBtn
        onClick={onQuestionCardsToggle}
        variation={ButtonVariations.Circle}
      >
        <MessageWithQuestionIcon
          label={t('call.questions_toggle_tooltip')}
          gradient={activeOption === 'questions' ? Gradients.Orange : undefined}
        />
      </ToggleBtn>
    </Bar>
  );
};

function ControlBar({
  hide,
  isFullScreen,
  onChatToggle,
  onDisconnectClick,
  onFullScreenToggle,
  onTranslatorToggle,
  onQuestionCardsToggle,
  onPermissionModalOpen,
  unreadChatCount,
}: ControlBarProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { buttonProps: disconnectProps } = useDisconnectButton({});
  const { microphoneTrack, cameraTrack } = useLocalParticipant();
  const isBelowBreakpoint = useIsBelowBreakpoint(theme.breakpoints.xlarge);
  const isDesktop = useMediaQuery(DESKTOP);

  const [isScreenShareActive, setIsScreenShareActive] = useState(false);

  const browserSupportsScreenSharing = supportsScreenSharing();
  const { onClick: livekitDisconnectClick, ...disconnectButtonProps } =
    disconnectProps;
  const [audioPermissionDenied, setAudioPermissionDenied] = useState(false);
  const [videoPermissionDenied, setVideoPermissionDenied] = useState(false);

  const handleOpenPermissionModal = () => {
    onPermissionModalOpen?.({
      audio: audioPermissionDenied,
      video: videoPermissionDenied,
    });
  };

  const onScreenShareChange = useCallback(
    (enabled: boolean) => {
      setIsScreenShareActive(enabled);
    },
    [setIsScreenShareActive],
  );
  if (hide) return null;
  return (
    <Bar $position="bottom">
      <Section>
        <MediaControl $permissionDenied={audioPermissionDenied}>
          <Tooltip
            text={t('call.microphone_toggle_tooltip')}
            trigger={
              <div>
                <Toggle
                  onClick={
                    audioPermissionDenied
                      ? handleOpenPermissionModal
                      : undefined
                  }
                  source={Track.Source.Microphone}
                  onPermissionsChange={setAudioPermissionDenied}
                  showIcon
                  $withBackground
                  $permissionDenied={audioPermissionDenied}
                  permissionDenied={audioPermissionDenied}
                />
              </div>
            }
          />
          <MediaDeviceMenu
            kind="audioinput"
            disabled={audioPermissionDenied}
            tracks={{
              audioinput: microphoneTrack?.track as LocalAudioTrack | undefined,
            }}
          />
        </MediaControl>

        <MediaControl $permissionDenied={videoPermissionDenied}>
          <Tooltip
            text={t('call.camera_toggle_tooltip')}
            trigger={
              <div>
                <Toggle
                  onClick={
                    videoPermissionDenied
                      ? handleOpenPermissionModal
                      : undefined
                  }
                  source={Track.Source.Camera}
                  onPermissionsChange={setVideoPermissionDenied}
                  showIcon
                  $withBackground
                  $permissionDenied={videoPermissionDenied}
                  permissionDenied={videoPermissionDenied}
                />
              </div>
            }
          />
          <MediaDeviceMenu
            kind="videoinput"
            disabled={videoPermissionDenied}
            tracks={{
              videoinput: cameraTrack?.track as LocalVideoTrack | undefined,
            }}
          />
        </MediaControl>

        {browserSupportsScreenSharing && (
          <Tooltip
            text={t(
              `call.screenshare_${
                isScreenShareActive ? 'stop' : 'start'
              }_tooltip`,
            )}
            trigger={
              <div>
                <Toggle
                  source={Track.Source.ScreenShare}
                  captureOptions={{
                    audio: true,
                    selfBrowserSurface: 'include',
                  }}
                  showIcon={false}
                  onChange={onScreenShareChange}
                  onDeviceError={
                    error => console.error(error)
                    // onDeviceError?.({ source: Track.Source.ScreenShare, error })
                  }
                  $circular
                  $withBackground
                >
                  {isScreenShareActive ? (
                    <ScreenShareStopIcon
                      label={t('call.screenshare_stop_label')}
                    />
                  ) : (
                    <ScreenShareIcon label={t('call.screenshare_label')} />
                  )}
                </Toggle>
              </div>
            }
          />
        )}

        {/* native phone layout already fills the screen */}
        {(!environment.isNative || isDesktop) && (
          <Tooltip
            text={t('call.fullscreen_toggle_tooltip')}
            trigger={
              <div>
                <ToggleBtn
                  $desktopOnly
                  onClick={onFullScreenToggle}
                  variation={ButtonVariations.Circle}
                >
                  {isFullScreen ? (
                    <FullScreenExitIcon
                      label={t('call.fullscreen_exit_label')}
                    />
                  ) : (
                    <FullScreenIcon
                      label={t('call.fullscreen_toggle_tooltip')}
                    />
                  )}
                </ToggleBtn>
              </div>
            }
          />
        )}
        <Tooltip
          text={t('call.message_toggle_tooltip')}
          trigger={
            <div>
              <ToggleBtn
                $desktopOnly
                onClick={onChatToggle}
                variation={ButtonVariations.Circle}
              >
                {unreadChatCount ? <UnreadDot count={unreadChatCount} /> : null}
                <MessageIcon label={t('call.chat_label')} />
              </ToggleBtn>
            </div>
          }
        />
        <Tooltip
          text={t('call.translation_toggle_tooltip')}
          trigger={
            <div>
              <ToggleBtn
                $desktopOnly
                onClick={onTranslatorToggle}
                variation={ButtonVariations.Circle}
              >
                <TranslatorIcon label={t('call.translation_toggle_tooltip')} />
              </ToggleBtn>
            </div>
          }
        />
        <Tooltip
          text={t('call.questions_toggle_tooltip')}
          trigger={
            <div>
              <ToggleBtn
                $desktopOnly
                onClick={onQuestionCardsToggle}
                variation={ButtonVariations.Circle}
              >
                <MessageWithQuestionIcon
                  label={t('call.questions_toggle_tooltip')}
                />
              </ToggleBtn>
            </div>
          }
        />
      </Section>
      <Section>
        <StyledTimer $desktopOnly />
        {isBelowBreakpoint ? (
          <DisconnectBtn
            {...disconnectButtonProps}
            onClick={(event: any) => {
              onDisconnectClick?.();
              livekitDisconnectClick?.(event);
            }}
            variation={ButtonVariations.Circle}
          >
            <LeaveCallIcon label={t('call.leave_btn')} />
          </DisconnectBtn>
        ) : (
          <DisconnectBtn
            {...disconnectButtonProps}
            onClick={(event: any) => {
              onDisconnectClick?.();
              livekitDisconnectClick?.(event);
            }}
          >
            {t('call.leave_btn')}
          </DisconnectBtn>
        )}
      </Section>
    </Bar>
  );
}

export default ControlBar;
