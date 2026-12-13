import { describe, expect, it } from 'vitest';
import { createBlogLoaders } from '@/modules/blog/loaders';
import { fakeAdminDb } from './support/fake-admin-db';

const comments = [
  { id: 'c1', authorName: 'Camille', authorEmail: 'camille@example.test', content: 'Super séjour', moderationState: 'pending' },
  { id: 'c2', authorName: 'Julien', authorEmail: 'julien@example.test', content: 'Merci', moderationState: 'approved' },
];

describe('Blog admin loader', () => {
  it('pagine et filtre les commentaires par statut et recherche', async () => {
    const { database, state } = fakeAdminDb([comments, [{ value: comments.length }]]);
    const loaders = createBlogLoaders(database as never);

    const result = await loaders.listAdminComments({
      page: 2, search: 'camille', status: 'pending', limit: 1,
    });

    expect(result.items).toEqual(comments);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(state.offsets).toEqual([1]);
    expect(state.limits).toEqual([1]);
    expect(state.whereArgs[0]).toBeTruthy();
  });

  it('ignore un statut inconnu sans filtre', async () => {
    const { database, state } = fakeAdminDb([comments, [{ value: comments.length }]]);
    const loaders = createBlogLoaders(database as never);

    await loaders.listAdminComments({ status: 'bogus' });

    expect(state.whereArgs[0]).toBeUndefined();
  });
});

const posts = [
  { id: 'p1', slug: 'first', isPublished: true, viewsCount: 12, publishedAt: '2026-01-02T00:00:00Z' },
  { id: 'p2', slug: 'second', isPublished: false, viewsCount: 0, publishedAt: null },
];

const postTranslations = [
  { postId: 'p1', locale: 'fr', title: 'Premier' },
  { postId: 'p1', locale: 'en', title: 'First' },
  { postId: 'p2', locale: 'fr', title: 'Deuxième' },
];

describe('Blog admin post loader', () => {
  it('pagine et filtre les articles par publication, catégorie et recherche', async () => {
    const { database, state } = fakeAdminDb([
      [{ postId: 'p1' }],
      [{ postId: 'p1' }],
      posts,
      [{ value: posts.length }],
      postTranslations,
    ]);
    const loaders = createBlogLoaders(database as never);

    const result = await loaders.listAdminPosts({
      page: 2, search: 'voyage', publishedOnly: true, categoryId: 'c1', limit: 1,
    });

    expect(result.items.map((item) => [item.slug, item.title])).toEqual([
      ['first', 'Premier'],
      ['second', 'Deuxième'],
    ]);
    expect(result.items[0].translations).toHaveLength(2);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(state.offsets).toEqual([1]);
    expect(state.limits).toEqual([1]);
    expect(state.whereArgs[0]).toBeTruthy();
    expect(state.whereArgs[1]).toBeTruthy();
    expect(state.whereArgs[2]).toBeTruthy();
  });

  it('laisse les articles sans filtre de publication sans condition', async () => {
    const { database, state } = fakeAdminDb([
      posts,
      [{ value: posts.length }],
      postTranslations,
    ]);
    const loaders = createBlogLoaders(database as never);

    await loaders.listAdminPosts({ publishedOnly: undefined });

    expect(state.whereArgs[0]).toBeUndefined();
  });
});
