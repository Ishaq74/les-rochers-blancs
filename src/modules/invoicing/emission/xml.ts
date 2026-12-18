import {
  CII_NAMESPACES,
  CURRENCY_CODE,
  FACTURX_EN16931_PROFILE_URI,
  INVOICE_TYPE_CODE,
  VAT_TYPE_CODE,
  type EmissionIssuer,
} from './contract';
import { money, type CustomerIdentity, type InvoiceSnapshotData } from '../domain';

/** Escapes the five XML markup characters; everything else is kept as-is. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** UN/CEFACT format 102: YYYYMMDD. */
export function date102(date: string): string {
  return String(date).slice(0, 10).replace(/-/g, '');
}

const COUNTRY_CODES: Record<string, string> = {
  france: 'FR',
  belgique: 'BE', belgium: 'BE',
  suisse: 'CH', switzerland: 'CH',
  allemagne: 'DE', germany: 'DE',
  espagne: 'ES', spain: 'ES',
  italie: 'IT', italy: 'IT',
  'royaume-uni': 'GB', uk: 'GB',
};

export function countryCode(country: string | null | undefined): string {
  const value = String(country ?? '').trim();
  if (/^[A-Za-z]{2}$/.test(value)) return value.toUpperCase();
  return COUNTRY_CODES[value.toLowerCase()] ?? 'FR';
}

/** A company is identified by its legal name; an individual by their full name. */
export function partyName(customer: CustomerIdentity): string {
  return (customer.company?.trim() || `${customer.firstName} ${customer.lastName}`.trim()).trim();
}

/** Leaf element: the value is text and must be escaped. */
function leaf(name: string, value: string | number, attributes = ''): string {
  const text = String(value);
  // Schematron rejects empty elements; optional data absent from a snapshot
  // is omitted instead of emitted as an empty tag.
  if (text.trim() === '') return '';
  return `<ram:${name}${attributes}>${escapeXml(text)}</ram:${name}>`;
}

/** Container element: the children are already-built XML and must not be escaped. */
function node(name: string, children: string, attributes = ''): string {
  if (!children) return '';
  return `<ram:${name}${attributes}>${children}</ram:${name}>`;
}

/** The three top-level CII elements belong to the `rsm` namespace. */
function documentNode(name: string, children: string): string {
  return `<rsm:${name}>${children}</rsm:${name}>`;
}

function dateTime(name: string, date: string): string {
  return node(name, `<udt:DateTimeString format="102">${date102(date)}</udt:DateTimeString>`);
}

/** CII D25A-1 requires a VAT category code before the rate in each tax node. */
function vatCategoryCode(taxRate: string): string {
  return Number(taxRate) === 0 ? 'Z' : 'S';
}

function linesXml(snapshot: InvoiceSnapshotData): string {
  return [...snapshot.lines]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((line, index) => node('IncludedSupplyChainTradeLineItem', [
      node('AssociatedDocumentLineDocument', leaf('LineID', index + 1)),
      node('SpecifiedTradeProduct', leaf('Name', line.description)),
      node('SpecifiedLineTradeAgreement',
        node('NetPriceProductTradePrice', leaf('ChargeAmount', money(line.unitPrice)))),
      `<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">${escapeXml(line.quantity)}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>`,
      node('SpecifiedLineTradeSettlement',
        node('ApplicableTradeTax', leaf('TypeCode', VAT_TYPE_CODE)
          + leaf('CategoryCode', vatCategoryCode(line.taxRate))
          + leaf('RateApplicablePercent', line.taxRate))
        + node('SpecifiedTradeSettlementLineMonetarySummation', leaf('LineTotalAmount', money(line.total)))),
    ].join('')))
    .join('');
}

function partyXml(customer: CustomerIdentity | null, issuer: EmissionIssuer, seller: boolean): string {
  if (seller) {
    const taxRegistration = issuer.vatId
      ? node('SpecifiedTaxRegistration', leaf('ID', issuer.vatId, ' schemeID="VA"'))
      : '';
    const registration = issuer.registrationId
      ? node('SpecifiedLegalOrganization', leaf('ID', issuer.registrationId, ' schemeID="0002"'))
      : '';
    return node('SellerTradeParty', [
      leaf('Name', issuer.name),
      registration,
      node('PostalTradeAddress',
        leaf('PostcodeCode', issuer.postalCode)
        + leaf('LineOne', issuer.addressLine)
        + leaf('CityName', issuer.city)
        + leaf('CountryID', issuer.countryCode)),
      taxRegistration,
    ].join(''));
  }

  if (!customer) return node('BuyerTradeParty', leaf('Name', 'Client non renseigné'));
  return node('BuyerTradeParty',
    leaf('Name', partyName(customer))
    + node('PostalTradeAddress',
      leaf('PostcodeCode', customer.postalCode ?? '')
      + leaf('LineOne', customer.address ?? '')
      + leaf('CityName', customer.city ?? '')
      + leaf('CountryID', countryCode(customer.country))));
}

function taxesXml(snapshot: InvoiceSnapshotData): string {
  return snapshot.taxBreakdown.map((entry) => node('ApplicableTradeTax', [
    leaf('CalculatedAmount', entry.taxAmount),
    leaf('TypeCode', VAT_TYPE_CODE),
    leaf('BasisAmount', entry.taxableAmount),
    leaf('CategoryCode', vatCategoryCode(entry.taxRate)),
    leaf('RateApplicablePercent', entry.taxRate),
  ].join(''))).join('');
}

function totalsXml(snapshot: InvoiceSnapshotData): string {
  return node('SpecifiedTradeSettlementHeaderMonetarySummation', [
    leaf('LineTotalAmount', snapshot.subtotal),
    leaf('ChargeTotalAmount', '0.00'),
    leaf('AllowanceTotalAmount', '0.00'),
    leaf('TaxBasisTotalAmount', snapshot.subtotal),
    `<ram:TaxTotalAmount currencyID="${CURRENCY_CODE}">${escapeXml(snapshot.taxAmount)}</ram:TaxTotalAmount>`,
    leaf('GrandTotalAmount', snapshot.total),
    leaf('DuePayableAmount', snapshot.total),
  ].join(''));
}

/** BT-9: the due date is carried by SpecifiedTradePaymentTerms. */
function paymentTermsXml(snapshot: InvoiceSnapshotData): string {
  return node('SpecifiedTradePaymentTerms', dateTime('DueDateDateTime', snapshot.dueDate));
}

/**
 * Builds the single CII document used as the machine-readable representation.
 * Every value comes from the frozen snapshot (or the frozen issuer identity).
 */
export function buildFacturXXml(snapshot: InvoiceSnapshotData, issuer: EmissionIssuer): string {
  const context = documentNode('ExchangedDocumentContext',
    node('GuidelineSpecifiedDocumentContextParameter', leaf('ID', FACTURX_EN16931_PROFILE_URI)));

  const document = documentNode('ExchangedDocument', [
    leaf('ID', snapshot.number),
    leaf('TypeCode', INVOICE_TYPE_CODE),
    dateTime('IssueDateTime', snapshot.issueDate),
    snapshot.notes ? node('IncludedNote', leaf('Content', snapshot.notes)) : '',
  ].join(''));

  const agreement = node('ApplicableHeaderTradeAgreement',
    partyXml(snapshot.customer, issuer, true)
    + partyXml(snapshot.customer, issuer, false));

  const delivery = node('ApplicableHeaderTradeDelivery',
    node('ActualDeliverySupplyChainEvent', dateTime('OccurrenceDateTime', snapshot.issueDate)));

  const settlement = node('ApplicableHeaderTradeSettlement', [
    leaf('InvoiceCurrencyCode', CURRENCY_CODE),
    taxesXml(snapshot),
    paymentTermsXml(snapshot),
    totalsXml(snapshot),
  ].join(''));

  const transaction = documentNode('SupplyChainTradeTransaction',
    linesXml(snapshot) + agreement + delivery + settlement);

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<rsm:CrossIndustryInvoice xmlns:rsm="${CII_NAMESPACES.rsm}" xmlns:ram="${CII_NAMESPACES.ram}" `
    + `xmlns:udt="${CII_NAMESPACES.udt}" xmlns:qdt="${CII_NAMESPACES.qdt}">`
    + context + document + transaction
    + '</rsm:CrossIndustryInvoice>\n';
}
