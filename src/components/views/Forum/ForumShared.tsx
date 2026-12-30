import React from 'react';

import { Text, TextTypes } from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';

import { ForumAuthor } from '../../../api/forum';
import { formatMessageDate } from '../../../helpers/date';
import ProfileImage from '../../atoms/ProfileImage';
import { AuthorAvatar, AuthorRow } from './Forum.styles';

type ForumAuthorLineProps = {
  author: ForumAuthor | null;
  createdAt?: string;
};

export function ForumAuthorLine({ author, createdAt }: ForumAuthorLineProps) {
  const { t, i18n } = useTranslation();
  const name = author?.first_name || t('forum.deleted_author');

  return (
    <AuthorRow>
      {author && (
        <AuthorAvatar>
          <ProfileImage
            image={
              author.image_type === 'avatar'
                ? (author.avatar_config as any)
                : author.image
            }
            imageType={author.image_type ?? 'image'}
            size="xsmall"
            circle
          />
        </AuthorAvatar>
      )}
      <span>{name}</span>
      {createdAt && <span aria-hidden="true">·</span>}
      {createdAt && (
        <span>{formatMessageDate(new Date(createdAt), i18n.language, t)}</span>
      )}
    </AuthorRow>
  );
}

type ForumEmptyStateProps = {
  children: React.ReactNode;
};

export function ForumEmptyState({ children }: ForumEmptyStateProps) {
  return (
    <Text type={TextTypes.Body4} tag="p">
      {children}
    </Text>
  );
}
