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

export type ValidationDimensionName =
  | 'snapshot' | 'xmlContract' | 'xsd' | 'schematron' | 'pdfaStructure' | 'font' | 'outputIntent' | 'attachment';

/**
 * A dimension is only `validated` when the check actually ran. `valid: false`
 * is reported both for a detected defect and for a dimension that could not be
 * checked — the two are distinguished by `status` and `blocker`.
 */
export type EmissionValidationDimension = {
  name: ValidationDimensionName;
  status: 'validated' | 'unvalidated';
  valid: boolean;
  issues: EmissionValidationIssue[];
  blocker?: string;
};

export type EmissionValidationReport = {
  /** True only when every dimension was validated and none failed. */
  valid: boolean;
  /** This pipeline never claims third-party conformance. */
  conformanceClaimed: false;
  /** Defects found by the checks that did run; these withhold emission. */
  issues: EmissionValidationIssue[];
  dimensions: EmissionValidationDimension[];
  checked: {
    profileUri: string;
    formatVersion: string;
    /** The deterministic business-term pre-check ran. */
    businessTerms: true;
    /** True only when an independent PDF/A validator actually ran. */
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
 * Precise blockers for the dimensions that cannot be validated here. Each one
 * names the primary source actually tried and why it could not be used. A
 * dimension with a blocker is reported `valid: false`, never `valid: true`.
 */
export const VALIDATION_BLOCKERS = {
  xsd: 'Official CII XSD could not be obtained: the FNFE-MPE Factur-X 1.10 download at fnfe-mpe.org/factur-x/ is gated behind an email sign-up (2026-12-14). No XSD validator artifact is vendored.',
  schematron: 'Official EN 16931 Schematron could not be obtained from the same gated FNFE-MPE bundle, and no Schematron/XSLT runner is installed in this project.',
  pdfaStructure: 'No PDF/A validator is run: VeraPDF requires a Java runtime, which is not available in this environment (java: command not found, 2026-12-14).',
} as const;

/** Backward-compatible name for callers that display the blockers as text. */
export const VALIDATION_LIMITATIONS = (Object.values(VALIDATION_BLOCKERS) as readonly string[]).concat(
  'No document is transmitted to a plateforme agréée; no NF525 or NF203 certification is claimed.',
) as readonly string[];

export class InvalidInvoiceDocumentError extends Error {
  readonly issues: EmissionValidationIssue[];

  constructor(issues: EmissionValidationIssue[]) {
    super(`Invoice document withheld by validation: ${issues.map((issue) => `${issue.rule}: ${issue.message}`).join('; ')}`);
    this.name = 'InvalidInvoiceDocumentError';
    this.issues = issues;
  }
}
