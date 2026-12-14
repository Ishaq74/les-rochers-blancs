/**
 * Contracts of the single Factur-X emission pipeline.
 *
 * The CII XML and the readable PDF are both produced from one immutable
 * `InvoiceSnapshotData`: no amount, line or party is read from a mutable table
 * while generating a document.
 */

/** Factur-X 1.10 / ZUGFeRD 2.6, EN 16931 (Comfort) profile. */
export const FACTURX_EN16931_PROFILE_URI = 'urn:factur-x.eu:1p0:en16931';
export const FACTURX_FORMAT_VERSION = '1.10';
export const ZUGFERD_FORMAT_VERSION = '2.6';

/** Profiles that are explicitly not used by this pipeline. */
export const REJECTED_PROFILE_URIS = [
  'urn:factur-x.eu:1p0:minimum',
  'urn:factur-x.eu:1p0:basicwl',
] as const;

export const CII_NAMESPACES = {
  rsm: 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100',
  ram: 'urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100',
  udt: 'urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100',
  qdt: 'urn:un:unece:uncefact:data:standard:QualifiedDataType:100',
} as const;

export const DOCUMENT_SCHEMA_VERSION = 1;
export const INVOICE_TYPE_CODE = '380';
export const CREDIT_NOTE_TYPE_CODE = '381';
export const CURRENCY_CODE = 'EUR';
export const VAT_TYPE_CODE = 'VAT';
export const PDFA_PART = 3;
export const PDFA_CONFORMANCE = 'B';
export const ATTACHMENT_FILENAME = 'factur-x.xml';
export const ATTACHMENT_MIME_TYPE = 'application/xml';

/**
 * Legal identity of the seller. These values are frozen into the generated
 * document together with the invoice snapshot; they are never reconstructed
 * from the readable PDF or from user input at render time.
 */
export type EmissionIssuer = {
  name: string;
  addressLine: string;
  city: string;
  postalCode: string;
  countryCode: string;
  /** VAT identifier (BT-31). Required for B2B invoices; omit for franchise en base. */
  vatId: string | null;
  /** SIREN / registration identifier (BT-30), when known. */
  registrationId: string | null;
  email: string | null;
};

export type EmissionValidationIssue = {
  /** XSD, SCHEMATRON, PDFA or SNAPSHOT. */
  layer: 'SNAPSHOT' | 'XSD' | 'SCHEMATRON' | 'PDFA';
  /** Business term or structural rule that failed, e.g. `BT-112`. */
  rule: string;
  message: string;
};

export type EmissionValidationReport = {
  valid: boolean;
  issues: EmissionValidationIssue[];
  checked: {
    profileUri: string;
    formatVersion: string;
    /** True when the business-term checks ran (always for this pipeline). */
    businessTerms: true;
    pdfaStructure: boolean;
  };
};

export type GeneratedInvoiceDocument = {
  /** CII XML, UTF-8, EN 16931 profile. */
  xml: string;
  /** PDF/A-3-shaped bytes with the XML attached as an Alternative file. */
  pdf: Uint8Array;
  xmlSha256: string;
  pdfSha256: string;
  profileUri: string;
  formatVersion: string;
  schemaVersion: number;
  validation: EmissionValidationReport;
};

/**
 * Honest statement of what validation does and does not do. The official
 * FNFE XSD/Schematron bundles and VeraPDF are not available offline here, so
 * validation is a deterministic, dependency-free implementation of the EN
 * 16931 business-term contract and of the PDF/A-3 structural markers this
 * pipeline emits. It is not a third-party certification.
 */
export const VALIDATION_LIMITATIONS = [
  'No official CII XSD validator is bundled: XML structure is checked against the CII element contract implemented in code.',
  'No official EN 16931 Schematron is bundled: business rules are evaluated deterministically in code.',
  'No VeraPDF run is performed: PDF/A-3 structure is checked against the markers emitted by this pipeline; font embedding and ICC conformance are not certified.',
  'No document is transmitted to a plateforme agréée, and no NF525 or NF203 certification is claimed.',
] as const;

export class InvalidInvoiceDocumentError extends Error {
  readonly issues: EmissionValidationIssue[];

  constructor(issues: EmissionValidationIssue[]) {
    super(`Invoice document withheld by validation: ${issues.map((issue) => `${issue.rule}: ${issue.message}`).join('; ')}`);
    this.name = 'InvalidInvoiceDocumentError';
    this.issues = issues;
  }
}
