import React, { FormEvent, useEffect, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  ButtonVariations,
  Loading,
  LoadingSizes,
  StatusMessage,
  StatusTypes,
  Text,
  TextArea,
  TextInput,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';

import {
  createForumThread,
  fetchForumRoom,
  fetchForumThreads,
  FORUM_ROOMS_ENDPOINT,
  visitForumRoom,
  type ForumRoom as ForumRoomType,
  type ForumThreadSummary,
  type Paginated,
} from '../../../api/forum';
import { formatMessageDate } from '../../../helpers/date';
import {
  FORUMS_ROUTE,
  getAppRoute,
  getForumThreadRoute,
} from '../../../router/routes';
import {
  CenteredNote,
  Composer,
  Field,
  ForumActions,
  ForumHeader,
  ForumHeadingGroup,
  ForumPage,
  ForumPanel,
  ThreadCard,
  ThreadList,
  ThreadMeta,
} from './Forum.styles';
import { ForumAuthorLine, ForumEmptyState } from './ForumShared';

function ForumRoom() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { roomKey } = useParams<{ roomKey: string }>();
  const [page, setPage] = useState(1);
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: room, error: roomError } = useSWR<ForumRoomType>(
    roomKey ? ['forum-room', roomKey] : null,
    () => fetchForumRoom(roomKey as string),
  );

  const {
    data: threads,
    error: threadsError,
    isLoading,
  } = useSWR<Paginated<ForumThreadSummary>>(
    roomKey ? ['forum-threads', roomKey, page] : null,
    () => fetchForumThreads({ roomKey: roomKey as string, page }),
  );

  useEffect(() => {
    if (!roomKey) return;
    visitForumRoom(roomKey)
      .then(() => mutate(FORUM_ROOMS_ENDPOINT))
      .catch(() => {});
  }, [roomKey]);

  if (!roomKey) return null;

  const onCreateThread = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedTitle || !trimmedBody) {
      setFormError(t('forum.required_error'));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const created = await createForumThread({
        roomKey,
        title: trimmedTitle,
        body: trimmedBody,
      });
      setTitle('');
      setBody('');
      setShowComposer(false);
      await mutate(['forum-threads', roomKey, page]);
      await mutate(FORUM_ROOMS_ENDPOINT);
      navigate(getForumThreadRoute(roomKey, created.uuid));
    } catch (error: any) {
      setFormError(error?.message || t('forum.save_error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ForumPage>
      <ForumHeader>
        <ForumHeadingGroup>
          <Button
            appearance={ButtonAppearance.Secondary}
            size={ButtonSizes.Small}
            variation={ButtonVariations.Inline}
            onClick={() => navigate(getAppRoute(FORUMS_ROUTE))}
          >
            {t('forum.back_to_rooms')}
          </Button>
          <Text type={TextTypes.Heading4} tag="h1">
            {room?.title ?? t('forum.loading')}
          </Text>
          {room?.description && (
            <Text type={TextTypes.Body4} tag="p">
              {room.description}
            </Text>
          )}
        </ForumHeadingGroup>
        <ForumActions>
          <Button
            appearance={ButtonAppearance.Primary}
            size={ButtonSizes.Small}
            onClick={() => setShowComposer(value => !value)}
          >
            {showComposer ? t('forum.cancel') : t('forum.new_thread')}
          </Button>
        </ForumActions>
      </ForumHeader>

      {roomError && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('forum.load_error')}
        </StatusMessage>
      )}

      {showComposer && (
        <ForumPanel>
          <Composer onSubmit={onCreateThread}>
            {formError && (
              <StatusMessage type={StatusTypes.Error} visible>
                {formError}
              </StatusMessage>
            )}
            <Field>
              <TextInput
                id="forum-thread-title"
                label={t('forum.thread_title')}
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={200}
                disabled={submitting}
              />
            </Field>
            <Field>
              <TextArea
                id="forum-thread-body"
                label={t('forum.thread_body')}
                value={body}
                onChange={event => setBody(event.target.value)}
                maxLength={5000}
                expandable
                disabled={submitting}
              />
            </Field>
            <ForumActions>
              <Button
                appearance={ButtonAppearance.Primary}
                size={ButtonSizes.Small}
                type="submit"
                disabled={submitting}
              >
                {submitting ? t('forum.saving') : t('forum.publish_thread')}
              </Button>
            </ForumActions>
          </Composer>
        </ForumPanel>
      )}

      {isLoading && (
        <CenteredNote>
          <Loading size={LoadingSizes.Medium} />
        </CenteredNote>
      )}
      {threadsError && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('forum.load_error')}
        </StatusMessage>
      )}
      {!isLoading && !threadsError && threads?.results.length === 0 && (
        <ForumPanel>
          <ForumEmptyState>{t('forum.no_threads')}</ForumEmptyState>
        </ForumPanel>
      )}
      {threads && threads.results.length > 0 && (
        <>
          <ThreadList>
            {threads.results.map(thread => (
              <ThreadCard
                type="button"
                key={thread.uuid}
                onClick={() =>
                  navigate(getForumThreadRoute(roomKey, thread.uuid))
                }
              >
                <Text type={TextTypes.Heading4} tag="h2">
                  {thread.title}
                </Text>
                <ThreadMeta>
                  <ForumAuthorLine author={thread.author} />
                  <span aria-hidden="true">·</span>
                  <span>
                    {formatMessageDate(
                      new Date(thread.last_activity_at),
                      i18n.language,
                      t,
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('forum.reply_count', { count: thread.reply_count })}
                  </span>
                </ThreadMeta>
              </ThreadCard>
            ))}
          </ThreadList>
          {(threads.previous_page || threads.next_page) && (
            <ForumActions>
              <Button
                appearance={ButtonAppearance.Secondary}
                size={ButtonSizes.Small}
                disabled={!threads.previous_page}
                onClick={() => setPage(threads.previous_page ?? 1)}
              >
                {t('forum.previous_page')}
              </Button>
              <Button
                appearance={ButtonAppearance.Secondary}
                size={ButtonSizes.Small}
                disabled={!threads.next_page}
                onClick={() => setPage(threads.next_page ?? page)}
              >
                {t('forum.next_page')}
              </Button>
            </ForumActions>
          )}
        </>
      )}
    </ForumPage>
  );
}

export default ForumRoom;
