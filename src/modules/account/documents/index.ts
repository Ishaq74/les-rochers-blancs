/**
 * Account-scoped access to invoice documents.
 *
 * Every decision is made from the Account → Customer link resolved by the
 * account loader. An email match is only a legacy fallback inside that loader;
 * it is never consulted here. The same seam journals both granted and denied
 * attempts so a cross-customer read leaves a trace (CNIL S10).
 */

import type { InvoiceDownload } from '@/modules/invoicing/delivery';

export type AccountDocumentUser = {
  id: string;
  email: string;
  name?: string | null;
};

export type AccountDocumentErrorCode = 'NO_CUSTOMER' | 'NOT_FOUND' | 'FORBIDDEN' | 'NO_DOCUMENT';

export class AccountDocumentError extends Error {
  readonly code: AccountDocumentErrorCode;

  constructor(code: AccountDocumentErrorCode, message: string) {
    super(message);
    this.name = 'AccountDocumentError';
    this.code = code;
  }
}

export type AccountDocumentAccessEntry = {
  accountId: string;
  customerId: string | null;
  invoiceId: string;
  outcome: 'granted' | 'denied';
};

export type AccountDocumentDependencies = {
  resolveCustomer(user: AccountDocumentUser): Promise<{ id: string } | null>;
  getInvoice(invoiceId: string): Promise<{ id: string; clientId: string | null } | null>;
  getDownload(invoiceId: string): Promise<InvoiceDownload | null>;
  recordAccess(entry: AccountDocumentAccessEntry): Promise<unknown>;
};

export function createAccountDocuments(dependencies: AccountDocumentDependencies) {
  return {
    /** Download bytes only when the invoice belongs to this Account's Customer. */
    async downloadOwnInvoice(user: AccountDocumentUser, invoiceId: string): Promise<InvoiceDownload> {
      const customer = await dependencies.resolveCustomer(user);
      const entry = {
        accountId: user.id,
        customerId: customer?.id ?? null,
        invoiceId,
      };

      const deny = async (code: AccountDocumentErrorCode, message: string): Promise<never> => {
        await dependencies.recordAccess({ ...entry, outcome: 'denied' });
        throw new AccountDocumentError(code, message);
      };

      if (!customer) {
        return deny('NO_CUSTOMER', 'No Customer is linked to this Account');
      }
      const invoice = await dependencies.getInvoice(invoiceId);
      if (!invoice) {
        return deny('NOT_FOUND', 'Invoice not found');
      }
      if (invoice.clientId !== customer.id) {
        return deny('FORBIDDEN', 'Invoice belongs to another Customer');
      }
      const download = await dependencies.getDownload(invoiceId);
      if (!download) {
        return deny('NO_DOCUMENT', 'Invoice document was not emitted');
      }

      await dependencies.recordAccess({ ...entry, outcome: 'granted' });
      return download;
    },
  };
}

export type AccountDocuments = ReturnType<typeof createAccountDocuments>;
