import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildFacturXXml, CII_NAMESPACES, generateInvoiceDocument, VALIDATION_BLOCKERS } from '@/modules/invoicing/emission';
import { snapshot } from './invoicing-facturx-generation.test';
import {
  findOfficialResources,
  validateWithOfficialTools,
  withOfficialValidation,
} from '@/modules/invoicing/emission/official-validation';
import type { EmissionValidationReport } from '@/modules/invoicing/emission';

const hasXmllint = spawnSync('xmllint', ['--version']).status === 0;
const configuredVeraPdf = process.env.VERAPDF_PATH;
const hasVeraPdf = Boolean(configuredVeraPdf && existsSync(configuredVeraPdf));
const configuredSaxon = process.env.SAXON_CP;
const saxonFirstJar = configuredSaxon?.split(process.platform === 'win32' ? ';' : ':')[0];
const hasSaxon = Boolean(saxonFirstJar && existsSync(resolve(saxonFirstJar)));

const issuer = {
  name: 'Les Rochers Blancs', addressLine: 'Semnoz', city: 'Annecy', postalCode: '74000',
  countryCode: 'FR', vatId: 'FR40303265045', registrationId: '303265045', email: 'contact@exemple.test',
};

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="${CII_NAMESPACES.rsm}">
  <rsm:ExchangedDocument><ram:ID xmlns:ram="${CII_NAMESPACES.ram}">F-2026-001</ram:ID></rsm:ExchangedDocument>
</rsm:CrossIndustryInvoice>`;

function xsd(element: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'facturx-xsd-'));
  const file = join(dir, 'cii.xsd');
  writeFileSync(
    file,
    `<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:rsm="${CII_NAMESPACES.rsm}" targetNamespace="${CII_NAMESPACES.rsm}" elementFormDefault="qualified">
      <xs:element name="${element}" type="xs:anyType"/>
    </xs:schema>`,
    'utf8',
  );
  return file;
}

describe('official Factur-X validation', () => {
  it('reports blockers and unvalidated dimensions when no artifact is present', () => {
    const dimensions = validateWithOfficialTools(xml, new Uint8Array(), {
      schematrons: [],
    });
    const xsdDimension = dimensions.find((d) => d.name === 'xsd')!;
    const pdfDimension = dimensions.find((d) => d.name === 'pdfaStructure')!;
    expect(xsdDimension.status).toBe('unvalidated');
    expect(xsdDimension.valid).toBe(false);
    expect(xsdDimension.blocker).toBe(VALIDATION_BLOCKERS.xsd);
    expect(pdfDimension.blocker).toBe(VALIDATION_BLOCKERS.pdfaStructure);
  });

  it('discovers XSD, Schematron and VeraPDF from a directory and env', () => {
    const dir = mkdtempSync(join(tmpdir(), 'facturx-resources-'));
    const schema = join(dir, 'cii.xsd');
    const schematron = join(dir, 'en16931.sch');
    writeFileSync(schema, '<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"/>', 'utf8');
    writeFileSync(schematron, '<schema/>', 'utf8');
    const found = findOfficialResources(dir);
    expect(found.xsd).toBe(schema);
    expect(found.schematrons).toEqual([schematron]);
  });

  it('prefers the EN 16931 main schema over companion and other profiles', () => {
    const resources = findOfficialResources();
    expect(resources.xsd).toMatch(/Factur-X_1\.10\.0_EN16931\.xsd$/);
    expect(resources.schematrons.some((file) => /FACTUR-X_EN16931\.sch$/.test(file))).toBe(true);
  });

  describe.runIf(hasXmllint)('with xmllint available', () => {
    it('runs a real XSD check and accepts a conforming document', () => {
      const dimensions = validateWithOfficialTools(xml, new Uint8Array(), {
        xsd: xsd('CrossIndustryInvoice'),
        schematrons: [],
      });
      const dimension = dimensions.find((d) => d.name === 'xsd')!;
      expect(dimension.status).toBe('validated');
      expect(dimension.valid).toBe(true);
      expect(dimension.blocker).toBeUndefined();
    });

    it('withholds a document rejected by the real XSD', () => {
      const dimensions = validateWithOfficialTools(xml, new Uint8Array(), {
        xsd: xsd('NotTheRoot'),
        schematrons: [],
      });
      const dimension = dimensions.find((d) => d.name === 'xsd')!;
      expect(dimension.status).toBe('validated');
      expect(dimension.valid).toBe(false);
      expect(dimension.issues.length).toBeGreaterThan(0);
    });

    it('accepts a generated Factur-X 1.10 EN 16931 invoice against the official CII schema', () => {
      const dimensions = validateWithOfficialTools(buildFacturXXml(snapshot, issuer), new Uint8Array(), findOfficialResources());
      const dimension = dimensions.find((d) => d.name === 'xsd')!;
      expect(dimension.status).toBe('validated');
      expect(dimension.valid).toBe(true);
      expect(dimension.issues).toEqual([]);
    }, 30000);
  });

  describe.runIf(hasSaxon)('with Saxon available', () => {
    it('validates the generated XML against the official EN 16931 Schematron', () => {
      const resources = findOfficialResources();
      expect(resources.schematronXslt).toBeDefined();
      const dimensions = validateWithOfficialTools(buildFacturXXml(snapshot, issuer), new Uint8Array(), resources);
      const schematrons = dimensions.filter((d) => d.name === 'schematron');
      expect(schematrons.length).toBe(1);
      expect(schematrons[0].status).toBe('validated');
      expect(schematrons[0].valid).toBe(true);
      expect(schematrons[0].issues).toEqual([]);
    }, 30000);

    it('rejects a standard-rated invoice without seller identifiers', () => {
      const dimensions = validateWithOfficialTools(
        buildFacturXXml(snapshot, { ...issuer, vatId: null, registrationId: null }),
        new Uint8Array(),
        findOfficialResources(),
      );
      const schematron = dimensions.find((d) => d.name === 'schematron')!;
      const messages = schematron.issues.map((item) => item.message).join('\n');
      expect(schematron.status).toBe('validated');
      expect(schematron.valid).toBe(false);
      expect(messages).toContain('BR-CO-26');
      expect(messages).toContain('BR-S-02');
    }, 30000);
  });

  describe.runIf(hasVeraPdf)('with VeraPDF available', () => {
    it('validates the generated PDF/A-3 document', () => {
      const document = generateInvoiceDocument(snapshot, issuer);
      const dimensions = validateWithOfficialTools(document.xml, document.pdf, findOfficialResources());
      const pdf = dimensions.find((d) => d.name === 'pdfaStructure')!;
      expect(pdf.status).toBe('validated');
      expect(pdf.valid).toBe(true);
      expect(pdf.issues).toEqual([]);
    }, 30000);
  });

  it('merges official dimensions and only claims valid when everything was validated', () => {
    const report = {
      valid: false,
      conformanceClaimed: false as const,
      issues: [],
      dimensions: [
        { name: 'xsd', status: 'unvalidated', valid: false, issues: [], blocker: 'before' },
        { name: 'snapshot', status: 'validated', valid: true, issues: [] },
      ],
      checked: { profileUri: 'p', formatVersion: '1', businessTerms: true, pdfaStructure: false },
    } as unknown as EmissionValidationReport;

    const merged = withOfficialValidation(report, [
      { name: 'xsd', status: 'validated', valid: true, issues: [] },
      { name: 'schematron', status: 'unvalidated', valid: false, issues: [], blocker: 'schematron' },
      { name: 'pdfaStructure', status: 'validated', valid: true, issues: [] },
    ]);

    expect(merged.dimensions.filter((d) => d.name === 'xsd')).toHaveLength(1);
    expect(merged.checked.pdfaStructure).toBe(true);
    expect(merged.valid).toBe(false);
    expect(merged.dimensions.find((d) => d.name === 'snapshot')!.valid).toBe(true);
  });
});
