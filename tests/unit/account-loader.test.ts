import { describe, expect, it, vi } from 'vitest';
import { createAccountLoaders } from '@/modules/account/loaders';

const user = { id: 'u1', email: 'camille@example.test', name: 'Camille' };
const client = { id: 'c1', userId: 'u1', email: 'camille@example.test' };
const reservation = {
  id: 'r1',
  clientId: 'c1',
  type: 'room',
  status: 'confirmed',
  startDate: '2026-04-01T10:00:00Z',
  endDate: '2026-04-03T10:00:00Z',
  guestsCount: 2,
  totalAmount: '240.00',
};

/** Files de résultats : une sélection de client, puis les six sélections du overview. */
function fakeDatabase(results: unknown[][]) {
  let call = 0;
  const chainFor = (rows: unknown[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(rows).then(resolve, reject),
    };
    return chain;
  };
  return {
    select: () => chainFor(results[call++] ?? []),
    get calls() { return call; },
  };
}

describe('Account loader', () => {
  it('exposes reservations linked to the account client', async () => {
    const database = fakeDatabase([
      [client], // client by userId
      [], // invoices
      [], // quotes
      [reservation], // reservations
      [], // comments
      [], // post reviews
      [], // contact messages
    ]);
    const loaders = createAccountLoaders(database as never);

    const overview = await loaders.overview(user);

    expect(overview.client?.id).toBe('c1');
    expect(overview.reservations).toEqual([{
      id: reservation.id,
      type: reservation.type,
      status: reservation.status,
      startDate: reservation.startDate,
      endDate: reservation.endDate,
      guestsCount: reservation.guestsCount,
      totalAmount: reservation.totalAmount,
    }]);
  });

  it('returns no reservation when the account has no client record', async () => {
    const database = fakeDatabase([
      [], // client by userId
      [], // client by email
      [], // invoices
      [], // quotes
      [], // reservations
      [], // comments
      [], // post reviews
      [], // contact messages
    ]);
    const loaders = createAccountLoaders(database as never);

    const overview = await loaders.overview(user);

    expect(overview.client).toBeNull();
    expect(overview.reservations).toEqual([]);
  });

  it('does not consult the email fallback when an explicit Account link exists', async () => {
    const database = fakeDatabase([
      [client], // client by userId
      [], [], [], [], [], [],
    ]);
    const loaders = createAccountLoaders(database as never);

    await loaders.overview(user);

    expect((database as { calls: number }).calls).toBe(7);
  });

  it('derives cancellation from the invoicing seam rather than filtering by status', async () => {
    const invoice = {
      id: 'invoice-1', invoiceNumber: 'F-2026-001', status: 'sent',
      issueDate: '2026-01-05', dueDate: '2026-02-04', total: '220.00',
    };
    const database = fakeDatabase([
      [client], [invoice], [], [], [], [], [],
    ]);
    const isInvoiceCancelled = vi.fn(async () => true);
    const loaders = createAccountLoaders(database as never, { isInvoiceCancelled });

    const overview = await loaders.overview(user);

    expect(overview.invoices).toEqual([{ ...invoice, cancelled: true }]);
    expect(isInvoiceCancelled).toHaveBeenCalledWith('invoice-1');
  });
});
