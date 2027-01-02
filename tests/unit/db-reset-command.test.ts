import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  databaseTarget,
  DB_RESET_SQL,
  parseDbResetOptions,
} from '../../src/database/commands/db-reset';

describe('db reset command', () => {
  it('defaults to a migration-only reset without seed or admin changes', () => {
    expect(parseDbResetOptions([])).toEqual({
      reset: true,
      seed: false,
      admin: false,
      yes: false,
      help: false,
    });
  });

  it('supports a non-destructive full setup and non-interactive confirmation', () => {
    expect(parseDbResetOptions(['--no-reset', '--seed', '--admin', '--yes'])).toEqual({
      reset: false,
      seed: true,
      admin: true,
      yes: true,
      help: false,
    });
  });

  it('rejects unknown options before touching the database', () => {
    expect(() => parseDbResetOptions(['--production'])).toThrow('Option inconnue');
  });

  it('describes the target without exposing credentials', () => {
    const target = databaseTarget('postgresql://user:secret@db.example.test:5433/les_rochers_blancs?sslmode=require');
    expect(target).toEqual({
      host: 'db.example.test',
      port: '5433',
      database: 'les_rochers_blancs',
    });
    expect(JSON.stringify(target)).not.toContain('secret');
  });

  it('resets both the public schema and the Drizzle migration journal', () => {
    expect(DB_RESET_SQL).toContain('DROP SCHEMA IF EXISTS public CASCADE');
    expect(DB_RESET_SQL).toContain('DROP SCHEMA IF EXISTS drizzle CASCADE');
    expect(DB_RESET_SQL).toContain('CREATE SCHEMA public');
  });

  it('exposes the documented pnpm workflows', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts['db:reset']).toBe('tsx --env-file=.env scripts/db-reset.ts');
    expect(packageJson.scripts['db:reset:seed']).toContain('--seed');
    expect(packageJson.scripts['db:reset:full']).toContain('--seed --admin');
    expect(packageJson.scripts['db:setup']).toContain('--no-reset --seed --admin');
  });
});
