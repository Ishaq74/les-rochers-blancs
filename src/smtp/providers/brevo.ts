import { getBrevoConfig } from '../env';
import type { EmailFrom, EmailPayload } from '../types';

const API_URL = 'https://api.brevo.com/v3/smtp/email';

function safeDisplayName(name: string): string {
  return name.replace(/[\x00-\x1f\x7f"<>]/g, '').trim() || 'Les Rochers Blancs';
}

async function withTimeout<T>(fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    return await fn(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export async function send(payload: EmailPayload, from: EmailFrom): Promise<void> {
  const { apiKey } = getBrevoConfig();

  const res = await withTimeout((signal) =>
    fetch(API_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: safeDisplayName(from.name), email: from.email },
        to: [{ email: payload.to }],
        subject: payload.subject,
        htmlContent: payload.html ?? '',
        textContent: payload.text ?? '',
        ...(payload.attachments?.length
          ? {
              attachment: payload.attachments.map((attachment) => ({
                name: attachment.filename,
                content: Buffer.from(attachment.content).toString('base64'),
              })),
            }
          : {}),
      }),
      signal,
    }),
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error(`[SMTP] Brevo send error ${res.status}:`, detail.slice(0, 200));
    throw new Error(`Brevo API error (HTTP ${res.status})`);
  }
}

export async function verify(): Promise<void> {
  const { apiKey } = getBrevoConfig();

  const res = await withTimeout((signal) =>
    fetch('https://api.brevo.com/v3/account', {
      headers: { 'api-key': apiKey, Accept: 'application/json' },
      signal,
    }),
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error(`[SMTP] Brevo verify error ${res.status}:`, detail.slice(0, 200));
    throw new Error(`Brevo API error (HTTP ${res.status})`);
  }
}
