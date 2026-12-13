import type { EmailFrom, SmtpProvider } from './types';

// No dotenv import here: Astro and `tsx --env-file=.env` populate process.env
// before this module is loaded.

const SMTP_PROVIDERS: readonly SmtpProvider[] = ['BREVO', 'RESEND', 'NODEMAILER', 'LOG'];
const REAL_PROVIDERS: readonly SmtpProvider[] = ['BREVO', 'RESEND', 'NODEMAILER'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_FROM_EMAIL = 'noreply@lesrochersblancs.fr';
const DEFAULT_FROM_NAME = 'Les Rochers Blancs';

export interface NodemailerConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

export interface BrevoConfig {
  apiKey: string;
}

export interface ResendConfig {
  apiKey: string;
}

function env(name: string): string {
  return (process.env[name] ?? '').trim();
}

function isRealProvider(provider: SmtpProvider): boolean {
  return (REAL_PROVIDERS as readonly string[]).includes(provider);
}

/**
 * Active provider. Any unknown/unset value falls back to LOG: the local
 * JSONL outbox. This function never throws — "no credentials" is a valid
 * development setup.
 */
export function getSmtpProvider(): SmtpProvider {
  const raw = env('SMTP_PROVIDER').toUpperCase();
  if ((SMTP_PROVIDERS as readonly string[]).includes(raw)) return raw as SmtpProvider;
  if (raw) console.warn(`[SMTP] SMTP_PROVIDER "${raw}" invalide — défaut : LOG (journal local)`);
  return 'LOG';
}

/** True only for a real delivery provider whose required variables are set. */
export function isSmtpConfigured(): boolean {
  const provider = getSmtpProvider();
  if (!isRealProvider(provider)) return false;

  switch (provider) {
    case 'BREVO':
      return Boolean(env('BREVO_API_KEY'));
    case 'RESEND':
      return Boolean(env('RESEND_API_KEY'));
    case 'NODEMAILER':
      return Boolean(env('SMTP_HOST'));
    default:
      return false;
  }
}

export function getSmtpFrom(): EmailFrom {
  const email = env('SMTP_FROM_EMAIL') || DEFAULT_FROM_EMAIL;
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    throw new Error(`SMTP_FROM_EMAIL invalide : "${email}"`);
  }
  if (/[\r\n]/.test(email)) {
    throw new Error('SMTP_FROM_EMAIL contient des retours à la ligne');
  }

  // Display names are sanitized here (and again by the providers) to avoid
  // header injection, but a bad env value must not break local logging.
  const name = (process.env.SMTP_FROM_NAME ?? '').replace(/[\r\n]+/g, ' ').trim() || DEFAULT_FROM_NAME;

  return { email, name };
}

export function getNodemailerConfig(): NodemailerConfig {
  const host = env('SMTP_HOST');
  if (!host) {
    throw new Error('SMTP_HOST est requis lorsque SMTP_PROVIDER=NODEMAILER');
  }

  const portRaw = env('SMTP_PORT') || '587';
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`SMTP_PORT invalide : "${portRaw}" (doit être entre 1 et 65535)`);
  }

  return {
    host,
    port,
    secure: env('SMTP_SECURE') === 'true',
    user: env('SMTP_USER'),
    pass: env('SMTP_PASS'),
  };
}

function requireApiKey(name: string): string {
  const key = env(name);
  if (!key) {
    throw new Error(`${name} est requis lorsque SMTP_PROVIDER=${getSmtpProvider()}`);
  }
  return key;
}

export function getBrevoConfig(): BrevoConfig {
  return { apiKey: requireApiKey('BREVO_API_KEY') };
}

export function getResendConfig(): ResendConfig {
  return { apiKey: requireApiKey('RESEND_API_KEY') };
}

/** Mask an API key for logs: `abcd...wxyz`. */
export function maskApiKey(key: string): string {
  if (!key) return '(non défini)';
  if (key.length <= 8) return '***';
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}

/** Lightweight configuration check — no network call. */
export function checkSmtpConfig(): { ok: boolean; provider: SmtpProvider; error?: string } {
  const provider = getSmtpProvider();

  // The local outbox always works, even with no credentials at all.
  if (provider === 'LOG') return { ok: true, provider };

  try {
    getSmtpFrom();
    if (provider === 'BREVO') getBrevoConfig();
    else if (provider === 'RESEND') getResendConfig();
    else getNodemailerConfig();
    return { ok: true, provider };
  } catch (err) {
    return {
      ok: false,
      provider,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
