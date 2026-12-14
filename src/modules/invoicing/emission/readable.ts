import type { InvoiceSnapshotData } from '../domain';
import { FACTURX_FORMAT_VERSION, ZUGFERD_FORMAT_VERSION, type EmissionIssuer } from './contract';
import { countryCode, partyName } from './xml';

export type ReadableLine = {
  text: string;
  emphasis?: boolean;
};

export type ReadableRepresentation = {
  title: string;
  lines: ReadableLine[];
};

function money(value: string): string {
  return (Math.round(Number(value) * 100) / 100).toFixed(2);
}

/**
 * The human-readable representation is derived from the same frozen snapshot
 * as the CII XML. Ticket 05 renders it for print/preview/email; this module
 * only produces the text that goes into the PDF page.
 */
export function buildReadableRepresentation(
  snapshot: InvoiceSnapshotData,
  issuer: EmissionIssuer,
): ReadableRepresentation {
  const lines: ReadableLine[] = [
    { text: `Facture ${snapshot.number}`, emphasis: true },
    { text: `Émetteur : ${issuer.name}` },
    { text: `${issuer.addressLine}, ${issuer.postalCode} ${issuer.city} ${issuer.countryCode}` },
  ];
  if (issuer.vatId) lines.push({ text: `TVA : ${issuer.vatId}` });
  if (issuer.registrationId) lines.push({ text: `SIREN : ${issuer.registrationId}` });

  lines.push(
    { text: `Client : ${snapshot.customer ? partyName(snapshot.customer) : 'Client non renseigné'}` },
    { text: `Adresse : ${snapshot.customer?.address ?? ''}, ${snapshot.customer?.postalCode ?? ''} ${snapshot.customer?.city ?? ''} ${countryCode(snapshot.customer?.country)}` },
    { text: `Numéro : ${snapshot.number}` },
    { text: `Date d'émission : ${snapshot.issueDate}` },
    { text: `Échéance : ${snapshot.dueDate}` },
    { text: '' },
    { text: 'Désignation | Qté | PU HT | TVA | Total HT', emphasis: true },
  );

  for (const line of snapshot.lines) {
    lines.push({
      text: `${line.description} | ${line.quantity} | ${money(line.unitPrice)} | ${line.taxRate} % | ${money(line.total)}`,
    });
  }

  lines.push(
    { text: '' },
    { text: `Total HT : ${money(snapshot.subtotal)}`, emphasis: true },
  );
  for (const entry of snapshot.taxBreakdown) {
    lines.push({ text: `TVA ${entry.taxRate} % : ${money(entry.taxAmount)}` });
  }
  lines.push(
    { text: `Total TVA : ${money(snapshot.taxAmount)}` },
    { text: `Total TTC : ${money(snapshot.total)}`, emphasis: true },
    { text: `À payer : ${money(snapshot.total)}`, emphasis: true },
  );
  if (snapshot.notes) lines.push({ text: snapshot.notes });
  lines.push({
    text: `Données structurées Factur-X ${FACTURX_FORMAT_VERSION} / ZUGFeRD ${ZUGFERD_FORMAT_VERSION} — profil EN 16931.`,
  });

  return { title: `Facture ${snapshot.number}`, lines };
}
