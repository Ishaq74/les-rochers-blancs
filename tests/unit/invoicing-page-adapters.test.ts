import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { handleInvoiceDocumentAction, type InvoiceActionPorts } from '@/modules/invoicing/components/admin/document-actions';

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

  it('keeps the admin pages as adapters: no error markup or dispatch inline', () => {
    const root = process.cwd();
    const invoices = fs.readFileSync(path.join(root, 'src/pages/admin/invoices.astro'), 'utf8');
    const preview = fs.readFileSync(path.join(root, 'src/pages/admin/invoices/preview.astro'), 'utf8');
    expect(invoices).toContain('InvoiceDocumentActions');
    expect(invoices).not.toContain("kind === 'emit'");
    expect(invoices).not.toContain('document-feedback');
    expect(preview).toContain('InvoicePreview');
    expect(preview).not.toContain('getPrintPreview');
    expect(preview).not.toContain('invoices.document.missing');
  });
});
