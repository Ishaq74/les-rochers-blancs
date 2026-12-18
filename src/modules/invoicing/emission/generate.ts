import { createHash } from 'node:crypto';
import {
  DOCUMENT_SCHEMA_VERSION,
  FACTURX_EN16931_PROFILE_URI,
  FACTURX_FORMAT_VERSION,
  InvalidInvoiceDocumentError,
  type EmissionIssuer,
  type EmissionValidationReport,
  type GeneratedInvoiceDocument,
} from './contract';
import type { InvoiceSnapshotData } from '../domain';
import { buildFacturXXml } from './xml';
import { buildPdfA3 } from './pdf';
import { validatePdfA3 } from './pdf-validation';
import { validateFacturXDocument } from './validate';

function sha256(value: Uint8Array | string): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * The pure generation seam: one immutable snapshot in, one PDF/A-3 document
 * with its attached Factur-X XML out. No I/O, no clock, no database.
 */
export function generateInvoiceDocument(
  snapshot: InvoiceSnapshotData,
  issuer: EmissionIssuer,
): GeneratedInvoiceDocument {
  const xml = buildFacturXXml(snapshot, issuer);
  const pdf = buildPdfA3(snapshot, xml, issuer);
  const xmlReport = validateFacturXDocument(xml, snapshot, issuer);
  const pdfReport = validatePdfA3(pdf, xml);
  const issues = [...xmlReport.issues, ...pdfReport.issues];
  const validation: EmissionValidationReport = {
    // Conformance is never claimed. Official dimensions are validated only
    // when their tools are available; otherwise they carry blockers (see
    // VALIDATION_BLOCKERS and ADR 0008).
    valid: false,
    conformanceClaimed: false as const,
    issues,
    dimensions: [...xmlReport.dimensions, ...pdfReport.dimensions],
    checked: {
      ...xmlReport.checked,
      pdfaStructure: false,
    },
  };
  // Only real defects found by the checks that ran withhold emission. An
  // unvalidated dimension is reported false, not silently passed.
  if (issues.length > 0) throw new InvalidInvoiceDocumentError(issues);

  return {
    xml,
    pdf,
    xmlSha256: sha256(xml),
    pdfSha256: sha256(pdf),
    profileUri: FACTURX_EN16931_PROFILE_URI,
    formatVersion: FACTURX_FORMAT_VERSION,
    schemaVersion: DOCUMENT_SCHEMA_VERSION,
    validation,
  };
}
