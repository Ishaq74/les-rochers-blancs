import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { handleInvoiceDocumentAction, type InvoiceActionPorts } from '@/modules/invoicing/components/admin/document-actions';
import { deriveInvoiceStates } from '@/modules/invoicing/admin/columns';
import { invoiceTable } from '@/modules/invoicing/admin';

const labels = { confirmDelete: 'Delete?', sent: 'Sent', sendError: 'Failed' };

function ports(): InvoiceActionPorts & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    api: async (name, body) => {
      calls.push(`api:${name}:${JSON.stringify(body)}`);
      return { sent: true, invoiceId: (body as { invoiceId?: string }).invoiceId ?? 'invoice-1' };
    },
    assign: (url) => calls.push(`assign:${url}`),
    open: (url) => calls.push(`open:${url}`),
    reload: () => calls.push('reload'),
    edit: (id) => calls.push(`edit:${id}`),
    confirm: () => true,
    setFeedback: (text) => calls.push(`feedback:${text}`),
  };
}

describe('invoicing admin document actions', () => {
  it('routes emit, download, preview and send through one module-owned dispatcher', async () => {
    const p = ports();
    await handleInvoiceDocumentAction('emit', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('download', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('preview', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('send', 'invoice-1', labels, p);
    expect(p.calls).toEqual([
      'api:emitInvoiceDocument:{"invoiceId":"invoice-1"}',
      'reload',
      'assign:/api/admin/invoices/invoice-1/download',
      'open:/admin/invoices/preview?id=invoice-1',
      'api:sendInvoiceByEmail:{"invoiceId":"invoice-1","locale":"fr"}',
      'feedback:Sent',
    ]);
  });

  it('reports a failed send in the feedback element without navigating away', async () => {
    const p = ports();
    p.api = async () => ({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'transport failure' } });
    await handleInvoiceDocumentAction('send', 'invoice-1', labels, p);
    expect(p.calls).toEqual(['feedback:Failed']);
  });

  it('routes lifecycle actions through the existing issue, correction and archive contracts', async () => {
    const p = ports();
    await handleInvoiceDocumentAction('issue', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('credit-note', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('cancel', 'invoice-1', labels, p);
    await handleInvoiceDocumentAction('archive', 'invoice-1', labels, p);
    expect(p.calls).toEqual([
      'api:issueInvoice:{"id":"invoice-1"}',
      'feedback:Facture émise',
      'assign:/admin/invoices?journal=invoice-1',
      'api:issueCreditNote:{"invoiceId":"invoice-1","reason":"Avoir créé depuis l’administration"}',
      'feedback:Avoir créé',
      'assign:/admin/invoices?journal=invoice-1',
      'api:cancelInvoice:{"invoiceId":"invoice-1","reason":"Annulation créée depuis l’administration"}',
      'feedback:Facture annulée',
      'assign:/admin/invoices?journal=invoice-1',
      'api:archiveExpiredInvoices:{}',
      'feedback:Factures archivées : 0',
      'reload',
    ]);
  });

  it('refuses destructive actions without confirmation', async () => {
    const p = ports();
    p.confirm = () => false;
    for (const kind of ['issue', 'credit-note', 'cancel', 'archive', 'delete']) {
      await handleInvoiceDocumentAction(kind, 'invoice-1', labels, p);
    }
    expect(p.calls).toEqual([]);
  });

  it('reports a rejected lifecycle action without navigating away', async () => {
    const p = ports();
    p.api = async (name, body) => {
      p.calls.push(`api:${name}:${JSON.stringify(body)}`);
      return { type: 'AstroActionError', error: { code: 'CONFLICT' } };
    };
    await handleInvoiceDocumentAction('cancel', 'invoice-1', labels, p);
    expect(p.calls).toEqual([
      'api:cancelInvoice:{"invoiceId":"invoice-1","reason":"Annulation créée depuis l’administration"}',
      'feedback:Failed',
    ]);
  });

  it('declares every lifecycle row action and the derived state column', () => {
    const kinds = invoiceTable.rowActions!({ lang: 'fr' }).map((action) => action.kind);
    expect(kinds).toEqual(expect.arrayContaining(['issue', 'credit-note', 'cancel', 'archive']));
    expect(invoiceTable.columns({ lang: 'fr' }).map((column) => column.key)).toContain('state');
  });

  it('derives cancellation and archive state from the existing loader seams', async () => {
    const loaders = {
      isInvoiceCancelled: vi.fn(async (id: string) => id === 'cancelled'),
      getInvoiceArchive: vi.fn(async (id: string) => id === 'archived'
        ? { archiveState: 'intermediate_archive' }
        : id === 'active' ? { archiveState: 'active' } : null),
    };
    const states = await deriveInvoiceStates(loaders as never, [
      { id: 'draft', status: 'draft' },
      { id: 'cancelled', status: 'sent' },
      { id: 'archived', status: 'paid' },
      { id: 'active', status: 'overdue' },
    ]);
    expect(states).toEqual({
      draft: 'draft', cancelled: 'cancelled', archived: 'archived', active: 'issued',
    });
  });

  it('keeps the admin pages as adapters: no error markup or dispatch inline', () => {
    const root = process.cwd();
    const invoices = fs.readFileSync(path.join(root, 'src/pages/admin/invoices.astro'), 'utf8');
    const preview = fs.readFileSync(path.join(root, 'src/pages/admin/invoices/preview.astro'), 'utf8');
    expect(invoices).toContain('InvoiceDocumentActions');
    expect(invoices).toContain('InvoiceStateBadges');
    expect(invoices).toContain('InvoiceCorrections');
    expect(invoices).not.toContain("kind === 'emit'");
    expect(invoices).not.toContain("kind === 'issue'");
    expect(invoices).not.toContain("kind === 'archive'");
    expect(invoices).not.toContain('issueCreditNote(');
    expect(invoices).not.toContain('archiveExpiredInvoices(');
    expect(invoices).not.toContain('document-feedback');
    expect(preview).toContain('InvoicePreview');
    expect(preview).not.toContain('getPrintPreview');
    expect(preview).not.toContain('invoices.document.missing');
  });
});
