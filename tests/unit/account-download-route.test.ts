import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { AccountDocumentError } from '@/modules/account/documents';
import { createAccountDownloadHandler } from '@/pages/api/account/invoices/[id]/download';

const ID = '11111111-1111-4111-8111-111111111111';
const user = { id: 'u1', email: 'camille@example.test', name: 'Camille' };
const bytes = Uint8Array.from(Buffer.from('%PDF-1.7 own invoice'));
const download = {
  invoiceId: ID,
  number: 'F-2026-001',
  filename: 'F-2026-001.pdf',
  contentType: 'application/pdf',
  bytes,
  xml: Uint8Array.from([]),
};

function context(id: string | undefined, session = user) {
  return {
    params: id === undefined ? {} : { id },
    locals: { user: session },
  } as never;
}

describe('account invoice download route', () => {
  it('serves the stored bytes only to a signed-in Account', async () => {
    const downloadOwnInvoice = vi.fn(async () => download);
    const GET = createAccountDownloadHandler(downloadOwnInvoice);

    const response = await GET(context(ID));

    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe('attachment; filename="F-2026-001.pdf"');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(downloadOwnInvoice).toHaveBeenCalledWith(user, ID);
  });

  it('rejects an anonymous request before touching the document seam', async () => {
    const downloadOwnInvoice = vi.fn(async () => download);
    const GET = createAccountDownloadHandler(downloadOwnInvoice);

    const response = await GET(context(ID, null));

    expect(response.status).toBe(401);
    expect(downloadOwnInvoice).not.toHaveBeenCalled();
  });

  it('rejects an id that is not a UUID', async () => {
    const downloadOwnInvoice = vi.fn(async () => download);
    const GET = createAccountDownloadHandler(downloadOwnInvoice);

    const response = await GET(context('../../uploads/secret'));

    expect(response.status).toBe(400);
    expect(downloadOwnInvoice).not.toHaveBeenCalled();
  });

  it('does not reveal whether another Customer has an invoice', async () => {
    const GET = createAccountDownloadHandler(async () => {
      throw new AccountDocumentError('FORBIDDEN', 'Invoice belongs to another Customer');
    });

    expect((await GET(context(ID))).status).toBe(404);
  });

  it('is an account route outside the public uploads tree', () => {
    const path = resolve(process.cwd(), 'src/pages/api/account/invoices/[id]/download.ts');
    const source = readFileSync(path, 'utf8');

    expect(path.replaceAll('\\', '/')).toContain('/src/pages/api/account/');
    expect(source).toContain('export const GET');
    expect(source).not.toContain('findStoredUploadAbsolutePath');
    expect(source).not.toContain('/uploads');
  });
});
