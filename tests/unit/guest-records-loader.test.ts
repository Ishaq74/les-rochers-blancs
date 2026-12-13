import { describe, expect, it } from 'vitest';
import { createGuestRecordsLoaders } from '@/modules/guest-records/loaders';

const clients = [
  { id: '1', firstName: 'Camille', lastName: 'Martin', email: 'camille@example.test' },
  { id: '2', firstName: 'Julien', lastName: 'Bernard', email: 'julien@example.test' },
];

const reservations = [
  { id: 'r1', type: 'room', status: 'confirmed', startDate: '2026-04-01' },
  { id: 'r2', type: 'restaurant', status: 'pending', startDate: '2026-04-02' },
];

const invoices = [
  { id: 'i1', invoiceNumber: 'F-001', status: 'paid', total: '120.00' },
  { id: 'i2', invoiceNumber: 'F-002', status: 'draft', total: '80.00' },
];

const quotes = [
  { id: 'q1', quoteNumber: 'D-001', status: 'sent', total: '120.00' },
  { id: 'q2', quoteNumber: 'D-002', status: 'accepted', total: '80.00' },
];

const messages = [
  { id: 'm1', name: 'Camille', email: 'camille@example.test', isRead: false },
  { id: 'm2', name: 'Julien', email: 'julien@example.test', isRead: true },
];

/** Database factice : les lignes servies par les loaders et les filtres qu'ils leur passent. */
function fakeDatabase(rows: unknown[]) {
  const state = { whereArgs: [] as unknown[], offsets: [] as number[], limits: [] as number[] };
  const chainFor = (isCount: boolean) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      where: (condition: unknown) => {
        state.whereArgs.push(condition);
        return chain;
      },
      orderBy: () => chain,
      limit: (value: number) => {
        state.limits.push(value);
        return chain;
      },
      offset: async (value: number) => {
        state.offsets.push(value);
        return rows;
      },
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(isCount ? [{ value: rows.length }] : rows).then(resolve, reject),
    };
    return chain;
  };
  return { select: (fields?: unknown) => chainFor(Boolean(fields)), state };
}

describe('GuestRecords admin loader', () => {
  it('retourne des lignes et des métadonnées de pagination par le seam du loader', async () => {
    const loaders = createGuestRecordsLoaders(fakeDatabase(clients) as never);
    const result = await loaders.listAdminClients({ page: 2, search: 'martin', limit: 1 });

    expect(result.items).toEqual(clients);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
  });

  it('pagine et filtre les réservations par statut et recherche', async () => {
    const db = fakeDatabase(reservations);
    const loaders = createGuestRecordsLoaders(db as never);
    const result = await loaders.listAdminReservations({ page: 2, search: 'room', status: 'confirmed', limit: 1 });

    expect(result.items).toEqual(reservations);
    expect(result.total).toBe(2);
    expect(result.page).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(db.state.offsets).toEqual([1]);
    expect(db.state.limits).toEqual([1]);
    expect(db.state.whereArgs[0]).toBeTruthy();
  });

  it('ignore un statut de réservation inconnu', async () => {
    const db = fakeDatabase(reservations);
    const loaders = createGuestRecordsLoaders(db as never);
    await loaders.listAdminReservations({ status: 'bogus' });

    expect(db.state.whereArgs[0]).toBeUndefined();
  });

  it('pagine et filtre les factures par statut et recherche', async () => {
    const db = fakeDatabase(invoices);
    const loaders = createGuestRecordsLoaders(db as never);
    const result = await loaders.listAdminInvoices({ page: 2, search: 'F-002', status: 'draft', limit: 1 });

    expect(result.items).toEqual(invoices);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(db.state.offsets).toEqual([1]);
    expect(db.state.whereArgs[0]).toBeTruthy();
  });

  it('pagine et filtre les devis par statut et recherche', async () => {
    const db = fakeDatabase(quotes);
    const loaders = createGuestRecordsLoaders(db as never);
    const result = await loaders.listAdminQuotes({ page: 2, search: 'D-001', status: 'sent', limit: 1 });

    expect(result.items).toEqual(quotes);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(db.state.offsets).toEqual([1]);
    expect(db.state.whereArgs[0]).toBeTruthy();
  });

  it('pagine et filtre les messages par non-lus et recherche', async () => {
    const db = fakeDatabase(messages);
    const loaders = createGuestRecordsLoaders(db as never);
    const result = await loaders.listAdminMessages({ page: 2, search: 'camille', unreadOnly: true, limit: 1 });

    expect(result.items).toEqual(messages);
    expect(result.total).toBe(2);
    expect(result.totalPages).toBe(2);
    expect(db.state.offsets).toEqual([1]);
    expect(db.state.whereArgs[0]).toBeTruthy();
  });

  it('laisse les messages sans filtre sans condition', async () => {
    const db = fakeDatabase(messages);
    const loaders = createGuestRecordsLoaders(db as never);
    await loaders.listAdminMessages();

    expect(db.state.whereArgs[0]).toBeUndefined();
  });
});
