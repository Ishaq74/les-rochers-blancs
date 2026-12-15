import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const TOKEN = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const RESET_URL = `https://lesrochersblancs.fr/api/auth/reset-password?token=${TOKEN}`;
const FROM = { email: 'noreply@lesrochersblancs.fr', name: 'Les Rochers Blancs' };

let tempDir: string;
let previousCwd: string;
let send: typeof import('@/smtp/providers/log').send;

beforeAll(async () => {
  previousCwd = process.cwd();
  tempDir = await mkdtemp(join(process.env.TEMP ?? tmpdir(), 'lrbc-smtp-log-'));
  process.chdir(tempDir);
  vi.resetModules();
  ({ send } = await import('@/smtp/providers/log'));
});

afterAll(async () => {
  process.chdir(previousCwd);
  await rm(tempDir, { recursive: true, force: true });
});

async function lastRecord(): Promise<Record<string, unknown>> {
  const dir = join(tempDir, 'logs');
  const files = (await readdir(dir)).filter((file) => file.startsWith('email-outbox-')).sort();
  const content = await readFile(join(dir, files.at(-1)!), 'utf8');
  return JSON.parse(content.trim().split('\n').at(-1)!) as Record<string, unknown>;
}

describe('SMTP log outbox redaction', () => {
  it('never writes a reset token to disk, only metadata and a body hash', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await send({
        to: 'camille@example.test',
        subject: 'Réinitialisation du mot de passe',
        template: 'reset-password',
        html: `<a href="${RESET_URL}">Réinitialiser</a><p>${RESET_URL}</p>`,
        text: `→ ${RESET_URL}`,
      }, FROM);
    } finally {
      warn.mockRestore();
    }

    const fileContent = await readFile(
      join(tempDir, 'logs', (await readdir(join(tempDir, 'logs')))[0]),
      'utf8',
    );
    expect(fileContent).not.toContain(TOKEN);
    expect(fileContent).not.toContain('token=');

    const record = await lastRecord();
    expect(record).toMatchObject({
      provider: 'LOG',
      to: 'camille@example.test',
      subject: 'Réinitialisation du mot de passe',
      template: 'reset-password',
    });
    expect(record.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(record.html).toBeNull();
    expect(record.text).toBeNull();
  });

  it('redacts sensitive query values even without a template label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await send({
        to: 'olivier@example.test',
        subject: 'Lien de vérification',
        html: `<a href="https://example.test/verify?code=${TOKEN}&amp;magic=1">Ouvrir</a>`,
        text: `https://example.test/verify?code=${TOKEN}`,
      }, FROM);
    } finally {
      warn.mockRestore();
    }

    const record = await lastRecord();
    expect(JSON.stringify(record)).not.toContain(TOKEN);
    expect(JSON.stringify(record)).not.toContain('code=');
    expect(record.html).toBeNull();
    expect(record.text).toBeNull();
  });
});
