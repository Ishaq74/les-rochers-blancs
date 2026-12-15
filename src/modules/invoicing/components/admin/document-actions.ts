/**
 * The client-side dispatch of invoice document actions. Kept in the invoicing
 * module so admin pages stay adapters: they render the descriptor and mount
 * this seam, without owning any emit/send/delete behaviour themselves.
 */

export type InvoiceActionLabels = {
  confirmDelete: string;
  sent: string;
  sendError: string;
};

export type InvoiceActionPorts = {
  api: (name: string, body: Record<string, unknown>) => Promise<Record<string, any>>;
  assign: (url: string) => void;
  open: (url: string) => void;
  reload: () => void;
  edit: (invoiceId: string) => void;
  confirm: (message: string) => boolean;
  setFeedback: (text: string) => void;
};

export async function handleInvoiceDocumentAction(
  kind: string,
  id: string,
  labels: InvoiceActionLabels,
  ports: InvoiceActionPorts,
): Promise<void> {
  switch (kind) {
    case 'journal':
      ports.assign(`/admin/invoices?journal=${encodeURIComponent(id)}`);
      return;
    case 'edit':
      ports.edit(id);
      return;
    case 'emit':
      await ports.api('emitInvoiceDocument', { invoiceId: id });
      ports.reload();
      return;
    case 'preview':
      ports.open(`/admin/invoices/preview?id=${encodeURIComponent(id)}`);
      return;
    case 'download':
      ports.assign(`/api/admin/invoices/${encodeURIComponent(id)}/download`);
      return;
    case 'send': {
      try {
        const payload = await ports.api('sendInvoiceByEmail', { invoiceId: id, locale: 'fr' });
        // A raw POST to /_actions returns { data } on success and an
        // AstroActionError body on failure — never assume the bare handler value.
        const body = payload && typeof payload === 'object' ? (payload as Record<string, any>) : {};
        const result = body.data && typeof body.data === 'object' ? (body.data as Record<string, any>) : body;
        const failed =
          body.type === 'AstroActionError' ||
          Boolean(body.error || result.error) ||
          !(result.sent === true || result.invoiceId || result.journal);
        if (failed) throw new Error('send failed');
        ports.setFeedback(labels.sent);
      } catch {
        ports.setFeedback(labels.sendError);
      }
      return;
    }
    default:
      if (!ports.confirm(labels.confirmDelete)) return;
      await ports.api('deleteInvoice', { id });
      ports.reload();
  }
}
