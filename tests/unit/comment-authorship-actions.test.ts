import { beforeEach, describe, expect, it, vi } from 'vitest';

type QueryRecord = {
  table: unknown;
  values?: unknown;
  condition?: unknown;
};

const state = vi.hoisted(() => ({
  inserts: [] as QueryRecord[],
  updates: [] as QueryRecord[],
  deletes: [] as QueryRecord[],
  selected: [] as unknown[][],
}));

vi.mock('astro:actions', () => ({
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));

vi.mock('@/db', () => {
  function query(record: QueryRecord) {
    return {
      from() {
        return this;
      },
      innerJoin() {
        return this;
      },
      leftJoin() {
        return this;
      },
      values(values: unknown) {
        record.values = values;
        return this;
      },
      set(values: unknown) {
        record.values = values;
        return this;
      },
      where(condition: unknown) {
        record.condition = condition;
        return this;
      },
      limit() {
        return this;
      },
      returning() {
        return Promise.resolve([{ id: 'new-comment-id' }]);
      },
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
        return Promise.resolve(state.selected.shift() ?? []).then(resolve, reject);
      },
    };
  }

  const db = {
    insert(table: unknown) {
      const record: QueryRecord = { table };
      state.inserts.push(record);
      return query(record);
    },
    update(table: unknown) {
      const record: QueryRecord = { table };
      state.updates.push(record);
      return query(record);
    },
    delete(table: unknown) {
      const record: QueryRecord = { table };
      state.deletes.push(record);
      return query(record);
    },
    select() {
      return query({ table: undefined });
    },
    transaction: async (fn: (transaction: typeof db) => unknown) => fn(db),
  };

  return { db };
});

import { blogActions } from '@/modules/blog/actions';

type Action = {
  handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
};

const POST_ID = '11111111-1111-4111-8111-111111111111';
const COMMENT_ID = '22222222-2222-4222-8222-222222222222';
const account = { id: 'author-1', name: 'Alice', email: 'alice@example.test', role: 'user' };
const otherAccount = { id: 'author-2', name: 'Bob', email: 'bob@example.test', role: 'user' };
const admin = { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'admin' };

const submitComment = blogActions.submitComment as unknown as Action;
const editComment = blogActions.editComment as unknown as Action;
const approveComment = blogActions.approveComment as unknown as Action;
const rejectComment = blogActions.rejectComment as unknown as Action;

beforeEach(() => {
  state.inserts.length = 0;
  state.updates.length = 0;
  state.deletes.length = 0;
  state.selected.length = 0;
});

describe('comment authorship at the action seam', () => {
  it('rejects a comment submitted by an anonymous visitor', async () => {
    await expect(submitComment.handler(
      { postId: POST_ID, content: 'Un commentaire suffisamment long', _honey: '' },
      { locals: {} },
    )).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(state.inserts).toHaveLength(0);
  });

  it('captures the submitting Account as the comment author', async () => {
    state.selected.push([{ id: POST_ID }]);

    const result = await submitComment.handler(
      {
        postId: POST_ID,
        content: '  Un commentaire suffisamment long  ',
        authorName: 'Forgé',
        authorEmail: 'forge@example.test',
        _honey: '',
      },
      { locals: { user: account } },
    );

    expect(result).toEqual({ id: 'new-comment-id', status: 'pending' });
    expect(state.inserts).toHaveLength(1);
    expect(state.inserts[0].values).toMatchObject({
      postId: POST_ID,
      authorId: account.id,
      authorName: account.name,
      authorEmail: account.email,
      content: 'Un commentaire suffisamment long',
    });
    expect(state.inserts[0].values).not.toMatchObject({ authorName: 'Forgé' });
  });

  it('refuses to let an Account edit another Account comment', async () => {
    state.selected.push([{ authorId: otherAccount.id, moderationState: 'approved' }]);

    await expect(editComment.handler(
      { id: COMMENT_ID, content: 'Un texte modifié suffisamment long' },
      { locals: { user: account } },
    )).rejects.toMatchObject({ code: 'FORBIDDEN' });

    expect(state.updates).toHaveLength(0);
  });

  it('returns an edited comment to pending moderation', async () => {
    state.selected.push([{ authorId: account.id, moderationState: 'approved' }]);

    const result = await editComment.handler(
      { id: COMMENT_ID, content: 'Un texte modifié suffisamment long' },
      { locals: { user: account } },
    );

    expect(result).toEqual({ id: COMMENT_ID, status: 'pending' });
    expect(state.updates).toHaveLength(1);
    expect(state.updates[0].values).toMatchObject({
      content: 'Un texte modifié suffisamment long',
      moderationState: 'pending',
    });
  });

  it('keeps the moderator approval and rejection transitions intact', async () => {
    state.selected.push([{ moderationState: 'pending' }]);
    await expect(approveComment.handler(
      { id: COMMENT_ID },
      { locals: { user: admin } },
    )).resolves.toEqual({ success: true });
    expect(state.updates[0].values).toEqual({ moderationState: 'approved' });

    state.selected.push([{ moderationState: 'approved' }]);
    await expect(rejectComment.handler(
      { id: COMMENT_ID },
      { locals: { user: admin } },
    )).resolves.toEqual({ success: true });
    expect(state.updates[1].values).toEqual({ moderationState: 'rejected' });
  });

  it('keeps moderation actions closed to non-administrators', async () => {
    state.selected.push([{ moderationState: 'pending' }]);
    await expect(approveComment.handler(
      { id: COMMENT_ID },
      { locals: { user: account } },
    )).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(state.updates).toHaveLength(0);
  });

  it('refuses an anonymous edit', async () => {
    await expect(editComment.handler(
      { id: COMMENT_ID, content: 'Un texte modifié suffisamment long' },
      { locals: {} },
    )).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(state.updates).toHaveLength(0);
  });
});
