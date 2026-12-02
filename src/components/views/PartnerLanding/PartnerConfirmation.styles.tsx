import {
  Card,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import styled, { css } from 'styled-components';

import { pageSidePadding } from './PartnerLanding.styles';
import { softCardShadowValue } from './shadow';

export const ConfirmPage = styled.div`
  position: relative;
  z-index: ${({ theme }) => theme.zIndex.above};
  display: flex;
  flex-direction: column;
  flex: 1;
  width: 100%;
  background: ${({ theme }) => theme.color.surface.primary};
  color: ${({ theme }) => theme.color.text.primary};
  padding: 0 ${({ theme }) => theme.spacing.small};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.large}) {
      padding: 0 ${theme.spacing.massive};
    }
  `}
`;

export const ConfirmIntro = styled.section`
  position: relative;
  z-index: ${({ theme }) => theme.zIndex.above};
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  padding-top: ${({ theme }) => theme.spacing.medium};
  padding-bottom: ${({ theme }) => theme.spacing.xlarge};
  ${pageSidePadding}
`;

export const ConfirmTitle = styled(Text).attrs({
  type: TextTypes.Heading3,
  tag: 'h1' as const,
  bold: true,
})`
  color: ${({ theme }) => theme.color.text.button};
  max-width: 56rem;
  text-wrap: balance;
  text-shadow: 0 1px 8px rgb(0 0 0 / 50%);
`;

export const ConfirmLead = styled(Text).attrs({
  type: TextTypes.Body4,
})`
  color: ${({ theme }) => theme.color.text.button};
  max-width: 50rem;
  text-shadow: 0 1px 8px rgb(0 0 0 / 50%);
`;

export const ConfirmCards = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.large};
  padding-top: ${({ theme }) => theme.spacing.large};
  padding-bottom: ${({ theme }) => theme.spacing.small};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.large}) {
      flex-direction: row;
      align-items: stretch;
      justify-content: center;
    }
  `}
`;

export const ConfirmCard = styled(Card)`
  && {
    flex: 1;
    width: 100%;
    max-width: 100%;
    gap: ${({ theme }) => theme.spacing.medium};
    align-items: stretch;
    border: none;
    border-radius: ${({ theme }) => theme.radius.large};
    padding: ${({ theme }) => theme.spacing.medium};
    box-shadow:
      inset 0 0 0 1px ${({ theme }) => theme.color.border.subtle},
      ${softCardShadowValue};
  }

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      && {
        max-width: 37rem;
        border-radius: ${theme.radius.xlarge};
        padding: ${theme.spacing.large};
      }
    }
  `}
`;

export const ConfirmCardTitle = styled(Text).attrs({
  type: TextTypes.Heading5,
  tag: 'h2' as const,
  bold: true,
})`
  color: ${({ theme }) => theme.color.text.bold};
`;

export const ConfirmCardText = styled(Text).attrs({
  type: TextTypes.Body5,
})`
  color: ${({ theme }) => theme.color.text.tertiary};
  line-height: 1.5;
`;

export const LinkRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxsmall};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      flex-direction: row;
      align-items: stretch;
    }
  `}
`;

export const LinkField = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  min-width: 0;
  height: ${({ theme }) =>
    `calc(${theme.spacing.xlarge} + ${theme.spacing.xsmall})`};
  padding: 0
    ${({ theme }) =>
      `calc(${theme.spacing.xsmall} + ${theme.spacing.xxxxsmall})`};
  border-radius: ${({ theme }) => theme.radius.small};
  background: ${({ theme }) => theme.color.surface.secondary};
  box-shadow: inset 0 0 0 ${({ theme }) => theme.spacing.xxxxsmall}
    ${({ theme }) => theme.color.border.subtle};

  svg {
    flex-shrink: 0;
  }
`;

export const LinkValue = styled(Text).attrs({
  type: TextTypes.Body6,
  tag: 'span' as const,
})`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${({ theme }) => theme.color.text.primary};
`;

/** Copy (circle) then open (primary) beside the link; the open button fills the row on mobile. */
export const LinkActions = styled.div`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: ${({ theme }) => theme.spacing.xxsmall};

  > a {
    flex: 1;
  }

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      > a {
        flex: unset;
      }
    }
  `}
`;

export const InfoBarWrap = styled.div`
  padding-bottom: ${({ theme }) => theme.spacing.xlarge};
`;

export const InfoBar = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.medium};
  max-width: 76rem;
  margin: 0 auto;
  padding: ${({ theme }) =>
    `${`calc(${theme.spacing.small} + ${theme.spacing.xxxxsmall})`} ${theme.spacing.medium}`};
  border-radius: ${({ theme }) => theme.radius.medium};
  background: ${({ theme }) => theme.color.surface.secondary};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
    }
  `}
`;

export const InfoBarCopy = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.xsmall};
  color: ${({ theme }) => theme.color.text.primary};

  svg {
    flex-shrink: 0;
    opacity: 0.7;
    margin-top: ${({ theme }) => theme.spacing.xxxxsmall};
  }
`;

export const InfoBarText = styled(Text).attrs({
  type: TextTypes.Body5,
  tag: 'p' as const,
})`
  line-height: 1.5;
  margin: 0;
`;

export const InfoBarSupport = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  flex-shrink: 0;
  white-space: nowrap;
`;
