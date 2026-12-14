import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { getNodemailerConfig } from '../env';
import type { EmailFrom, EmailPayload } from '../types';

let transporter: Transporter | null = null;

function safeDisplayName(name: string): string {
  return name.replace(/[\x00-\x1f\x7f"<>]/g, '').trim() || 'Les Rochers Blancs';
}

function getTransporter(): Transporter {
  if (transporter) return transporter;

  const cfg = getNodemailerConfig();
  transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    connectionTimeout: 10_000,
    socketTimeout: 10_000,
    ...(cfg.user ? { auth: { user: cfg.user, pass: cfg.pass } } : {}),
  });

  return transporter;
}

export async function send(payload: EmailPayload, from: EmailFrom): Promise<void> {
  await getTransporter().sendMail({
    from: `"${safeDisplayName(from.name)}" <${from.email}>`,
    to: payload.to,
    subject: payload.subject,
    html: payload.html,
    text: payload.text,
    attachments: (payload.attachments ?? []).map((attachment) => ({
      filename: attachment.filename,
      contentType: attachment.contentType,
      content: Buffer.from(attachment.content),
    })),
  });
}

export async function verify(): Promise<void> {
  await getTransporter().verify();
}
