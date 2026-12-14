/** Default wiring: account resolution, invoicing seams and the access journal. */

import { invoicingLoaders } from '@/modules/invoicing/loaders';
import { createInvoiceDelivery } from '@/modules/invoicing/delivery';
import { accountLoaders } from '../loaders';
import { createAccountDocuments } from './index';

const delivery = createInvoiceDelivery();

/**
 * The authorised download seam. It never reaches into the public uploads tree:
 * both the invoice ownership check and the stored bytes go through modules.
 */
export const accountDocuments = createAccountDocuments({
  resolveCustomer: (user) => accountLoaders.resolveCustomer(user),
  getInvoice: (invoiceId) => invoicingLoaders.getInvoice(invoiceId),
  getDownload: (invoiceId) => delivery.getDownload(invoiceId),
  recordAccess: (entry) => accountLoaders.recordDocumentAccess(entry),
});
