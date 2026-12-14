import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { getSmtpFrom, getSmtpProvider } from './env';
import type { EmailFrom, EmailPayload, SmtpProvider } from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ATTEMPTS = 3;
const RETRYABLE_CODES = [
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
  'EPIPE',
  'EAI_AGAIN',
  'ESOCKET',
  'EDNS',
];
const RETRYABLE_MESSAGE_RE = /\b(ECONNREFUSED|ETIMEDOUT|ENOTFOUND|ECONNRESET|EPIPE|EAI_AGAIN|ESOCKET|EDNS)\b/;

async function callProvider(provider: SmtpProvider, payload: EmailPayload, from: EmailFrom): Promise<void> {
  switch (provider) {
    case 'LOG':
      return (await import('./providers/log')).send(payload, from);
    case 'BREVO':
      return (await import('./providers/brevo')).send(payload, from);
    case 'RESEND':
      return (await import('./providers/resend')).send(payload, from);
    case 'NODEMAILER':
      return (await import('./providers/nodemailer')).send(payload, from);
    default: {
      const unknown: never = provider;
      throw new Error(`Fournisseur SMTP inconnu : ${String(unknown)}`);
    }
  }
}

function isRetryable(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === 'AbortError' || err.name === 'TimeoutError') return true;

  const code = (err as NodeJS.ErrnoException).code;
  if (code && RETRYABLE_CODES.includes(code)) return true;
  if (RETRYABLE_MESSAGE_RE.test(err.message)) return true;

  // Provider errors carry the HTTP status in their message.
  return /\b(408|429|500|502|503|504)\b/.test(err.message);
}

async function writeDeadLetter(
  payload: EmailPayload,
  provider: SmtpProvider,
  err: unknown,
  attempts: number,
): Promise<void> {
  try {
    const dir = join(process.cwd(), 'logs');
    const file = join(dir, `email-dead-letter-${new Date().toISOString().slice(0, 10)}.jsonl`);
    await mkdir(dir, { recursive: true, mode: 0o700 });

    const record = JSON.stringify({
      timestamp: new Date().toISOString(),
      to: payload.to,
      subject: payload.subject,
      provider,
      attempts,
      error: err instanceof Error ? err.message : String(err),
      name: err instanceof Error ? err.name : null,
      code: (err as NodeJS.ErrnoException | undefined)?.code ?? null,
    });
    await appendFile(file, `${record}\n`, { mode: 0o600 });
  } catch (fileErr) {
    // Never mask the original delivery error with a logging error.
    console.error('[SMTP] Échec de l\'écriture du dead-letter :', fileErr);
  }
}

/** Validate, select a provider and deliver an email with bounded retries. */
export async function sendEmail(payload: EmailPayload): Promise<void> {
  if (!payload.to || payload.to.length > 254 || !EMAIL_RE.test(payload.to)) {
    throw new Error('Adresse email destinataire invalide');
  }
  if (/[\r\n]/.test(payload.subject)) {
    throw new Error('Sujet invalide : contient un retour à la ligne');
  }
  for (const attachment of payload.attachments ?? []) {
    if (!attachment.filename || attachment.filename === '.' || attachment.filename === '..'
      || /[\r\n/\\]/.test(attachment.filename)) {
      throw new Error('Nom de pièce jointe invalide');
    }
    if (!attachment.content || attachment.content.byteLength === 0) {
      throw new Error('Pièce jointe vide');
    }
  }

  const provider = getSmtpProvider();
  const from = getSmtpFrom();
  const maxAttempts = provider === 'LOG' ? 1 : MAX_ATTEMPTS;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await callProvider(provider, payload, from);
      return;
    } catch (err) {
      if (attempt === maxAttempts || !isRetryable(err)) {
        await writeDeadLetter(payload, provider, err, attempt);
        throw err;
      }

      const delay = 1000 * 2 ** (attempt - 1) + Math.floor(Math.random() * 500);
      console.warn(
        `[SMTP] Tentative ${attempt}/${maxAttempts} échouée, nouvel essai dans ${delay} ms :`,
        err instanceof Error ? err.message : String(err),
      );
      await new Promise<void>((resolve) => setTimeout(resolve, delay));
    }
  }
}
