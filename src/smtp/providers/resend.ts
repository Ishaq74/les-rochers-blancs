import { getResendConfig } from '../env';
import type { EmailFrom, EmailPayload } from '../types';

const API_URL = 'https://api.resend.com/emails';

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
  const { apiKey } = getResendConfig();

  const res = await withTimeout((signal) =>
    fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${safeDisplayName(from.name)} <${from.email}>`,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html ?? '',
        text: payload.text ?? '',
        ...(payload.attachments?.length
          ? {
              attachments: payload.attachments.map((attachment) => ({
                filename: attachment.filename,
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
    console.error(`[SMTP] Resend send error ${res.status}:`, detail.slice(0, 200));
    throw new Error(`Resend API error (HTTP ${res.status})`);
  }
}

export async function verify(): Promise<void> {
  const { apiKey } = getResendConfig();

  // Resend has no dedicated verify endpoint. GET /domains proves the key is
  // valid; a send-only key returns 401 + "restricted_api_key", which is fine.
  const res = await withTimeout((signal) =>
    fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal,
    }),
  );

  if (res.ok) return;

  const detail = await res.text().catch(() => '');
  if (res.status === 401 && detail.includes('restricted_api_key')) return;

  console.error(`[SMTP] Resend verify error ${res.status}:`, detail.slice(0, 200));
  throw new Error(`Resend API error (HTTP ${res.status})`);
}
