/**
 * The client-side dispatch of invoice admin actions. Kept in the invoicing
 * module so admin pages stay adapters: they render the descriptor and mount
 * this seam, without owning any issue/correction/archive behaviour themselves.
 */

export type InvoiceActionLabels = {
  confirmDelete: string;
  sent: string;
  sendError: string;
  confirmIssue?: string;
  confirmCreditNote?: string;
  confirmCancel?: string;
  confirmArchive?: string;
  correctionReason?: string;
  issued?: string;
  credited?: string;
  cancelled?: string;
  archived?: string;
  actionError?: string;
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

/** A raw POST to /_actions returns `{ data }`; a failure is an AstroActionError body. */
function unwrap(payload: Record<string, any>): Record<string, any> {
  if (!payload || typeof payload !== 'object') return {};
  return payload.data && typeof payload.data === 'object'
    ? (payload.data as Record<string, any>)
    : payload;
}

function isActionError(payload: Record<string, any>): boolean {
  const result = unwrap(payload);
  return payload?.type === 'AstroActionError' || Boolean(payload?.error || result.error);
}

function journalUrl(invoiceId: string): string {
  return `/admin/invoices?journal=${encodeURIComponent(invoiceId)}`;
}

export async function handleInvoiceDocumentAction(
  kind: string,
  id: string,
  labels: InvoiceActionLabels,
  ports: InvoiceActionPorts,
): Promise<void> {
  switch (kind) {
    case 'journal':
      ports.assign(journalUrl(id));
      return;
    case 'edit':
      ports.edit(id);
      return;
    case 'issue': {
      if (!ports.confirm(labels.confirmIssue ?? 'Émettre cette facture ?')) return;
      try {
        const payload = await ports.api('issueInvoice', { id });
        if (isActionError(payload)) throw new Error('issue failed');
        const result = unwrap(payload);
        ports.setFeedback(`${labels.issued ?? 'Facture émise'} ${result.invoiceNumber ?? ''}`.trim());
        ports.assign(journalUrl(id));
      } catch {
        ports.setFeedback(labels.actionError ?? labels.sendError);
      }
      return;
    }
    case 'credit-note': {
      if (!ports.confirm(labels.confirmCreditNote ?? 'Créer un avoir sur cette facture ?')) return;
      try {
        const payload = await ports.api('issueCreditNote', {
          invoiceId: id,
          reason: labels.correctionReason ?? 'Avoir créé depuis l’administration',
        });
        if (isActionError(payload)) throw new Error('credit note failed');
        const result = unwrap(payload);
        ports.setFeedback(`${labels.credited ?? 'Avoir créé'} ${result.number ?? ''}`.trim());
        ports.assign(journalUrl(id));
      } catch {
        ports.setFeedback(labels.actionError ?? labels.sendError);
      }
      return;
    }
    case 'cancel': {
      if (!ports.confirm(labels.confirmCancel ?? 'Annuler cette facture ?')) return;
      try {
        const payload = await ports.api('cancelInvoice', {
          invoiceId: id,
          reason: labels.correctionReason ?? 'Annulation créée depuis l’administration',
        });
        if (isActionError(payload)) throw new Error('cancellation failed');
        const result = unwrap(payload);
        ports.setFeedback(`${labels.cancelled ?? 'Facture annulée'} ${result.number ?? ''}`.trim());
        ports.assign(journalUrl(id));
      } catch {
        ports.setFeedback(labels.actionError ?? labels.sendError);
      }
      return;
    }
    case 'archive': {
      if (!ports.confirm(labels.confirmArchive ?? 'Archiver les factures arrivées à échéance de conservation ?')) return;
      try {
        const payload = await ports.api('archiveExpiredInvoices', {});
        if (isActionError(payload)) throw new Error('archive failed');
        const result = unwrap(payload);
        ports.setFeedback(`${labels.archived ?? 'Factures archivées'} : ${String(result.count ?? 0)}`);
        ports.reload();
      } catch {
        ports.setFeedback(labels.actionError ?? labels.sendError);
      }
      return;
    }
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
