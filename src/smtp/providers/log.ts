import { createHash } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { EmailFrom, EmailPayload } from '../types';

const LOGS_DIR = join(process.cwd(), 'logs');

function outboxPath(): string {
  return join(LOGS_DIR, `email-outbox-${new Date().toISOString().slice(0, 10)}.jsonl`);
}

/**
 * Default provider when no SMTP credentials are configured: every email is
 * journalled as one JSON line so it can be inspected during local dev.
 */
export async function send(payload: EmailPayload, from: EmailFrom): Promise<void> {
  const file = outboxPath();
  const record = JSON.stringify({
    timestamp: new Date().toISOString(),
    provider: 'LOG',
    from,
    to: payload.to,
    subject: payload.subject,
    html: payload.html ?? null,
    text: payload.text ?? null,
    attachments: (payload.attachments ?? []).map((attachment) => ({
      filename: attachment.filename,
      contentType: attachment.contentType,
      size: attachment.content.byteLength,
      sha256: createHash('sha256').update(attachment.content).digest('hex'),
    })),
  });

  await mkdir(LOGS_DIR, { recursive: true, mode: 0o700 });
  await appendFile(file, `${record}\n`, { mode: 0o600 });

  console.warn(`[SMTP/LOG] ${payload.to} — "${payload.subject}" → ${file}`);
}

/** Nothing to verify for the local outbox. */
export async function verify(): Promise<void> {
  // no-op
}
