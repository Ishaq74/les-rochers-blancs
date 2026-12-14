import type { APIRoute } from 'astro';

import {
  AccountDocumentError,
  type AccountDocumentUser,
} from '@/modules/account/documents';
import { accountDocuments } from '@/modules/account/documents/default';
import type { InvoiceDownload } from '@/modules/invoicing/delivery';
import {
  invoiceDownloadResponse,
  invalidInvoiceIdResponse,
  isValidInvoiceId,
} from '@/modules/invoicing/delivery/download-response';

export const prerender = false;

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
    if (!isValidInvoiceId(id)) return invalidInvoiceIdResponse();

    try {
      const download = await downloadOwnInvoice({
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
      }, id);
      return invoiceDownloadResponse(download);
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
