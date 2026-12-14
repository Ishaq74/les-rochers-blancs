import type { APIRoute } from 'astro';

import {
  AccountDocumentError,
  type AccountDocumentUser,
} from '@/modules/account/documents';
import { accountDocuments } from '@/modules/account/documents/default';
import type { InvoiceDownload } from '@/modules/invoicing/delivery';

export const prerender = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Account-only document bytes. There is no admin guard here: the session
 * identifies the Account and the account domain resolves its Customer before
 * any document is read. A denial answers 404 so an invoice cannot be probed.
 */
export function createAccountDownloadHandler(
  downloadOwnInvoice: (user: AccountDocumentUser, invoiceId: string) => Promise<InvoiceDownload>,
): APIRoute {
  return async ({ params, locals }) => {
    const sessionUser = locals?.user;
    if (!sessionUser) {
      return new Response('Sign in required', { status: 401 });
    }

    const id = params?.id;
    if (!id || !UUID.test(id)) {
      return new Response('Invalid invoice id', { status: 400 });
    }

    try {
      const download = await downloadOwnInvoice({
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
      }, id);
      return new Response(download.bytes, {
        status: 200,
        headers: {
          'Content-Type': download.contentType,
          'Content-Length': String(download.bytes.byteLength),
          'Content-Disposition': `attachment; filename="${download.filename}"`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (error) {
      if (error instanceof AccountDocumentError) {
        return new Response('Invoice document not available', { status: 404 });
      }
      throw error;
    }
  };
}

export const GET: APIRoute = createAccountDownloadHandler(
  (user, invoiceId) => accountDocuments.downloadOwnInvoice(user, invoiceId),
);
