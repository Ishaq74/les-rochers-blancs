/**
 * The one contract shared by the admin and account download routes: UUID
 * validation and the headers applied to emitted document bytes.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidInvoiceId(id: string | undefined): id is string {
  return Boolean(id && UUID.test(id));
}

export function invalidInvoiceIdResponse(): Response {
  return new Response('Invalid invoice id', { status: 400 });
}

export type DownloadBytes = {
  contentType: string;
  filename: string;
  bytes: Uint8Array;
};

export function invoiceDownloadResponse(download: DownloadBytes): Response {
  return new Response(new Uint8Array(download.bytes), {
    status: 200,
    headers: {
      'Content-Type': download.contentType,
      'Content-Length': String(download.bytes.byteLength),
      'Content-Disposition': `attachment; filename="${download.filename}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
