/**
 * Print preview, authorised download and email delivery of an emitted invoice.
 *
 * This module owns no emission pipeline of its own: it composes the frozen
 * snapshot and the already-emitted bytes produced by ticket 04. The printable
 * representation, the downloaded PDF and the attached Factur-X XML therefore
 * all resolve back to the same immutable snapshot.
 */

import { t, type Locale } from '@/core/i18n';
import { isSmtpConfigured, sendEmail as defaultSendEmail, type EmailAttachment, type EmailPayload } from '@/smtp';
import { assertEmailDeliveryAvailable } from '@/auth/verification-policy';
import type { InvoiceSnapshotData } from '../domain';
import {
  buildReadableRepresentation,
  issuerFromEnvironment,
  type EmissionIssuer,
  type ReadableLine,
} from '../emission';
import { invoicingLoaders } from '../loaders';

export type InvoicePrintPreview = {
  invoiceId: string;
  number: string;
  title: string;
  lines: ReadableLine[];
};

export type InvoiceDownload = {
  invoiceId: string;
  number: string;
  filename: string;
  contentType: string;
  bytes: Uint8Array;
  xml: Uint8Array;
};

export type InvoiceEmailDelivery = {
  invoiceId: string;
  to: string;
  subject: string;
  attachments: EmailAttachment[];
  journal: unknown;
  sent: true;
};

export type InvoiceDocumentLoaders = {
  getInvoice(invoiceId: string): Promise<{ id: string; invoiceNumber: string } | null>;
  getInvoiceSnapshot(invoiceId: string): Promise<InvoiceSnapshotData | null>;
  getInvoiceDocumentFiles(invoiceId: string): Promise<{
    pdf: Uint8Array;
    xml: Uint8Array;
    record: { pdfStorageKey?: string };
  } | null>;
};

export type InvoiceSentJournal = {
  invoiceId: string;
  detail?: string;
};

export type InvoiceDeliveryOptions = {
  loaders?: InvoiceDocumentLoaders;
  issuer?: EmissionIssuer;
  sendEmail?: (payload: EmailPayload) => Promise<void>;
  recordSent?: (input: InvoiceSentJournal) => Promise<unknown>;
  recordSendFailed?: (input: InvoiceSentJournal) => Promise<unknown>;
};

export type InvoiceDeliveryErrorCode = 'NO_SNAPSHOT' | 'NO_DOCUMENT' | 'NO_RECIPIENT' | 'NO_JOURNAL' | 'SEND_FAILED';

export class InvoiceDeliveryError extends Error {
  readonly code: InvoiceDeliveryErrorCode;

  constructor(code: InvoiceDeliveryErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'InvoiceDeliveryError';
    this.code = code;
  }
}

function safeFilename(value: string): string {
  return (value.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'invoice');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

function fill(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}

function customerName(snapshot: InvoiceSnapshotData): string {
  const customer = snapshot.customer;
  if (!customer) return 'Client';
  return customer.company?.trim()
    || [customer.firstName, customer.lastName].filter(Boolean).join(' ').trim()
    || 'Client';
}

/** The localized email copy lives in the four site catalogues like every other label. */
export function buildInvoiceEmail(
  locale: Locale,
  snapshot: InvoiceSnapshotData,
  readable: { lines: ReadableLine[] },
): { subject: string; text: string; html: string } {
  const values = { number: snapshot.number, name: customerName(snapshot) };
  const subject = fill(t('invoices.email.subject', locale), values);
  const lines = readable.lines.map((line) => line.text);
  const text = [
    fill(t('invoices.email.greeting', locale), values),
    '',
    fill(t('invoices.email.body', locale), values),
    '',
    ...lines,
    '',
    t('invoices.email.signature', locale),
  ].join('\n');
  const html = [
    '<div>',
    `<p>${escapeHtml(fill(t('invoices.email.greeting', locale), values))}</p>`,
    `<p>${escapeHtml(fill(t('invoices.email.body', locale), values))}</p>`,
    '<pre style="white-space:pre-wrap;font-family:monospace">',
    ...lines.map((line) => escapeHtml(line)),
    '</pre>',
    `<p>${escapeHtml(t('invoices.email.signature', locale))}</p>`,
    '</div>',
  ].join('\n');
  return { subject, text, html };
}

export function createInvoiceDelivery(options: InvoiceDeliveryOptions = {}) {
  const loaders = options.loaders ?? invoicingLoaders;
  const issuer = options.issuer ?? issuerFromEnvironment();
  const send = options.sendEmail ?? defaultSendEmail;
  const recordSent = options.recordSent;
  const recordSendFailed = options.recordSendFailed;

  return {
    /** Printable representation derived from the frozen snapshot, ticket 04 seam. */
    async getPrintPreview(invoiceId: string): Promise<InvoicePrintPreview> {
      const snapshot = await loaders.getInvoiceSnapshot(invoiceId);
      if (!snapshot) {
        throw new InvoiceDeliveryError('NO_SNAPSHOT', 'Invoice has no frozen snapshot');
      }
      const readable = buildReadableRepresentation(snapshot, issuer);
      return {
        invoiceId,
        number: snapshot.number,
        title: readable.title,
        lines: readable.lines,
      };
    },

    /** Stored bytes only: no regeneration, no public uploads path. */
    async getDownload(invoiceId: string): Promise<InvoiceDownload | null> {
      const files = await loaders.getInvoiceDocumentFiles(invoiceId);
      if (!files) return null;
      const invoice = await loaders.getInvoice(invoiceId);
      const number = invoice?.invoiceNumber
        ?? (files.record as { number?: string })?.number
        ?? safeFilename(invoiceId);
      return {
        invoiceId,
        number,
        filename: `${safeFilename(number)}.pdf`,
        contentType: 'application/pdf',
        bytes: files.pdf,
        xml: files.xml,
      };
    },

    /**
     * Send the emitted document to the Customer and journal it only once the
     * SMTP layer has accepted the message. A failed send leaves no trace of a
     * successful delivery in the lifecycle journal.
     */
    async sendByEmail(invoiceId: string, locale: Locale = 'fr'): Promise<InvoiceEmailDelivery> {
      const snapshot = await loaders.getInvoiceSnapshot(invoiceId);
      if (!snapshot) {
        throw new InvoiceDeliveryError('NO_SNAPSHOT', 'Invoice has no frozen snapshot');
      }
      const files = await loaders.getInvoiceDocumentFiles(invoiceId);
      if (!files) {
        throw new InvoiceDeliveryError('NO_DOCUMENT', 'Invoice document was not emitted');
      }
      const to = snapshot.customer?.email?.trim();
      if (!to) {
        throw new InvoiceDeliveryError('NO_RECIPIENT', 'Customer has no email address');
      }
      if (!recordSent) {
        throw new InvoiceDeliveryError('NO_JOURNAL', 'Sent journal writer is unavailable');
      }

      assertEmailDeliveryAvailable(process.env, isSmtpConfigured());
      const readable = buildReadableRepresentation(snapshot, issuer);
      const attachments: EmailAttachment[] = [
        { filename: `${safeFilename(snapshot.number)}.pdf`, contentType: 'application/pdf', content: files.pdf },
        { filename: 'factur-x.xml', contentType: 'application/xml', content: files.xml },
      ];
      const { subject, text, html } = buildInvoiceEmail(locale, snapshot, readable);

      try {
        await send({ to, subject, text, html, attachments });
      } catch (error) {
        // Ticket 67: the journal records success OR failure. A transport
        // failure is written as `send_failed`, never as a successful send.
        if (recordSendFailed) {
          await recordSendFailed({ invoiceId, detail: to });
        }
        throw new InvoiceDeliveryError('SEND_FAILED', 'Invoice email could not be sent', { cause: error });
      }
      const journal = await recordSent({ invoiceId, detail: to });

      return { invoiceId, to, subject, attachments, journal, sent: true };
    },
  };
}

export type InvoiceDelivery = ReturnType<typeof createInvoiceDelivery>;
