import styled from 'styled-components';

export const ForumPage = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.medium};
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.spacing.small};
`;

export const ForumHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.small};
  flex-wrap: wrap;
`;

export const ForumHeadingGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  min-width: 0;
`;

export const ForumActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  flex-wrap: wrap;
`;

export const ForumPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.small};
  padding: ${({ theme }) => theme.spacing.medium};
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  border-radius: ${({ theme }) => theme.radius.medium};
  background: ${({ theme }) => theme.color.surface.primary};
`;

export const RoomGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: ${({ theme }) => theme.spacing.small};
`;

export const RoomCard = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.xsmall};
  width: 100%;
  min-height: 170px;
  padding: ${({ theme }) => theme.spacing.medium};
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  border-radius: ${({ theme }) => theme.radius.medium};
  background: ${({ theme }) => theme.color.surface.primary};
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.color.border.bold};
  }
`;

export const RoomMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  margin-top: auto;
  color: ${({ theme }) => theme.color.text.secondary};
  font-size: 0.875rem;
`;

export const ThreadList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xsmall};
`;

export const ThreadCard = styled.button`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  width: 100%;
  padding: ${({ theme }) => theme.spacing.medium};
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  border-radius: ${({ theme }) => theme.radius.medium};
  background: ${({ theme }) => theme.color.surface.primary};
  text-align: left;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.color.border.bold};
  }
`;

export const ThreadMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  flex-wrap: wrap;
  color: ${({ theme }) => theme.color.text.secondary};
  font-size: 0.875rem;
`;

export const AuthorRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  color: ${({ theme }) => theme.color.text.secondary};
  font-size: 0.875rem;
`;

export const AuthorAvatar = styled.div`
  width: 28px;
  height: 28px;
  flex-shrink: 0;

  > * {
    width: 100%;
    height: 100%;
    max-width: 28px;
    max-height: 28px;
  }
`;

export const BodyText = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.color.text.primary};
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

export const Composer = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.small};
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
`;

export const SidePadding = styled.div`
  padding: ${({ theme }) => theme.spacing.small};
`;

export const CenteredNote = styled.div`
  display: flex;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.large};
`;
