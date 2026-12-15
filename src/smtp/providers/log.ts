import { createHash } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { EmailFrom, EmailPayload } from '../types';

const LOGS_DIR = join(process.cwd(), 'logs');

/** Templates whose whole body is a credential: journal metadata only. */
const CREDENTIAL_TEMPLATES = new Set(['reset-password', 'verify-email', 'delete-account']);
const SENSITIVE_PARAM = /(?:token|code|otp|magic|signature|sig|hash|key|secret|reset|verif|confirm|invite|auth|password)/i;
const SENSITIVE_QUERY = /[?&][A-Za-z0-9_.-]*(?:token|code|otp|magic|signature|sig|hash|key|secret|reset|verif|confirm|invite|auth|password)[A-Za-z0-9_.-]*=/i;
const OPAQUE_TOKEN_TEST = /\b[A-Za-z0-9_-]{32,}\b/;
const OPAQUE_TOKEN_REDACT = /\b[A-Za-z0-9_-]{32,}\b/g;

function outboxPath(): string {
  return join(LOGS_DIR, `email-outbox-${new Date().toISOString().slice(0, 10)}.jsonl`);
}

function containsCredential(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.replace(/&amp;/g, '&');
  return SENSITIVE_QUERY.test(normalized) || OPAQUE_TOKEN_TEST.test(normalized);
}

/** Keep a readable body for ordinary mail, but never persist a credential. */
function redact(value: string | undefined): string | null {
  if (!value) return null;
  return value
    .replace(/&amp;/g, '&')
    .replace(/https?:\/\/[^\s"'<>]+/gi, (url) =>
      SENSITIVE_PARAM.test(url) ? '[REDACTED_URL]' : url,
    )
    .replace(/([?&][A-Za-z0-9_.-]+=)[^&\s"'<>]+/gi, (match, name: string) =>
      SENSITIVE_PARAM.test(name) ? `${name}[REDACTED]` : match,
    )
    .replace(OPAQUE_TOKEN_REDACT, '[REDACTED_TOKEN]');
}

/**
 * Default provider when no SMTP credentials are configured: every email is
 * journalled as one JSON line so it can be inspected during local dev. Reset,
 * verification and magic-link values are stripped before anything is written:
 * a readable outbox must never become a credential store.
 */
export async function send(payload: EmailPayload, from: EmailFrom): Promise<void> {
  const file = outboxPath();
  const isCredentialEmail = (payload.template ? CREDENTIAL_TEMPLATES.has(payload.template) : false)
    || containsCredential(payload.html)
    || containsCredential(payload.text);
  const sha256 = createHash('sha256')
    .update(payload.html ?? '')
    .update('\n')
    .update(payload.text ?? '')
    .digest('hex');

  const record = JSON.stringify({
    timestamp: new Date().toISOString(),
    provider: 'LOG',
    from,
    to: payload.to,
    subject: redact(payload.subject),
    template: payload.template ?? null,
    // Body hashes stay useful for debugging without retaining the body.
    sha256,
    html: isCredentialEmail ? null : redact(payload.html),
    text: isCredentialEmail ? null : redact(payload.text),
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
