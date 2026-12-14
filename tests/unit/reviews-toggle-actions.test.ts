import { beforeEach, describe, expect, it, vi } from "vitest";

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

vi.mock("astro:actions", () => ({
  ActionError: class ActionError extends Error {
    code: string;
    constructor(input: { code: string; message: string }) {
      super(input.message);
      this.code = input.code;
    }
  },
  defineAction: (definition: unknown) => definition,
}));

vi.mock("@/db", () => {
  function query(record: QueryRecord, consume = false) {
    return {
      from() { return this; },
      innerJoin() { return this; },
      values(values: unknown) { record.values = values; return this; },
      set(values: unknown) { record.values = values; return this; },
      where(condition: unknown) { record.condition = condition; return this; },
      onConflictDoNothing() { return Promise.resolve(); },
      groupBy() { return this; },
      then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
        return Promise.resolve(consume ? state.selected.shift() ?? [] : undefined).then(resolve, reject);
      },
    };
  }
  return {
    db: {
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
      select() { return query({ table: undefined }, true); },
    },
  };
});

import { reviewsActions } from "@/modules/reviews/actions";

type Action = {
  handler: (input: Record<string, unknown>, ctx: unknown) => Promise<unknown>;
};

const REVIEW_ID = "11111111-1111-4111-8111-111111111111";
const POST_ID = "22222222-2222-4222-8222-222222222222";
const account = { id: "alice", name: "Alice", role: "user" };
const admin = { id: "admin", name: "Admin", role: "admin" };

const voteHelpful = reviewsActions.voteHelpful as unknown as Action;
const toggleHelpfulVote = reviewsActions.toggleHelpfulVote as unknown as Action;
const deleteReview = reviewsActions.deleteReview as unknown as Action;

beforeEach(() => {
  state.inserts.length = 0;
  state.updates.length = 0;
  state.deletes.length = 0;
  state.selected.length = 0;
});

describe("reviews public and admin actions", () => {
  it("refuses a vote toggle from an anonymous visitor", async () => {
    await expect(toggleHelpfulVote.handler(
      { targetType: "post", reviewId: REVIEW_ID },
      { locals: {} },
    )).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(state.inserts).toHaveLength(0);
    expect(state.deletes).toHaveLength(0);
  });

  it("records the helpful vote of the signed-in Account", async () => {
    state.selected.push([], [{ value: 1 }]);
    await expect(toggleHelpfulVote.handler(
      { targetType: "post", reviewId: REVIEW_ID },
      { locals: { user: account } },
    )).resolves.toEqual({ voted: true, helpfulCount: 1 });
    expect(state.inserts[0].values).toEqual({ reviewId: REVIEW_ID, userId: account.id });
    expect(state.deletes).toHaveLength(0);
  });

  it("withdraws only the signed-in Account's vote", async () => {
    state.selected.push([{ reviewId: REVIEW_ID }], [{ value: 0 }]);
    await expect(toggleHelpfulVote.handler(
      { targetType: "post", reviewId: REVIEW_ID },
      { locals: { user: account } },
    )).resolves.toEqual({ voted: false, helpfulCount: 0 });
    expect(state.deletes).toHaveLength(1);
    expect(state.inserts).toHaveLength(0);
  });

  it("casts a vote once even when the insert action is repeated", async () => {
    state.selected.push([{ value: 1 }], [{ value: 1 }]);
    await expect(voteHelpful.handler(
      { targetType: "post", reviewId: REVIEW_ID },
      { locals: { user: account } },
    )).resolves.toEqual({ voted: true, helpfulCount: 1 });
    expect(state.inserts).toHaveLength(1);
  });

  it("guards review deletion behind an administrator", async () => {
    await expect(deleteReview.handler(
      { id: REVIEW_ID, targetType: "post", targetId: POST_ID },
      { locals: { user: account } },
    )).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(state.deletes).toHaveLength(0);
  });

  it("deletes a review for an administrator", async () => {
    state.selected.push([{ postId: POST_ID }], [{ rating: 5 }]);
    await expect(deleteReview.handler(
      { id: REVIEW_ID, targetType: "post", targetId: POST_ID },
      { locals: { user: admin } },
    )).resolves.toEqual({ success: true });
    expect(state.deletes).toHaveLength(1);
    expect(state.updates[0].values).toEqual({ ratingAverage100: 500, ratingCount: 1 });
  });

  it("reports a missing review as NOT_FOUND", async () => {
    state.selected.push([]);
    await expect(deleteReview.handler(
      { id: REVIEW_ID, targetType: "post", targetId: POST_ID },
      { locals: { user: admin } },
    )).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(state.deletes).toHaveLength(0);
  });
});
