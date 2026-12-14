import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { invoiceDownloadResponse, isValidInvoiceId } from '@/modules/invoicing/delivery/download-response';

describe('invoice download responses', () => {
  it('accepts only canonical UUIDs', () => {
    expect(isValidInvoiceId('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isValidInvoiceId('not-a-uuid')).toBe(false);
    expect(isValidInvoiceId('')).toBe(false);
  });

  it('applies the same attachment and safety headers on every route', () => {
    const bytes = new Uint8Array([37, 80, 68, 70]);
    const response = invoiceDownloadResponse({
      invoiceId: '11111111-1111-4111-8111-111111111111',
      number: 'F-2026-001',
      filename: 'F-2026-001.pdf',
      contentType: 'application/pdf',
      bytes,
      xml: new Uint8Array(),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Length')).toBe('4');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="F-2026-001.pdf"');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('is the helper used by both admin and account routes', () => {
    const root = process.cwd();
    for (const file of [
      'src/pages/api/admin/invoices/[id]/download.ts',
      'src/pages/api/account/invoices/[id]/download.ts',
    ]) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source).toContain('invoicing/delivery/download-response');
      expect(source).not.toContain('Cache-Control');
    }
  });
});
