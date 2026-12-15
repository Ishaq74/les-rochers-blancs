import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import { createAccountLoaders } from '@/modules/account/loaders';

const dialect = new PgDialect();
const user = { id: 'u1', email: 'camille@example.test', name: 'Camille' };
const client = { id: 'c1', userId: 'u1', email: 'camille@example.test' };

function fakeDatabase() {
  const conditions: unknown[] = [];
  let call = 0;
  const rowsByCall = [
    [client], // resolveCustomer by user id
    [], // invoices
    [], // quotes
    [], // reservations
    [], // comments
    [], // reviews
    [], // contact messages
  ];
  const chainFor = (rows: unknown[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      where: (condition: unknown) => {
        conditions.push(condition);
        return chain;
      },
      orderBy: () => chain,
      limit: () => chain,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(rows).then(resolve, reject),
    };
    return chain;
  };
  return {
    conditions,
    database: { select: () => chainFor(rowsByCall[call++] ?? []) },
  };
}

describe('account isolation without email identity', () => {
  it('scopes comments by authorId and contact messages by userId only', async () => {
    const { database, conditions } = fakeDatabase();
    const loaders = createAccountLoaders(database as never);

    await loaders.overview(user);

    const comment = dialect.sqlToQuery(conditions[4] as never);
    const message = dialect.sqlToQuery(conditions[6] as never);

    expect(comment.sql).toContain('"author_id"');
    expect(comment.sql).not.toContain('author_email');
    expect(comment.sql).not.toContain('lower(');
    expect(comment.params).toContain(user.id);

    expect(message.sql).toContain('"user_id"');
    expect(message.sql).not.toContain('"email"');
    expect(message.sql).not.toContain('lower(');
    expect(message.params).toContain(user.id);
  });
});
