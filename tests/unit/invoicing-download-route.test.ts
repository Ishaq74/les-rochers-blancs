import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { createDownloadHandler } from '@/pages/api/admin/invoices/[id]/download';

const UUID = '11111111-1111-4111-8111-111111111111';
const pdf = Uint8Array.from(Buffer.from('%PDF-1.7 invoice bytes'));

function context(id: string | undefined) {
  return { params: id === undefined ? {} : { id } } as never;
}

describe('authorised invoice download route', () => {
  it('returns the exact stored bytes with download headers', async () => {
    const getDownload = vi.fn(async () => ({
      invoiceId: UUID,
      number: 'F-2026-001',
      filename: 'F-2026-001.pdf',
      contentType: 'application/pdf',
      bytes: pdf,
      xml: Uint8Array.from([]),
    }));
    const GET = createDownloadHandler(getDownload);

    const response = await GET(context(UUID));

    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(pdf);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="F-2026-001.pdf"');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(getDownload).toHaveBeenCalledWith(UUID);
  });

  it('returns 404 when the document was not emitted', async () => {
    const GET = createDownloadHandler(async () => null);

    const response = await GET(context(UUID));

    expect(response.status).toBe(404);
  });

  it('rejects an invalid id without touching the document store', async () => {
    const getDownload = vi.fn(async () => null);
    const GET = createDownloadHandler(getDownload);

    const response = await GET(context('../../uploads/secret'));

    expect(response.status).toBe(400);
    expect(getDownload).not.toHaveBeenCalled();
  });

  it('lives behind the admin guard and never serves the public uploads tree', () => {
    const path = resolve(process.cwd(), 'src/pages/api/admin/invoices/[id]/download.ts');
    const source = readFileSync(path, 'utf8');

    expect(path.replaceAll('\\', '/')).toContain('/src/pages/api/admin/');
    expect(source).toContain('export const GET');
    expect(source).not.toContain('/uploads');
    expect(source).not.toContain('findStoredUploadAbsolutePath');
  });
});
