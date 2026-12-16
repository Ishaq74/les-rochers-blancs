import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Force the passwordless local outbox. No credential value is ever logged.
const hoisted = vi.hoisted(() => {
  process.env.SMTP_PROVIDER = 'LOG';
  return { emails: [] as Array<{ kind: 'verify-email' | 'reset-password'; url: string }> };
});

import * as schema from '@/db/schema';
import { resetPasswordTemplate } from '@/smtp/templates/reset-password';
import { verifyEmailTemplate } from '@/smtp/templates/verify-email';

const DRIZZLE_ROOT = path.resolve(process.cwd(), 'drizzle');
const ORIGINAL_CWD = process.cwd();

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required for integration tests');
const adminUrl = new URL(url);
adminUrl.pathname = '/postgres';
adminUrl.search = '';
const dbName = `lrbc_auth_flows_${Date.now()}`;
const testUrl = new URL(url);
testUrl.pathname = `/${dbName}`;
testUrl.search = '';

const admin = postgres(adminUrl.toString(), { max: 1 });
const EMAIL = 'camille.authflow@example.test';
const NAME = 'Camille Authflow';
const PASSWORD = 'MotDePasseDeTest-2026!';
const NEW_PASSWORD = 'NouveauMotDePasse-2026!';
const TEST_SECRET = 'integration-only-secret-not-a-real-credential-0001';

let sql: ReturnType<typeof postgres>;
let auth: ReturnType<typeof betterAuth>;
let logSend: typeof import('@/smtp/providers/log').send;
let tempDir: string;

async function newOutboxLines(): Promise<string[]> {
  const dir = path.join(process.cwd(), 'logs');
  const files = (await readdir(dir)).filter((file) => file.startsWith('email-outbox-')).sort();
  if (files.length === 0) return [];
  const content = await readFile(path.join(dir, files.at(-1)!), 'utf8');
  return content.trim().split('\n').filter(Boolean).slice(outboxBaseline);
}

let outboxBaseline = 0;

beforeAll(async () => {
  tempDir = await mkdtemp(path.join(process.env.TEMP ?? tmpdir(), 'lrbc-auth-flows-'));
  process.chdir(tempDir);
  vi.resetModules();
  // The LOG provider computes its outbox path at import time; importing it
  // after the chdir keeps the credential-bearing test mail out of the repo.
  ({ send: logSend } = await import('@/smtp/providers/log'));

  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  sql = postgres(testUrl.toString(), { max: 1 });
  for (const file of (await readdir(DRIZZLE_ROOT)).filter((f) => f.endsWith('.sql')).sort()) {
    const content = await readFile(path.join(DRIZZLE_ROOT, file), 'utf8');
    for (const statement of content.split(/-->\s*statement-breakpoint/)) {
      if (statement.trim()) await sql.unsafe(statement);
    }
  }

  const database = drizzle(sql);
  auth = betterAuth({
    baseURL: 'http://localhost:4321',
    secret: TEST_SECRET,
    database: drizzleAdapter(database, {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      sendResetPassword: async ({ user, url }) => {
        const template = resetPasswordTemplate({ locale: 'fr', userName: user.name, resetUrl: url });
        hoisted.emails.push({ kind: 'reset-password', url });
        await logSend({
          to: user.email, subject: template.subject, html: template.html, text: template.text,
          template: 'reset-password',
        }, { email: 'noreply@lesrochersblancs.fr', name: 'Les Rochers Blancs' });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }) => {
        const template = verifyEmailTemplate({ locale: 'fr', userName: user.name, verificationUrl: url });
        hoisted.emails.push({ kind: 'verify-email', url });
        await logSend({
          to: user.email, subject: template.subject, html: template.html, text: template.text,
          template: 'verify-email',
        }, { email: 'noreply@lesrochersblancs.fr', name: 'Les Rochers Blancs' });
      },
    },
  });
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
  await admin.end();
  process.chdir(ORIGINAL_CWD);
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
});

async function failed(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the operation to be rejected');
}

function statusOf(error: unknown): unknown {
  const candidate = error as { status?: unknown; statusCode?: unknown; body?: { code?: unknown } };
  return candidate?.status ?? candidate?.statusCode ?? candidate?.body?.code;
}

async function resetTokenFromStore(): Promise<string> {
  const [row] = await sql`SELECT identifier, value FROM verification
    WHERE identifier LIKE 'reset-password:%' ORDER BY created_at DESC LIMIT 1`;
  expect(Boolean(row)).toBe(true);
  // Identifiers are `reset-password:<token>`; no token value is printed.
  return (row.identifier as string).slice('reset-password:'.length);
}

describe('auth flows against real better-auth and a disposable database', () => {
  it('signs up, blocks sign-in until verification, verifies, then signs in', async () => {
    const signedUp = await auth.api.signUpEmail({
      body: { name: NAME, email: EMAIL, password: PASSWORD },
    });
    expect(signedUp.user.emailVerified).toBe(false);
    expect(signedUp.token === null).toBe(true);

    const blocked = await failed(() => auth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
    }));
    expect([403, 'FORBIDDEN']).toContain(statusOf(blocked));

    const verifyUrl = hoisted.emails.find((mail) => mail.kind === 'verify-email')?.url;
    expect(Boolean(verifyUrl)).toBe(true);
    const verifyToken = new URL(verifyUrl!).searchParams.get('token');
    expect(Boolean(verifyToken)).toBe(true);

    const records = (await newOutboxLines()).map((line) => JSON.parse(line) as Record<string, unknown>);
    const verifyRecord = records.find((record) => record.template === 'verify-email');
    expect(Boolean(verifyRecord)).toBe(true);
    expect(verifyRecord).toMatchObject({
      provider: 'LOG', to: EMAIL, html: null, text: null,
    });
    expect(/^[a-f0-9]{64}$/.test(String(verifyRecord?.sha256))).toBe(true);
    // The outbox carries metadata and a hash, never the credential itself.
    expect(records.join('\n').includes(verifyToken!)).toBe(false);
    expect(records.join('\n').includes(verifyUrl!)).toBe(false);

    const verified = await auth.api.verifyEmail({ query: { token: verifyToken! } });
    expect(verified.status).toBe(true);
    const [user] = await sql`SELECT email_verified FROM "user" WHERE email = ${EMAIL}`;
    expect(user.email_verified).toBe(true);

    const badToken = await failed(() => auth.api.verifyEmail({ query: { token: 'not-a-jwt' } }));
    expect(Boolean(badToken)).toBe(true);

    const signedIn = await auth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
    });
    expect(typeof signedIn.token).toBe('string');
    expect((signedIn.token as string).length > 0).toBe(true);
    expect(signedIn.user.email).toBe(EMAIL);
  });

  it('requests a reset, reads the token from the verification store, resets and rejects reuse', async () => {
    outboxBaseline = (await newOutboxLines()).length;

    const requested = await auth.api.requestPasswordReset({ body: { email: EMAIL } });
    expect(requested.status).toBe(true);

    const resetToken = await resetTokenFromStore();
    const [row] = await sql`SELECT value FROM verification
      WHERE identifier = ${`reset-password:${resetToken}`}`;
    const [user] = await sql`SELECT id FROM "user" WHERE email = ${EMAIL}`;
    expect(row.value).toBe(user.id);
    // The callback URL carries the same token as the verification store.
    const callbackUrl = hoisted.emails.find((mail) => mail.kind === 'reset-password')?.url;
    expect(Boolean(callbackUrl)).toBe(true);
    expect(new URL(callbackUrl!).pathname.split('/').at(-1)).toBe(resetToken);

    const records = (await newOutboxLines()).map((line) => JSON.parse(line) as Record<string, unknown>);
    const resetRecord = records.find((record) => record.template === 'reset-password');
    expect(Boolean(resetRecord)).toBe(true);
    expect(resetRecord).toMatchObject({
      provider: 'LOG', to: EMAIL, html: null, text: null,
    });
    expect(/^[a-f0-9]{64}$/.test(String(resetRecord?.sha256))).toBe(true);
    expect(records.join('\n').includes(resetToken)).toBe(false);
    expect(records.join('\n').includes(callbackUrl!)).toBe(false);

    const beforeReset = await failed(() => auth.api.signInEmail({
      body: { email: EMAIL, password: NEW_PASSWORD },
    }));
    expect(Boolean(beforeReset)).toBe(true);

    const reset = await auth.api.resetPassword({
      body: { token: resetToken, newPassword: NEW_PASSWORD },
    });
    expect(reset.status).toBe(true);

    const oldPasswordSignIn = await failed(() => auth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
    }));
    expect(Boolean(oldPasswordSignIn)).toBe(true);
    const newPasswordSignIn = await auth.api.signInEmail({
      body: { email: EMAIL, password: NEW_PASSWORD },
    });
    expect(typeof newPasswordSignIn.token).toBe('string');
    expect((newPasswordSignIn.token as string).length > 0).toBe(true);

    const reused = await failed(() => auth.api.resetPassword({
      body: { token: resetToken, newPassword: PASSWORD },
    }));
    expect([400, 'BAD_REQUEST']).toContain(statusOf(reused));
    const unknown = await failed(() => auth.api.resetPassword({
      body: { token: 'not-a-real-reset-token', newPassword: PASSWORD },
    }));
    expect([400, 'BAD_REQUEST']).toContain(statusOf(unknown));

    const [remaining] = await sql`SELECT count(*)::int AS total FROM verification
      WHERE identifier = ${`reset-password:${resetToken}`}`;
    expect(remaining.total).toBe(0);
  });
});
