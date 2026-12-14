import type { APIRoute } from 'astro';
import { createInvoiceDelivery, type InvoiceDownload } from '@/modules/invoicing/delivery';

export const prerender = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Admin-only document bytes. The middleware guards every `/api/admin` route,
 * and the loader reads the document store outside the public uploads tree.
 */
export function createDownloadHandler(
  getDownload: (invoiceId: string) => Promise<InvoiceDownload | null>,
): APIRoute {
  return async ({ params }) => {
    const id = params?.id;
    if (!id || !UUID.test(id)) {
      return new Response('Invalid invoice id', { status: 400 });
    }

    const download = await getDownload(id);
    if (!download) {
      return new Response('Invoice document not found', { status: 404 });
    }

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
  };
}

const delivery = createInvoiceDelivery();

export const GET: APIRoute = createDownloadHandler((id) => delivery.getDownload(id));
