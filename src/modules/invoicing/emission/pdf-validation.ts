/**
 * Structural verification of the PDF/A-3 envelope emitted by this pipeline.
 *
 * This is deliberately not VeraPDF: it checks the markers we control (PDF/A
 * identification, output intent, associated XML, cross-reference table) and
 * that the readable text carries the same totals as the attached CII XML.
 */

import {
  ATTACHMENT_FILENAME,
  FACTURX_FORMAT_VERSION,
  PDFA_CONFORMANCE,
  PDFA_PART,
  type EmissionValidationIssue,
  type EmissionValidationReport,
} from './contract';
import { child, parseXml, value, type XmlNode } from './validate';

function issue(rule: string, message: string): EmissionValidationIssue {
  return { layer: 'PDFA', rule, message };
}

function hasAll(text: string, markers: string[]): string[] {
  return markers.filter((marker) => !text.includes(marker));
}

function money(value: string | null): string {
  return (Math.round(Number(value ?? 0) * 100) / 100).toFixed(2);
}

/** Values printed in the readable PDF, read independently from the XML tree. */
function xmlDisplayAmounts(root: XmlNode): Array<{ rule: string; value: string }> {
  const transaction = child(root, 'rsm:SupplyChainTradeTransaction');
  const settlement = child(transaction, 'ram:ApplicableHeaderTradeSettlement');
  const totals = child(settlement, 'ram:SpecifiedTradeSettlementHeaderMonetarySummation');
  return [
    { rule: 'BT-106', value: money(value(totals, 'ram:LineTotalAmount')) },
    { rule: 'BT-109', value: money(value(totals, 'ram:TaxTotalAmount')) },
    { rule: 'BT-112', value: money(value(totals, 'ram:GrandTotalAmount')) },
    { rule: 'BT-113', value: money(value(totals, 'ram:DuePayableAmount')) },
  ];
}

export function validatePdfA3(pdf: Uint8Array, xml: string): EmissionValidationReport {
  const issues: EmissionValidationIssue[] = [];
  const bytes = Buffer.from(pdf);
  const text = bytes.toString('latin1');

  if (!text.startsWith('%PDF-')) issues.push(issue('PDFA-header', 'Missing PDF header'));
  const missingA3 = hasAll(text, [
    `<pdfaid:part>${PDFA_PART}</pdfaid:part>`,
    `<pdfaid:conformance>${PDFA_CONFORMANCE}</pdfaid:conformance>`,
    '<pdfaExtension:schemas>',
    'AFRelationship',
  ]);
  if (missingA3.length > 0) issues.push(issue('PDFA-3', `Missing PDF/A-3 identification: ${missingA3.join(', ')}`));

  const missingStructure = hasAll(text, [
    '/Type /Catalog',
    '/Metadata',
    '/OutputIntents',
    '/DestOutputProfile',
    '/Names',
    '/EmbeddedFiles',
    '/AFRelationship /Alternative',
    `/Subtype /${'application#2Fxml'}`,
    `(${ATTACHMENT_FILENAME})`,
    'startxref',
    '%%EOF',
  ]);
  if (missingStructure.length > 0) {
    issues.push(issue('PDFA-structure', `Missing PDF/A-3 structure: ${missingStructure.join(', ')}`));
  }

  if (!bytes.includes(Buffer.from(xml, 'utf8'))) {
    issues.push(issue('PDFA-attachment', 'The attached XML differs from the generated Factur-X XML'));
  }

  try {
    const root = parseXml(xml);
    for (const amount of xmlDisplayAmounts(root)) {
      if (!text.includes(amount.value)) {
        issues.push(issue('PDFA-totals', `Readable PDF does not show ${amount.rule} (${amount.value})`));
      }
    }
    const number = value(child(root, 'rsm:ExchangedDocument'), 'ram:ID');
    if (!number || !text.includes(number)) {
      issues.push(issue('PDFA-totals', 'Readable PDF does not show the invoice number'));
    }
  } catch {
    issues.push(issue('PDFA-totals', 'Attached CII XML cannot be read'));
  }

  if (/NF\s*-?\s*(525|203)/i.test(text) || /certifi[ée]d?\s+(NF|conforme)/i.test(text)) {
    issues.push(issue('PDFA-content', 'Rendered PDF claims a certification'));
  }
  if (!text.includes(`Factur-X ${FACTURX_FORMAT_VERSION}`)) {
    issues.push(issue('PDFA-content', 'Rendered PDF does not state the Factur-X format version'));
  }

  return {
    valid: issues.length === 0,
    issues,
    checked: {
      profileUri: 'urn:factur-x.eu:1p0:en16931',
      formatVersion: FACTURX_FORMAT_VERSION,
      businessTerms: true,
      pdfaStructure: true,
    },
  };
}
