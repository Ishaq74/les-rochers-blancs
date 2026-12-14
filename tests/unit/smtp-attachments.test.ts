import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const provider = vi.hoisted(() => ({ send: vi.fn(async () => {}) }));

vi.mock('@/smtp/providers/log', () => provider);

import { sendEmail } from '@/smtp';

const bytes = Uint8Array.from(Buffer.from('%PDF-1.7 invoice'));

describe('SMTP attachments', () => {
  beforeEach(() => {
    process.env.SMTP_PROVIDER = 'LOG';
    provider.send.mockClear();
  });

  afterEach(() => {
    delete process.env.SMTP_PROVIDER;
  });

  it('passes binary invoice attachments to the provider unchanged', async () => {
    const payload = {
      to: 'camille@example.test',
      subject: 'Votre facture F-2026-001',
      attachments: [
        { filename: 'F-2026-001.pdf', contentType: 'application/pdf', content: bytes },
        { filename: 'factur-x.xml', contentType: 'application/xml', content: Uint8Array.from([1, 2, 3]) },
      ],
    };

    await sendEmail(payload);

    expect(provider.send).toHaveBeenCalledTimes(1);
    expect(provider.send.mock.calls[0][0]).toBe(payload);
  });

  it('refuses an unsafe attachment filename before any provider call', async () => {
    await expect(sendEmail({
      to: 'camille@example.test',
      subject: 'Facture',
      attachments: [{ filename: '../../uploads/secret', contentType: 'application/pdf', content: bytes }],
    })).rejects.toThrow('Nom de pièce jointe invalide');

    expect(provider.send).not.toHaveBeenCalled();
  });

  it('refuses an empty attachment before any provider call', async () => {
    await expect(sendEmail({
      to: 'camille@example.test',
      subject: 'Facture',
      attachments: [{ filename: 'empty.pdf', contentType: 'application/pdf', content: new Uint8Array() }],
    })).rejects.toThrow('Pièce jointe vide');

    expect(provider.send).not.toHaveBeenCalled();
  });
});
