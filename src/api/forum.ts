import { apiFetch } from './helpers';

export interface ForumRoom {
  key: string;
  event_group_id: string | null;
  title: string;
  description: string;
  access_mode: 'open' | 'audience' | 'restricted';
  thread_count: number;
  new_count: number;
}

export interface ForumAuthor {
  uuid: string;
  first_name: string;
  image: string | null;
  image_type: string | null;
  avatar_config: Record<string, unknown> | null;
}

export interface ForumThreadSummary {
  uuid: string;
  title: string;
  author: ForumAuthor | null;
  created_at: string;
  reply_count: number;
  last_activity_at: string;
}

export interface ForumThreadDetail extends ForumThreadSummary {
  room_key: string;
  room_title: string;
  body: string;
}

export interface ForumReply {
  uuid: string;
  thread_uuid: string;
  author: ForumAuthor | null;
  body: string;
  created_at: string;
}

export interface Paginated<T> {
  count: number;
  page: number;
  next: string | null;
  previous: string | null;
  results: T[];
  page_size: number;
  pages_total: number;
  next_page: number | null;
  results_total: number;
  previous_page: number | null;
  last_page: number;
  items_total: number;
  first_page: number;
}

export const FORUM_ROOMS_ENDPOINT = '/api/forum/rooms/';

export const getForumRoomEndpoint = (roomKey: string) =>
  `${FORUM_ROOMS_ENDPOINT}${encodeURIComponent(roomKey)}/`;

export const getForumRoomVisitEndpoint = (roomKey: string) =>
  `${getForumRoomEndpoint(roomKey)}visit/`;

export const getForumThreadsBaseEndpoint = (roomKey: string) =>
  `${getForumRoomEndpoint(roomKey)}threads/`;

export const getForumThreadsEndpoint = (
  roomKey: string,
  page = 1,
  pageSize = 20,
) =>
  `${getForumThreadsBaseEndpoint(roomKey)}?page=${page}&page_size=${pageSize}`;

export const getForumThreadEndpoint = (threadUuid: string) =>
  `/api/forum/threads/${threadUuid}/`;

export const getForumRepliesBaseEndpoint = (threadUuid: string) =>
  `/api/forum/threads/${threadUuid}/replies/`;

export const getForumRepliesEndpoint = (
  threadUuid: string,
  page = 1,
  pageSize = 50,
) =>
  `${getForumRepliesBaseEndpoint(threadUuid)}?page=${page}&page_size=${pageSize}`;

export const fetchForumRooms = () =>
  apiFetch<ForumRoom[]>(FORUM_ROOMS_ENDPOINT);

export const fetchForumRoom = (roomKey: string) =>
  apiFetch<ForumRoom>(getForumRoomEndpoint(roomKey));

export const visitForumRoom = (roomKey: string) =>
  apiFetch(getForumRoomVisitEndpoint(roomKey), { method: 'POST', body: {} });

export const fetchForumThreads = ({
  roomKey,
  page = 1,
}: {
  roomKey: string;
  page?: number;
}) =>
  apiFetch<Paginated<ForumThreadSummary>>(
    getForumThreadsEndpoint(roomKey, page),
  );

export const createForumThread = ({
  roomKey,
  title,
  body,
}: {
  roomKey: string;
  title: string;
  body: string;
}) =>
  apiFetch<ForumThreadDetail>(getForumThreadsBaseEndpoint(roomKey), {
    method: 'POST',
    body: { title, body },
  });

export const fetchForumThread = (threadUuid: string) =>
  apiFetch<ForumThreadDetail>(getForumThreadEndpoint(threadUuid));

export const fetchForumReplies = ({
  threadUuid,
  page = 1,
}: {
  threadUuid: string;
  page?: number;
}) =>
  apiFetch<Paginated<ForumReply>>(getForumRepliesEndpoint(threadUuid, page));

export const createForumReply = ({
  threadUuid,
  body,
}: {
  threadUuid: string;
  body: string;
}) =>
  apiFetch<ForumReply>(getForumRepliesBaseEndpoint(threadUuid), {
    method: 'POST',
    body: { body },
  });
