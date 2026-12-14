import { describe, expect, it } from 'vitest';
import { createBlogLoaders } from '@/modules/blog/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const rows = [
  {
    id: 'c1',
    authorId: 'author-1',
    authorName: 'Alice',
    content: 'Commentaire de Alice',
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'c2',
    authorId: 'author-2',
    authorName: 'Bob',
    content: 'Commentaire de Bob',
    createdAt: '2026-01-02T00:00:00Z',
  },
];

describe('public comment read model', () => {
  it('marks only the signed-in viewer own comments as editable', async () => {
    const { database } = fakeAdminDb([rows]);
    const loaders = createBlogLoaders(database as never);

    const comments = await loaders.listApprovedComments('a-post', 'author-1');

    expect(comments.map((comment) => [comment.authorName, comment.canEdit])).toEqual([
      ['Alice', true],
      ['Bob', false],
    ]);
  });

  it('never offers editing to an anonymous visitor', async () => {
    const { database } = fakeAdminDb([rows]);
    const loaders = createBlogLoaders(database as never);

    const comments = await loaders.listApprovedComments('a-post');

    expect(comments.map((comment) => comment.canEdit)).toEqual([false, false]);
  });
});
