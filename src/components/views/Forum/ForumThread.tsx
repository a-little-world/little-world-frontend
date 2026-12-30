import React, { FormEvent, useState } from 'react';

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
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';

import {
  createForumReply,
  fetchForumReplies,
  fetchForumThread,
  FORUM_ROOMS_ENDPOINT,
  type ForumReply,
  type ForumThreadDetail,
  type Paginated,
} from '../../../api/forum';
import { getForumRoute } from '../../../router/routes';
import {
  BodyText,
  CenteredNote,
  Composer,
  Field,
  ForumActions,
  ForumHeader,
  ForumPage,
  ForumPanel,
  ThreadCard,
  ThreadList,
  ThreadMeta,
} from './Forum.styles';
import { ForumAuthorLine, ForumEmptyState } from './ForumShared';

function ForumThread() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { roomKey, threadUuid } = useParams<{
    roomKey: string;
    threadUuid: string;
  }>();
  const [page, setPage] = useState(1);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: thread, error: threadError } = useSWR<ForumThreadDetail>(
    threadUuid ? ['forum-thread', threadUuid] : null,
    () => fetchForumThread(threadUuid as string),
  );
  const {
    data: replies,
    error: repliesError,
    isLoading,
  } = useSWR<Paginated<ForumReply>>(
    threadUuid ? ['forum-replies', threadUuid, page] : null,
    () => fetchForumReplies({ threadUuid: threadUuid as string, page }),
  );

  if (!roomKey || !threadUuid) return null;

  const onReply = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setFormError(t('forum.required_error'));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await createForumReply({ threadUuid, body: trimmed });
      setBody('');
      await mutate(['forum-replies', threadUuid, page]);
      await mutate(['forum-thread', threadUuid]);
      await mutate(['forum-threads', roomKey]);
      await mutate(FORUM_ROOMS_ENDPOINT);
    } catch (error: any) {
      setFormError(error?.message || t('forum.save_error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ForumPage>
      <ForumHeader>
        <div>
          <Button
            appearance={ButtonAppearance.Secondary}
            size={ButtonSizes.Small}
            variation={ButtonVariations.Inline}
            onClick={() => navigate(getForumRoute(roomKey))}
          >
            {t('forum.back_to_room')}
          </Button>
        </div>
      </ForumHeader>

      {threadError && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('forum.load_error')}
        </StatusMessage>
      )}

      {thread && (
        <ForumPanel>
          <Text type={TextTypes.Heading4} tag="h1">
            {thread.title}
          </Text>
          <ThreadMeta>
            <ForumAuthorLine
              author={thread.author}
              createdAt={thread.created_at}
            />
          </ThreadMeta>
          <BodyText>{thread.body}</BodyText>
        </ForumPanel>
      )}

      {isLoading && (
        <CenteredNote>
          <Loading size={LoadingSizes.Medium} />
        </CenteredNote>
      )}
      {repliesError && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('forum.load_error')}
        </StatusMessage>
      )}
      {!isLoading && !repliesError && replies?.results.length === 0 && (
        <ForumPanel>
          <ForumEmptyState>{t('forum.no_replies')}</ForumEmptyState>
        </ForumPanel>
      )}
      {replies && replies.results.length > 0 && (
        <>
          <ThreadList>
            {replies.results.map(reply => (
              <ThreadCard as="div" key={reply.uuid}>
                <ThreadMeta>
                  <ForumAuthorLine
                    author={reply.author}
                    createdAt={reply.created_at}
                  />
                </ThreadMeta>
                <BodyText>{reply.body}</BodyText>
              </ThreadCard>
            ))}
          </ThreadList>
          {(replies.previous_page || replies.next_page) && (
            <ForumActions>
              <Button
                appearance={ButtonAppearance.Secondary}
                size={ButtonSizes.Small}
                disabled={!replies.previous_page}
                onClick={() => setPage(replies.previous_page ?? 1)}
              >
                {t('forum.previous_page')}
              </Button>
              <Button
                appearance={ButtonAppearance.Secondary}
                size={ButtonSizes.Small}
                disabled={!replies.next_page}
                onClick={() => setPage(replies.next_page ?? page)}
              >
                {t('forum.next_page')}
              </Button>
            </ForumActions>
          )}
        </>
      )}

      <ForumPanel>
        <Composer onSubmit={onReply}>
          {formError && (
            <StatusMessage type={StatusTypes.Error} visible>
              {formError}
            </StatusMessage>
          )}
          <Field>
            <TextArea
              id="forum-reply-body"
              label={t('forum.reply_body')}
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
              {submitting ? t('forum.saving') : t('forum.publish_reply')}
            </Button>
          </ForumActions>
        </Composer>
      </ForumPanel>
    </ForumPage>
  );
}

export default ForumThread;
