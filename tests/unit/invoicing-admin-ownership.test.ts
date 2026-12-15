import { describe, expect, it } from 'vitest';
import * as guestAdmin from '@/modules/guest-records/admin';
import { invoiceTable, quoteTable } from '@/modules/invoicing/admin';
import { INVOICE_STATUSES, QUOTE_STATUSES } from '@/modules/invoicing/schema';
import { createInvoicingLoaders } from '@/modules/invoicing/loaders';

const lang = 'fr';

describe('invoicing admin seam ownership', () => {
  it('lets guest-records own only its own tables and invoicing own invoice and quote tables', () => {
    expect(guestAdmin).not.toHaveProperty('invoiceTable');
    expect(guestAdmin).not.toHaveProperty('quoteTable');
    expect(invoiceTable).toBeDefined();
    expect(quoteTable).toBeDefined();
    expect(Object.keys(guestAdmin).sort()).toEqual(['clientTable', 'messageTable', 'reservationTable']);
  });

  it('declares the writable status vocabulary once, without cancelled', () => {
    expect(INVOICE_STATUSES).toEqual(['draft', 'sent', 'paid', 'overdue']);
    expect(QUOTE_STATUSES).toEqual(['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted']);
  });

  it('derives the admin status filter options from the one vocabulary', () => {
    const filter = invoiceTable.filters!({ lang })[0];
    expect(filter.param).toBe('status');
    expect(filter.options.map((option) => option.value)).toEqual(['', ...INVOICE_STATUSES]);
    expect(filter.options.some((option) => option.value === 'cancelled')).toBe(false);
  });

  it('ignores a cancelled status filter in the loader', async () => {
    const empty = () => ({
      where: () => empty(),
      orderBy: () => empty(),
      limit: () => empty(),
      offset: () => empty(),
      then: (resolve: (value: unknown[]) => unknown) => Promise.resolve([]).then(resolve),
    });
    const database = {
      select: () => ({ from: () => empty() }),
    } as never;
    const loaders = createInvoicingLoaders(database);
    await expect(loaders.listAdminInvoices({ status: 'cancelled' })).resolves.toMatchObject({ items: [] });
  });
});
