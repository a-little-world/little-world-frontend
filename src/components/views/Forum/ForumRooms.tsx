import React from 'react';

import {
  Loading,
  LoadingSizes,
  StatusMessage,
  StatusTypes,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';

import {
  fetchForumRooms,
  FORUM_ROOMS_ENDPOINT,
  type ForumRoom,
} from '../../../api/forum';
import { getForumRoute } from '../../../router/routes';
import {
  CenteredNote,
  ForumHeadingGroup,
  ForumPage,
  ForumPanel,
  RoomCard,
  RoomGrid,
  RoomMeta,
} from './Forum.styles';
import { ForumEmptyState } from './ForumShared';

function RoomCardContent({ room }: { room: ForumRoom }) {
  const { t } = useTranslation();
  return (
    <>
      <Text type={TextTypes.Heading4} tag="h2">
        {room.title}
      </Text>
      {room.description && (
        <Text type={TextTypes.Body5} tag="p">
          {room.description}
        </Text>
      )}
      <RoomMeta>
        <span>{t('forum.thread_count', { count: room.thread_count })}</span>
        {room.new_count > 0 && (
          <span>{t('forum.new_count', { count: room.new_count })}</span>
        )}
      </RoomMeta>
    </>
  );
}

function ForumRooms() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, error, isLoading } = useSWR<ForumRoom[]>(
    FORUM_ROOMS_ENDPOINT,
    fetchForumRooms,
  );

  return (
    <ForumPage>
      <ForumHeadingGroup>
        <Text type={TextTypes.Heading4} tag="h1">
          {t('forum.title')}
        </Text>
        <Text type={TextTypes.Body4} tag="p">
          {t('forum.description')}
        </Text>
      </ForumHeadingGroup>

      {isLoading && (
        <CenteredNote>
          <Loading size={LoadingSizes.Medium} />
        </CenteredNote>
      )}
      {error && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('forum.load_error')}
        </StatusMessage>
      )}
      {!isLoading && !error && (!data || data.length === 0) && (
        <ForumPanel>
          <ForumEmptyState>{t('forum.empty')}</ForumEmptyState>
        </ForumPanel>
      )}
      {!isLoading && !error && data && data.length > 0 && (
        <RoomGrid>
          {data.map(room => (
            <RoomCard
              type="button"
              key={room.key}
              onClick={() => navigate(getForumRoute(room.key))}
            >
              <RoomCardContent room={room} />
            </RoomCard>
          ))}
        </RoomGrid>
      )}
    </ForumPage>
  );
}

export default ForumRooms;
