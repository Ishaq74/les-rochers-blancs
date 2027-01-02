import { EventEmitter } from 'node:events';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DB_RESET_SQL, runDbResetCommand } from '../../src/database/commands/db-reset';

const { postgresMock, spawnMock } = vi.hoisted(() => ({
  postgresMock: vi.fn(),
  spawnMock: vi.fn(),
}));

vi.mock('node:child_process', () => ({ spawn: spawnMock }));
vi.mock('postgres', () => ({ default: postgresMock }));

const originalEnv = { ...process.env };
const tsxCli = resolve(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
const drizzleKit = resolve(process.cwd(), 'node_modules', 'drizzle-kit', 'bin.cjs');
let sqlUnsafe: ReturnType<typeof vi.fn>;
let sqlEnd: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  process.env.DATABASE_URL = 'postgresql://user:secret@db.example.test:5432/test_database';
  process.env.ADMIN_PASSWORD = 'a-valid-test-password';

  sqlUnsafe = vi.fn().mockResolvedValue(undefined);
  sqlEnd = vi.fn().mockReturnValue({ catch: vi.fn().mockResolvedValue(undefined) });
  postgresMock.mockReturnValue({ unsafe: sqlUnsafe, end: sqlEnd });
  spawnMock.mockImplementation(() => {
    const child = new EventEmitter();
    queueMicrotask(() => child.emit('exit', 0, null));
    return child;
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
  vi.restoreAllMocks();
});

describe('db reset orchestration', () => {
  it('runs reset, migrations, seed, admin and the final check in order', async () => {
    await runDbResetCommand(['--seed', '--admin', '--yes']);

    expect(sqlUnsafe).toHaveBeenCalledWith(DB_RESET_SQL);
    expect(spawnMock).toHaveBeenCalledTimes(6);
    expect(spawnMock.mock.calls.map((call) => call[1])).toEqual([
      [tsxCli, 'scripts/db-wait.ts'],
      [tsxCli, 'scripts/db-baseline.ts'],
      [drizzleKit, 'migrate'],
      [tsxCli, 'scripts/seed.ts'],
      [tsxCli, 'scripts/create-admin.ts'],
      [tsxCli, 'scripts/db-check.ts'],
    ]);
  });

  it('keeps schemas for the initial setup workflow', async () => {
    await runDbResetCommand(['--no-reset', '--seed', '--admin']);

    expect(postgresMock).not.toHaveBeenCalled();
    expect(spawnMock).toHaveBeenCalledTimes(6);
  });

  it('does not run seed or admin for the migration-only reset', async () => {
    await runDbResetCommand(['--yes']);

    expect(sqlUnsafe).toHaveBeenCalledWith(DB_RESET_SQL);
    expect(spawnMock).toHaveBeenCalledTimes(4);
    expect(spawnMock.mock.calls.map((call) => call[1])).toEqual([
      [tsxCli, 'scripts/db-wait.ts'],
      [tsxCli, 'scripts/db-baseline.ts'],
      [drizzleKit, 'migrate'],
      [tsxCli, 'scripts/db-check.ts'],
    ]);
  });

  it('refuses a missing admin secret before any database change', async () => {
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD_FILE;

    await expect(runDbResetCommand(['--admin', '--yes'])).rejects.toThrow('ADMIN_PASSWORD');
    expect(postgresMock).not.toHaveBeenCalled();
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it('stops the sequence when a child command fails', async () => {
    spawnMock.mockImplementationOnce(() => {
      const child = new EventEmitter();
      queueMicrotask(() => child.emit('exit', 1, null));
      return child;
    });

    await expect(runDbResetCommand(['--yes'])).rejects.toThrow('a échoué');
    expect(spawnMock).toHaveBeenCalledTimes(1);
    expect(sqlUnsafe).not.toHaveBeenCalled();
  });
});
