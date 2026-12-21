/**
 * Generate a deterministic Factur-X sample document for offline validation.
 *
 *   node node_modules/tsx/dist/cli.mjs scripts/facturx-sample.ts <output-dir>
 *
 * Writes invoice.pdf and factur-x.xml. No network, no database, no secrets.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateInvoiceDocument } from '../src/modules/invoicing/emission/generate';
import type { InvoiceSnapshotData } from '../src/modules/invoicing/domain';
import type { EmissionIssuer } from '../src/modules/invoicing/emission/contract';

const issuer: EmissionIssuer = {
  name: 'Les Rochers Blancs',
  addressLine: 'Le Semnoz',
  city: 'Viuz-la-Chiesaz',
  postalCode: '74540',
  countryCode: 'FR',
  vatId: 'FR08331676205',
  registrationId: '331676205',
  email: 'facturation@lesrochersblancs.fr',
};

const snapshot: InvoiceSnapshotData = {
  number: 'F-2026-001',
  series: 'F',
  year: 2026,
  sequence: 1,
  issueDate: '2026-01-05',
  dueDate: '2026-02-04',
  issuedAt: '2026-01-05T10:00:00.000Z',
  customer: {
    id: '11111111-1111-4111-8111-111111111111',
    firstName: 'Camille',
    lastName: 'Martin',
    company: 'Les Rochers SAS',
    email: 'camille@example.test',
    phone: '0600000000',
    address: '12 rue du Phare',
    city: 'Biarritz',
    postalCode: '64200',
    country: 'France',
  },
  lines: [
    { description: 'Nuitée', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 },
    { description: 'Petit-déjeuner', quantity: '2', unitPrice: '15', taxRate: '10', total: '30', sortOrder: 1 },
  ],
  taxBreakdown: [{ taxRate: '10', taxableAmount: '230.00', taxAmount: '23.00' }],
  subtotal: '230.00',
  taxAmount: '23.00',
  total: '253.00',
  notes: 'Séjour',
  sourceQuoteId: null,
};

const output = process.argv[2] ?? 'tmp/facturx-sample';
mkdirSync(output, { recursive: true });
const document = generateInvoiceDocument(snapshot, issuer);
writeFileSync(join(output, 'invoice.pdf'), document.pdf);
writeFileSync(join(output, 'factur-x.xml'), document.xml, 'utf8');
console.log(`Wrote ${join(output, 'invoice.pdf')} and ${join(output, 'factur-x.xml')}`);
