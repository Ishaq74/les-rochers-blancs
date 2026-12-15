/**
 * The quote conversion seam. The action allocates the invoice number itself,
 * so the admin dialog only sends what the action actually reads: quoteId and
 * an optional due date. The generated number is returned for display.
 */

export type QuoteConvertApi = (
  name: string,
  body: Record<string, unknown>,
) => Promise<Record<string, any>>;

export type QuoteConvertInput = {
  quoteId: string;
  dueDate?: string;
};

function unwrap(payload: Record<string, any>): Record<string, any> {
  if (!payload || typeof payload !== 'object') return {};
  return payload.data && typeof payload.data === 'object'
    ? (payload.data as Record<string, any>)
    : payload;
}

export async function convertQuote(
  input: QuoteConvertInput,
  api: QuoteConvertApi,
): Promise<{ invoiceNumber: string }> {
  const body: Record<string, unknown> = { quoteId: input.quoteId };
  if (input.dueDate) body.dueDate = input.dueDate;
  const payload = await api('convertQuoteToInvoice', body);
  const result = unwrap(payload);
  if (payload?.type === 'AstroActionError' || payload?.error || result.error) {
    throw new Error('quote conversion failed');
  }
  const invoiceNumber = String(result.invoiceNumber ?? '');
  if (!invoiceNumber) throw new Error('quote conversion returned no invoice number');
  return { invoiceNumber };
}

export function convertedQuotesHref(invoiceNumber: string): string {
  return `/admin/quotes?converted=${encodeURIComponent(invoiceNumber)}`;
}
