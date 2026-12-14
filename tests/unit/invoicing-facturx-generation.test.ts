import { describe, expect, it } from 'vitest';
import {
  FACTURX_EN16931_PROFILE_URI,
  InvalidInvoiceDocumentError,
  REJECTED_PROFILE_URIS,
  VALIDATION_LIMITATIONS,
  documentStorageRoot,
  generateInvoiceDocument,
  validateFacturXDocument,
  validatePdfA3,
  type EmissionIssuer,
} from '@/modules/invoicing/emission';
import type { InvoiceSnapshotData } from '@/modules/invoicing/domain';

const issuer: EmissionIssuer = {
  name: 'Les Rochers Blancs',
  addressLine: 'Semnoz',
  city: 'Annecy',
  postalCode: '74000',
  countryCode: 'FR',
  vatId: 'FR40303265045',
  registrationId: '303265045',
  email: 'contact@exemple.test',
};

/** A worked example with independent, hand-checked totals. */
export const snapshot: InvoiceSnapshotData = {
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

describe('Factur-X EN 16931 generation', () => {
  it('generates a CII XML declaring the EN 16931 profile and the mandatory business terms', () => {
    const { xml } = generateInvoiceDocument(snapshot, issuer);

    expect(xml).toContain('<ram:ID>urn:factur-x.eu:1p0:en16931</ram:ID>');
    expect(xml).toContain(FACTURX_EN16931_PROFILE_URI);
    expect(xml).toContain('<ram:ID>F-2026-001</ram:ID>');
    expect(xml).toContain('<ram:TypeCode>380</ram:TypeCode>');
    expect(xml).toContain('20260105');
    expect(xml).toContain('20260204');
    expect(xml).toContain('<ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>');
    expect(xml).toContain('<ram:Name>Les Rochers Blancs</ram:Name>');
    expect(xml).toContain('<ram:Name>Les Rochers SAS</ram:Name>');
    expect(xml).toContain('<ram:CountryID>FR</ram:CountryID>');
    expect(xml).toContain('<ram:Name>Nuitée</ram:Name>');
    expect(xml).toContain('<ram:ChargeAmount>100.00</ram:ChargeAmount>');
    expect(xml).toContain('>200.00</ram:LineTotalAmount>');
  });

  it('validates mandatory business terms and their agreement with the frozen snapshot', () => {
    const { xml } = generateInvoiceDocument(snapshot, issuer);
    const report = validateFacturXDocument(xml, snapshot, issuer);

    expect(report.valid).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.checked.businessTerms).toBe(true);
    expect(report.checked.profileUri).toBe(FACTURX_EN16931_PROFILE_URI);

    const changed = { ...snapshot, total: '999.00' };
    const mismatch = validateFacturXDocument(xml, changed, issuer);
    expect(mismatch.valid).toBe(false);
    expect(mismatch.issues.map((issue) => issue.rule)).toContain('BT-112');
  });

  it('withholds an EN 16931 document that uses a transitional profile', () => {
    const { xml } = generateInvoiceDocument(snapshot, issuer);
    const minimum = xml.replace(
      FACTURX_EN16931_PROFILE_URI,
      'urn:factur-x.eu:1p0:minimum',
    );
    const report = validateFacturXDocument(minimum, snapshot, issuer);

    expect(report.valid).toBe(false);
    expect(report.issues.map((issue) => issue.rule)).toContain('BT-24');
    expect(REJECTED_PROFILE_URIS).toContain('urn:factur-x.eu:1p0:minimum');
    expect(REJECTED_PROFILE_URIS).toContain('urn:factur-x.eu:1p0:basicwl');
  });

  it('withholds an invoice snapshot with no buyer, no lines or incoherent totals', () => {
    expect(() => generateInvoiceDocument({ ...snapshot, customer: null }, issuer))
      .toThrow(InvalidInvoiceDocumentError);
    expect(() => generateInvoiceDocument({ ...snapshot, lines: [] }, issuer))
      .toThrow(InvalidInvoiceDocumentError);
    expect(() => generateInvoiceDocument({ ...snapshot, subtotal: '999.00' }, issuer))
      .toThrow(InvalidInvoiceDocumentError);

    try {
      generateInvoiceDocument({ ...snapshot, customer: null }, issuer);
    } catch (error) {
      expect((error as InvalidInvoiceDocumentError).issues.map((issue) => issue.rule))
        .toContain('BT-44');
    }
  });

  it('produces a PDF/A-3 whose attached XML and readable totals come from one snapshot', () => {
    const document = generateInvoiceDocument(snapshot, issuer);
    const bytes = Buffer.from(document.pdf);
    const pdf = bytes.toString('latin1');

    expect(pdf.startsWith('%PDF-1.7')).toBe(true);
    expect(pdf).toContain('/Type /Catalog');
    expect(pdf).toContain('/OutputIntents');
    expect(pdf).toContain('/EmbeddedFiles');
    expect(pdf).toContain('/AFRelationship /Alternative');
    expect(pdf).toContain('/Subtype /application#2Fxml');
    expect(pdf).toContain('<pdfaid:part>3</pdfaid:part>');
    expect(pdf).toContain('<pdfaid:conformance>B</pdfaid:conformance>');
    expect(bytes.includes(Buffer.from(document.xml, 'utf8'))).toBe(true);

    expect(pdf).toContain('F-2026-001');
    expect(pdf).toContain('253.00');
    expect(pdf).toContain('230.00');
    expect(pdf).toContain('23.00');

    const report = validatePdfA3(document.pdf, document.xml);
    expect(report.valid).toBe(true);
    expect(report.issues).toEqual([]);
    expect(document.validation.valid).toBe(true);
    expect(document.validation.checked.pdfaStructure).toBe(true);
  });

  it('withholds a PDF that no longer identifies itself as PDF/A-3', () => {
    const { pdf, xml } = generateInvoiceDocument(snapshot, issuer);
    const tampered = Buffer.from(pdf).toString('latin1')
      .replace('<pdfaid:part>3</pdfaid:part>', '<pdfaid:part>1</pdfaid:part>');

    const report = validatePdfA3(Buffer.from(tampered, 'latin1'), xml);
    expect(report.valid).toBe(false);
    expect(report.issues.map((issue) => issue.rule)).toContain('PDFA-3');
  });

  it('never renders a certification claim in the XML or the readable PDF', () => {
    const { pdf, xml } = generateInvoiceDocument(snapshot, issuer);
    const rendered = `${xml}\n${Buffer.from(pdf).toString('latin1')}`;

    expect(rendered).not.toMatch(/NF\s*-?\s*(525|203)/i);
    expect(rendered).not.toMatch(/certifi[ée]d?\s+(NF|conforme)/i);
    expect(rendered).not.toMatch(/plateforme\s+agr[ée]e/i);
  });

  it('documents honestly that validation is structural and not a certification', () => {
    const limitations = VALIDATION_LIMITATIONS.join('\n');

    expect(limitations).toMatch(/No official CII XSD/);
    expect(limitations).toMatch(/No official EN 16931 Schematron/);
    expect(limitations).toMatch(/No VeraPDF/);
    expect(limitations).toMatch(/not certified/);
    expect(limitations).toMatch(/plateforme agréée/);
    expect(limitations).toMatch(/no NF525 or NF203 certification is claimed/i);
  });

  it('keeps emitted documents outside the public uploads tree', () => {
    expect(documentStorageRoot().replace(/\\/g, '/')).not.toMatch(/\/uploads(?:\/|$)/);
  });
});
