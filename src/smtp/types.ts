// ─── SMTP Provider Types ─────────────────────────────────────────────
// Framework-agnostic contracts shared by the email layer.

export type SmtpProvider = 'BREVO' | 'RESEND' | 'NODEMAILER' | 'LOG';

export interface EmailFrom {
  email: string;
  name: string;
}

/** A binary attachment, e.g. the emitted PDF/A-3 invoice and its Factur-X XML. */
export interface EmailAttachment {
  filename: string;
  contentType: string;
  content: Uint8Array;
}

export interface EmailPayload {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  attachments?: EmailAttachment[];
  /** Template identifier, used by the local outbox for metadata-only logging. */
  template?: string;
}

export type ProviderSendFn = (payload: EmailPayload, from: EmailFrom) => Promise<void>;
