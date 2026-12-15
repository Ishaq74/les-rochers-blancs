import type { APIRoute } from 'astro';
import { createInvoiceDelivery, type InvoiceDownload } from '@/modules/invoicing/delivery';
import {
  invoiceDownloadResponse,
  invalidInvoiceIdResponse,
  isValidInvoiceId,
} from '@/modules/invoicing/delivery/download-response';

export const prerender = false;

/**
 * Admin-only document bytes. The middleware guards every `/api/admin` route,
 * and the loader reads the document store outside the public uploads tree.
 */
export function createDownloadHandler(
  getDownload: (invoiceId: string) => Promise<InvoiceDownload | null>,
): APIRoute {
  return async ({ params }) => {
    const id = params?.id;
    if (!isValidInvoiceId(id)) return invalidInvoiceIdResponse();

    const download = await getDownload(id);
    if (!download) {
      return new Response('Invoice document not found', { status: 404 });
    }
    return invoiceDownloadResponse(download);
  };
}

const delivery = createInvoiceDelivery();

export const GET: APIRoute = createDownloadHandler((id) => delivery.getDownload(id));
