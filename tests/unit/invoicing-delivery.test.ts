import { afterEach, describe, expect, it, vi } from 'vitest';

import { createInvoiceDelivery, InvoiceDeliveryError } from '@/modules/invoicing/delivery';
import type { InvoiceSnapshotData } from '@/modules/invoicing/domain';
import type { EmissionIssuer } from '@/modules/invoicing/emission';
import type { EmailPayload } from '@/smtp';

const issuer: EmissionIssuer = {
  name: 'Les Rochers Blancs',
  addressLine: 'Semnoz',
  city: 'Annecy',
  postalCode: '74000',
  countryCode: 'FR',
  vatId: null,
  registrationId: null,
  email: null,
};

const snapshot: InvoiceSnapshotData = {
  number: 'F-2026-001',
  series: 'F',
  year: 2026,
  sequence: 1,
  issueDate: '2026-01-05',
  dueDate: '2026-02-04',
  issuedAt: '2026-01-05T10:00:00.000Z',
  customer: {
    id: 'customer-1',
    firstName: 'Camille',
    lastName: 'Martin',
    company: null,
    email: 'camille@example.test',
    phone: null,
    address: '12 rue du Phare',
    city: 'Biarritz',
    postalCode: '64200',
    country: 'France',
  },
  lines: [{
    description: 'Nuitée', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0,
  }],
  taxBreakdown: [{ taxRate: '10', taxableAmount: '200.00', taxAmount: '20.00' }],
  subtotal: '200.00',
  taxAmount: '20.00',
  total: '220.00',
  notes: null,
  sourceQuoteId: null,
};

const pdfBytes = Uint8Array.from(Buffer.from('%PDF-1.7 factur-x envelope'));
const xmlBytes = Uint8Array.from(Buffer.from('<?xml version="1.0"?><CrossIndustryInvoice/>'));

afterEach(() => {
  vi.unstubAllEnvs();
});

function setup(overrides: {
  snapshot?: InvoiceSnapshotData | null;
  files?: { pdf: Uint8Array; xml: Uint8Array; record: Record<string, unknown> } | null;
} = {}) {
  const sendEmail = vi.fn<[EmailPayload], Promise<void>>(async () => {});
  const recordSent = vi.fn<[{ invoiceId: string; detail?: string }], Promise<unknown>>(
    async (input) => ({ invoiceId: input.invoiceId, eventType: 'sent' }),
  );
  const recordSendFailed = vi.fn<[{ invoiceId: string; detail?: string }], Promise<unknown>>(
    async (input) => ({ invoiceId: input.invoiceId, eventType: 'send_failed' }),
  );
  const loaders = {
    getInvoice: vi.fn(async (id: string) => ({ id, invoiceNumber: 'F-2026-001' })),
    getInvoiceSnapshot: vi.fn(async () => overrides.snapshot === undefined ? snapshot : overrides.snapshot),
    getInvoiceDocumentFiles: vi.fn(async () => overrides.files === undefined
      ? { pdf: pdfBytes, xml: xmlBytes, record: {} }
      : overrides.files),
  };
  const delivery = createInvoiceDelivery({
    loaders: loaders as never, issuer, sendEmail, recordSent, recordSendFailed,
  });
  return { delivery, loaders, sendEmail, recordSent, recordSendFailed };
}

describe('invoice document delivery', () => {
  it('builds the printable preview from the frozen snapshot', async () => {
    const { delivery } = setup();

    const preview = await delivery.getPrintPreview('invoice-1');

    expect(preview).toMatchObject({ invoiceId: 'invoice-1', number: 'F-2026-001' });
    expect(preview.title).toBe('Facture F-2026-001');
    const text = preview.lines.map((line) => line.text).join('\n');
    expect(text).toContain('Client : Camille Martin');
    expect(text).toContain('Nuitée | 2 | 100.00 | 10 % | 200.00');
    expect(text).toContain('Total TTC : 220.00');
  });

  it('refuses a preview when the invoice has no snapshot', async () => {
    const { delivery } = setup({ snapshot: null });

    await expect(delivery.getPrintPreview('invoice-1'))
      .rejects.toBeInstanceOf(InvoiceDeliveryError);
  });

  it('serves the exact stored PDF bytes and the attached XML for download', async () => {
    const { delivery } = setup();

    const download = await delivery.getDownload('invoice-1');

    expect(download).toMatchObject({
      invoiceId: 'invoice-1',
      number: 'F-2026-001',
      filename: 'F-2026-001.pdf',
      contentType: 'application/pdf',
    });
    expect(download?.bytes).toEqual(pdfBytes);
    expect(download?.xml).toEqual(xmlBytes);
  });

  it('returns no download when the document was not emitted', async () => {
    const { delivery } = setup({ files: null });

    expect(await delivery.getDownload('invoice-1')).toBeNull();
  });

  it('emails the customer from the snapshot, attaches the emitted bytes and journals a successful send', async () => {
    const { delivery, sendEmail, recordSent } = setup();

    const result = await delivery.sendByEmail('invoice-1', 'en');

    expect(sendEmail).toHaveBeenCalledTimes(1);
    const payload = sendEmail.mock.calls[0][0];
    expect(payload.to).toBe('camille@example.test');
    expect(payload.subject).toBe('Your invoice F-2026-001');
    expect(payload.text).toContain('Hello Camille Martin,');
    expect(payload.text).toContain('Total TTC : 220.00');
    expect(payload.attachments?.map((attachment) => attachment.filename)).toEqual([
      'F-2026-001.pdf', 'factur-x.xml',
    ]);
    expect(payload.attachments?.[0].content).toEqual(pdfBytes);
    expect(payload.attachments?.[1].content).toEqual(xmlBytes);
    expect(recordSent).toHaveBeenCalledTimes(1);
    expect(recordSent).toHaveBeenCalledWith({ invoiceId: 'invoice-1', detail: 'camille@example.test' });
    expect(result).toMatchObject({ invoiceId: 'invoice-1', to: 'camille@example.test', sent: true });
  });

  it('localises the email copy in all four locales', async () => {
    for (const [locale, subject] of [
      ['fr', 'Votre facture F-2026-001'],
      ['en', 'Your invoice F-2026-001'],
      ['ar', 'فاتورتك F-2026-001'],
      ['zh', '您的发票 F-2026-001'],
    ] as const) {
      const { delivery, sendEmail } = setup();
      await delivery.sendByEmail('invoice-1', locale);
      expect(sendEmail.mock.calls[0][0].subject).toBe(subject);
    }
  });

  it('fails closed in production without a real SMTP provider instead of using the LOG outbox', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SMTP_PROVIDER', 'LOG');
    const { delivery, sendEmail, recordSent } = setup();

    await expect(delivery.sendByEmail('invoice-1')).rejects.toThrow(/SMTP/);

    expect(sendEmail).not.toHaveBeenCalled();
    expect(recordSent).not.toHaveBeenCalled();
  });

  it('journals a failed send as send_failed and never as a successful send', async () => {
    const { delivery, sendEmail, recordSent, recordSendFailed } = setup();
    sendEmail.mockRejectedValueOnce(new Error('SMTP down'));

    await expect(delivery.sendByEmail('invoice-1')).rejects.toMatchObject({ code: 'SEND_FAILED' });

    expect(recordSent).not.toHaveBeenCalled();
    expect(recordSendFailed).toHaveBeenCalledWith({ invoiceId: 'invoice-1', detail: 'camille@example.test' });
  });

  it('does not send or journal when the document is missing', async () => {
    const { delivery, sendEmail, recordSent } = setup({ files: null });

    await expect(delivery.sendByEmail('invoice-1'))
      .rejects.toMatchObject({ code: 'NO_DOCUMENT' });

    expect(sendEmail).not.toHaveBeenCalled();
    expect(recordSent).not.toHaveBeenCalled();
  });

  it('does not send to a customer without an email address', async () => {
    const { delivery, sendEmail, recordSent } = setup({
      snapshot: { ...snapshot, customer: { ...snapshot.customer!, email: null } },
    });

    await expect(delivery.sendByEmail('invoice-1'))
      .rejects.toMatchObject({ code: 'NO_RECIPIENT' });

    expect(sendEmail).not.toHaveBeenCalled();
    expect(recordSent).not.toHaveBeenCalled();
  });
});
