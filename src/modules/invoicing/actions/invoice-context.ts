/**
 * The shared sequence behind every invoice write: select the row, guard its
 * lifecycle state, read the frozen snapshot and append one journal event.
 * Issuing, correcting, sending, emitting, deleting and quote conversion all go
 * through this seam so the guard can never drift between paths.
 */

import { ActionError } from 'astro:actions';
import { eq } from 'drizzle-orm';
import * as schema from '@/db/schema';
import {
  buildInvoiceEvent,
  isInvoiceIssued,
  type InvoiceEventInput,
  type InvoiceSnapshotData,
} from '../domain';

type Tx = any;

export async function requireInvoice(
  tx: Tx,
  invoiceId: string,
  expected?: 'draft' | 'issued',
): Promise<Record<string, any>> {
  const [invoice] = await tx.select().from(schema.invoices)
    .where(eq(schema.invoices.id, invoiceId));
  if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
  if (expected === 'issued' && !isInvoiceIssued(invoice.status)) {
    throw new ActionError({ code: 'CONFLICT', message: 'Only an issued invoice can be changed' });
  }
  if (expected === 'draft' && isInvoiceIssued(invoice.status)) {
    throw new ActionError({ code: 'CONFLICT', message: 'An issued invoice cannot be changed' });
  }
  return invoice;
}

export async function requireInvoiceSnapshot(tx: Tx, invoiceId: string) {
  const [snapshotRow] = await tx.select().from(schema.invoiceSnapshots)
    .where(eq(schema.invoiceSnapshots.invoiceId, invoiceId));
  if (!snapshotRow) {
    throw new ActionError({ code: 'CONFLICT', message: 'Invoice has no frozen snapshot' });
  }
  return snapshotRow;
}

/** Issued invoice + frozen snapshot + the number that every journal event carries. */
export async function issuedInvoiceContext(tx: Tx, invoiceId: string) {
  const invoice = await requireInvoice(tx, invoiceId, 'issued');
  const [snapshotRow] = await tx.select().from(schema.invoiceSnapshots)
    .where(eq(schema.invoiceSnapshots.invoiceId, invoice.id));
  if (!snapshotRow) {
    throw new ActionError({ code: 'CONFLICT', message: 'Invoice has no frozen snapshot' });
  }
  const documentNumber = (snapshotRow.data as InvoiceSnapshotData | undefined)?.number
    ?? invoice.invoiceNumber;
  return { invoice, snapshotRow, documentNumber };
}

/** The only journal writer: an INSERT, inside the transaction of its cause. */
export async function appendInvoiceEvent(tx: Tx, input: InvoiceEventInput) {
  const event = buildInvoiceEvent(input);
  await tx.insert(schema.invoiceEvents).values({
    invoiceId: event.invoiceId,
    eventType: event.eventType,
    occurredAt: new Date(event.occurredAt),
    documentNumber: event.documentNumber,
    detail: event.detail,
  });
  return event;
}
