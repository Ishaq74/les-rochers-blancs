/**
 * Deterministic validation of the EN 16931 business-term contract.
 *
 * The official FNFE CII XSD and EN 16931 Schematron bundles and VeraPDF are
 * not available in this offline repository. This module therefore implements
 * the structural rules and the mandatory business terms in code instead of
 * invoking third-party tooling. See `VALIDATION_LIMITATIONS` in `contract.ts`:
 * this is not a certification and no document is transmitted anywhere.
 */

import {
  CII_NAMESPACES,
  CURRENCY_CODE,
  FACTURX_EN16931_PROFILE_URI,
  FACTURX_FORMAT_VERSION,
  INVOICE_TYPE_CODE,
  REJECTED_PROFILE_URIS,
  VALIDATION_BLOCKERS,
  VAT_TYPE_CODE,
  type EmissionValidationIssue,
  type EmissionValidationReport,
} from './contract';
import type { InvoiceSnapshotData } from '../domain';
import { countryCode, date102, partyName } from './xml';

export type XmlNode = {
  name: string;
  attributes: Record<string, string>;
  text: string;
  children: XmlNode[];
};

function elementName(tag: string): string {
  return tag.trim().replace(/^<\/?/, '').replace(/\/?>$/, '').split(/\s/)[0];
}

function attributesOf(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const body = tag.trim().replace(/^\/</, '').replace(/\/?>$/, '');
  for (const match of body.matchAll(/([^\s=/]+)\s*=\s*"([^"]*)"|([^\s=/]+)\s*=\s*'([^']*)'/g)) {
    attributes[match[1] ?? match[3]] = match[2] ?? match[4];
  }
  return attributes;
}

/** A small, namespace-preserving XML reader — no external parser dependency. */
export function parseXml(xml: string): XmlNode {
  const root: XmlNode = { name: '#document', attributes: {}, text: '', children: [] };
  const stack: XmlNode[] = [root];
  let index = 0;

  while (index < xml.length) {
    if (xml.startsWith('<?', index)) {
      const end = xml.indexOf('?>', index);
      if (end < 0) throw new Error('Unterminated XML declaration');
      index = end + 2;
      continue;
    }
    if (xml.startsWith('<!--', index)) {
      const end = xml.indexOf('-->', index);
      if (end < 0) throw new Error('Unterminated XML comment');
      index = end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', index)) {
      const end = xml.indexOf(']]>', index);
      if (end < 0) throw new Error('Unterminated CDATA');
      stack[stack.length - 1].text += xml.slice(index + 9, end);
      index = end + 3;
      continue;
    }
    if (xml.startsWith('</', index)) {
      const end = xml.indexOf('>', index);
      if (end < 0) throw new Error('Unterminated closing tag');
      const name = elementName(xml.slice(index, end + 1));
      if (stack.length < 2 || stack[stack.length - 1].name !== name) {
        throw new Error(`Unbalanced closing tag: ${name}`);
      }
      stack.pop();
      index = end + 1;
      continue;
    }
    if (xml.startsWith('<', index)) {
      let end = index + 1;
      let quote = '';
      while (end < xml.length) {
        const char = xml[end];
        if (quote) {
          if (char === quote) quote = '';
        } else if (char === '"' || char === "'") {
          quote = char;
        } else if (char === '>') {
          break;
        }
        end += 1;
      }
      if (end >= xml.length) throw new Error('Unterminated XML tag');
      const tag = xml.slice(index, end + 1);
      const selfClosing = /\/\s*>$/.test(tag);
      const node: XmlNode = {
        name: elementName(tag),
        attributes: attributesOf(tag),
        text: '',
        children: [],
      };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) stack.push(node);
      index = end + 1;
      continue;
    }
    const next = xml.indexOf('<', index);
    const end = next < 0 ? xml.length : next;
    stack[stack.length - 1].text += xml.slice(index, end);
    index = end;
  }

  if (stack.length !== 1) throw new Error('Unclosed XML element');
  return root.children[0] ?? root;
}

export function child(node: XmlNode | undefined, name: string): XmlNode | undefined {
  return node?.children.find((candidate) => candidate.name === name);
}

export function children(node: XmlNode | undefined, name: string): XmlNode[] {
  return node?.children.filter((candidate) => candidate.name === name) ?? [];
}

export function path(node: XmlNode | undefined, ...names: string[]): XmlNode | undefined {
  return names.reduce<XmlNode | undefined>((current, name) => child(current, name), node);
}

export function value(node: XmlNode | undefined, ...names: string[]): string | null {
  return path(node, ...names)?.text.trim() ?? null;
}

function issue(layer: EmissionValidationIssue['layer'], rule: string, message: string): EmissionValidationIssue {
  return { layer, rule, message };
}

function amount(value: string | null | undefined): number {
  return Number(value ?? '0');
}

function agrees(left: string | null | undefined, right: string | null | undefined): boolean {
  if (left === null || left === undefined || right === null || right === undefined) return false;
  return Math.round(amount(left) * 100) === Math.round(amount(right) * 100);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_102 = /^\d{8}$/;

/** Snapshot coherence: the same arithmetic the business terms must satisfy. */
export function validateSnapshot(snapshot: InvoiceSnapshotData): EmissionValidationIssue[] {
  const issues: EmissionValidationIssue[] = [];
  if (!snapshot.number?.trim()) issues.push(issue('SNAPSHOT', 'BT-1', 'Invoice number is missing'));
  if (!ISO_DATE.test(snapshot.issueDate)) issues.push(issue('SNAPSHOT', 'BT-2', 'Issue date is not ISO 8601'));
  if (!ISO_DATE.test(snapshot.dueDate)) issues.push(issue('SNAPSHOT', 'BT-9', 'Due date is not ISO 8601'));
  if (!snapshot.customer?.company?.trim() && !`${snapshot.customer?.firstName ?? ''} ${snapshot.customer?.lastName ?? ''}`.trim()) {
    issues.push(issue('SNAPSHOT', 'BT-44', 'Buyer identity is missing'));
  }
  if (snapshot.lines.length === 0) issues.push(issue('SNAPSHOT', 'BT-151', 'Invoice has no line'));

  let lineSum = 0;
  for (const line of snapshot.lines) {
    if (!line.description.trim()) issues.push(issue('SNAPSHOT', 'BT-151', 'Line has no designation'));
    if (!(Number(line.quantity) > 0)) issues.push(issue('SNAPSHOT', 'BT-129', 'Billed quantity must be positive'));
    if (!(Number(line.unitPrice) >= 0)) issues.push(issue('SNAPSHOT', 'BT-146', 'Net price must not be negative'));
    if (!(Number(line.total) >= 0)) issues.push(issue('SNAPSHOT', 'BT-131', 'Line amount must not be negative'));
    if (!Number.isFinite(Number(line.taxRate)) || Number(line.taxRate) < 0) {
      issues.push(issue('SNAPSHOT', 'BT-155', 'VAT rate must not be negative'));
    }
    lineSum += Number(line.total);
  }
  if (!agrees(String(lineSum), snapshot.subtotal)) {
    issues.push(issue('SNAPSHOT', 'BT-106', 'Line amounts do not add up to the taxable total'));
  }

  if (snapshot.taxBreakdown.length === 0) issues.push(issue('SNAPSHOT', 'BT-109', 'VAT breakdown is missing'));
  let basisSum = 0;
  let taxSum = 0;
  for (const entry of snapshot.taxBreakdown) {
    basisSum += Number(entry.taxableAmount);
    taxSum += Number(entry.taxAmount);
  }
  if (!agrees(String(basisSum), snapshot.subtotal)) {
    issues.push(issue('SNAPSHOT', 'BT-116', 'VAT bases do not add up to the taxable total'));
  }
  if (!agrees(String(taxSum), snapshot.taxAmount)) {
    issues.push(issue('SNAPSHOT', 'BT-117', 'VAT amounts do not add up to the tax total'));
  }
  if (!agrees(String(amount(snapshot.subtotal) + amount(snapshot.taxAmount)), snapshot.total)) {
    issues.push(issue('SNAPSHOT', 'BT-112', 'Grand total is not the taxable total plus VAT'));
  }
  return issues;
}

function validateXsd(xml: string): { issues: EmissionValidationIssue[]; root: XmlNode | null } {
  const issues: EmissionValidationIssue[] = [];
  let root: XmlNode | null = null;
  try {
    root = parseXml(xml);
  } catch (error) {
    return { issues: [issue('XSD', 'CII', `Malformed CII XML: ${(error as Error).message}`)], root: null };
  }

  if (root.name !== 'rsm:CrossIndustryInvoice') {
    issues.push(issue('XSD', 'CII', 'Root element is not rsm:CrossIndustryInvoice'));
  }
  for (const [prefix, uri] of Object.entries(CII_NAMESPACES)) {
    if (root.attributes[`xmlns:${prefix}`] !== uri) {
      issues.push(issue('XSD', 'CII', `Missing CII namespace ${prefix}`));
    }
  }

  const names = root.children.map((node) => node.name);
  const expected = ['rsm:ExchangedDocumentContext', 'rsm:ExchangedDocument', 'rsm:SupplyChainTradeTransaction'];
  if (names.join(',') !== expected.join(',')) {
    issues.push(issue('XSD', 'CII', 'CII top-level elements are missing or out of order'));
  }

  const profile = value(root, 'rsm:ExchangedDocumentContext', 'ram:GuidelineSpecifiedDocumentContextParameter', 'ram:ID');
  if (profile !== FACTURX_EN16931_PROFILE_URI || (REJECTED_PROFILE_URIS as readonly string[]).includes(profile ?? '')) {
    issues.push(issue('XSD', 'BT-24', `Profile must be EN 16931 (${FACTURX_EN16931_PROFILE_URI})`));
  }

  const transaction = child(root, 'rsm:SupplyChainTradeTransaction');
  const requiredContainers = [
    'ram:ApplicableHeaderTradeAgreement',
    'ram:ApplicableHeaderTradeDelivery',
    'ram:ApplicableHeaderTradeSettlement',
  ];
  for (const name of requiredContainers) {
    if (!child(transaction, name)) issues.push(issue('XSD', 'CII', `Missing ${name}`));
  }
  if (children(transaction, 'ram:IncludedSupplyChainTradeLineItem').length === 0) {
    issues.push(issue('XSD', 'BT-151', 'No line item in the CII document'));
  }

  const issueDate = value(root, 'rsm:ExchangedDocument', 'ram:IssueDateTime', 'udt:DateTimeString');
  if (!DATE_102.test(issueDate ?? '')) issues.push(issue('XSD', 'BT-2', 'Issue date must use format 102'));
  const issueDateNode = path(root, 'rsm:ExchangedDocument', 'ram:IssueDateTime', 'udt:DateTimeString');
  if (issueDateNode?.attributes.format !== '102') issues.push(issue('XSD', 'BT-2', 'Issue date format attribute must be 102'));

  return { issues, root };
}

function expectText(
  issues: EmissionValidationIssue[],
  rule: string,
  actual: string | null,
  expected: string,
): void {
  if (actual !== expected) {
    issues.push(issue('SCHEMATRON', rule, `Expected ${expected}, got ${actual ?? 'missing'}`));
  }
}

function expectAmount(
  issues: EmissionValidationIssue[],
  rule: string,
  actual: string | null,
  expected: string,
): void {
  if (!agrees(actual, expected)) {
    issues.push(issue('SCHEMATRON', rule, `Expected ${expected}, got ${actual ?? 'missing'}`));
  }
}

/** The mandatory EN 16931 business terms, checked against the frozen snapshot. */
export function validateBusinessTerms(
  root: XmlNode,
  snapshot: InvoiceSnapshotData,
  issuer: { name: string; countryCode: string },
): EmissionValidationIssue[] {
  const issues: EmissionValidationIssue[] = [];
  const document = child(root, 'rsm:ExchangedDocument');
  const transaction = child(root, 'rsm:SupplyChainTradeTransaction');
  const agreement = child(transaction, 'ram:ApplicableHeaderTradeAgreement');
  const settlement = child(transaction, 'ram:ApplicableHeaderTradeSettlement');
  const totals = child(settlement, 'ram:SpecifiedTradeSettlementHeaderMonetarySummation');

  expectText(issues, 'BT-1', value(document, 'ram:ID'), snapshot.number);
  expectText(issues, 'BT-2', value(document, 'ram:IssueDateTime', 'udt:DateTimeString'), date102(snapshot.issueDate));
  expectText(issues, 'BT-3', value(document, 'ram:TypeCode'), INVOICE_TYPE_CODE);
  expectText(issues, 'BT-5', value(settlement, 'ram:InvoiceCurrencyCode'), CURRENCY_CODE);
  expectText(issues, 'BT-9', value(settlement, 'ram:SpecifiedTradePaymentTerms', 'ram:DueDateDateTime', 'udt:DateTimeString'), date102(snapshot.dueDate));
  expectText(issues, 'BT-24', value(root, 'rsm:ExchangedDocumentContext', 'ram:GuidelineSpecifiedDocumentContextParameter', 'ram:ID'), FACTURX_EN16931_PROFILE_URI);

  expectText(issues, 'BT-27', value(agreement, 'ram:SellerTradeParty', 'ram:Name'), issuer.name);
  expectText(issues, 'BT-40', value(agreement, 'ram:SellerTradeParty', 'ram:PostalTradeAddress', 'ram:CountryID'), issuer.countryCode);
  expectText(issues, 'BT-44', value(agreement, 'ram:BuyerTradeParty', 'ram:Name'), snapshot.customer ? partyName(snapshot.customer) : 'Client non renseigné');
  expectText(issues, 'BT-48', value(agreement, 'ram:BuyerTradeParty', 'ram:PostalTradeAddress', 'ram:CountryID'), countryCode(snapshot.customer?.country));

  const lines = children(transaction, 'ram:IncludedSupplyChainTradeLineItem');
  lines.forEach((line, index) => {
    const expected = snapshot.lines[index];
    expectText(issues, 'BT-151', value(line, 'ram:SpecifiedTradeProduct', 'ram:Name'), expected?.description ?? '');
    expectText(issues, 'BT-129', value(line, 'ram:SpecifiedLineTradeDelivery', 'ram:BilledQuantity'), expected?.quantity ?? '');
    expectAmount(issues, 'BT-146', value(line, 'ram:SpecifiedLineTradeAgreement', 'ram:NetPriceProductTradePrice', 'ram:ChargeAmount'), expected?.unitPrice ?? '0');
    expectAmount(issues, 'BT-131', value(line, 'ram:SpecifiedLineTradeSettlement', 'ram:SpecifiedTradeSettlementLineMonetarySummation', 'ram:LineTotalAmount'), expected?.total ?? '0');
    expectText(issues, 'BT-155', value(line, 'ram:SpecifiedLineTradeSettlement', 'ram:ApplicableTradeTax', 'ram:RateApplicablePercent'), expected?.taxRate ?? '0');
    expectText(issues, 'BT-151-0', value(line, 'ram:SpecifiedLineTradeSettlement', 'ram:ApplicableTradeTax', 'ram:TypeCode'), VAT_TYPE_CODE);
  });

  const taxes = children(settlement, 'ram:ApplicableTradeTax');
  snapshot.taxBreakdown.forEach((entry, index) => {
    expectAmount(issues, 'BT-116', value(taxes[index], 'ram:BasisAmount'), entry.taxableAmount);
    expectAmount(issues, 'BT-117', value(taxes[index], 'ram:CalculatedAmount'), entry.taxAmount);
    expectText(issues, 'BT-155', value(taxes[index], 'ram:RateApplicablePercent'), entry.taxRate);
  });

  expectAmount(issues, 'BT-106', value(totals, 'ram:LineTotalAmount'), snapshot.subtotal);
  expectAmount(issues, 'BT-109', value(totals, 'ram:TaxTotalAmount'), snapshot.taxAmount);
  expectAmount(issues, 'BT-112', value(totals, 'ram:GrandTotalAmount'), snapshot.total);
  expectAmount(issues, 'BT-113', value(totals, 'ram:DuePayableAmount'), snapshot.total);
  return issues;
}

/** Validates the XML against the CII structure and the EN 16931 terms. */
export function validateFacturXDocument(
  xml: string,
  snapshot: InvoiceSnapshotData,
  issuer: { name: string; countryCode: string },
): EmissionValidationReport {
  const { issues: structureIssues, root } = validateXsd(xml);
  const snapshotIssues = validateSnapshot(snapshot);
  const contractIssues = [
    ...structureIssues,
    ...(root ? validateBusinessTerms(root, snapshot, issuer) : []),
  ];
  return {
    valid: false,
    conformanceClaimed: false,
    issues: [...snapshotIssues, ...contractIssues],
    dimensions: [
      { name: 'snapshot', status: 'validated', valid: snapshotIssues.length === 0, issues: snapshotIssues },
      { name: 'xmlContract', status: 'validated', valid: contractIssues.length === 0, issues: contractIssues },
      {
        name: 'xsd', status: 'unvalidated', valid: false, issues: [], blocker: VALIDATION_BLOCKERS.xsd,
      },
      {
        name: 'schematron', status: 'unvalidated', valid: false, issues: [], blocker: VALIDATION_BLOCKERS.schematron,
      },
    ],
    checked: {
      profileUri: FACTURX_EN16931_PROFILE_URI,
      formatVersion: FACTURX_FORMAT_VERSION,
      businessTerms: true,
      pdfaStructure: false,
    },
  };
}
