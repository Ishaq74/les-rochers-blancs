/**
 * Optional third-party validation of an emitted invoice.
 *
 * The deterministic checks in `validate.ts` always run. This module adds REAL
 * validation when the official artifacts are present locally: CII XSD and
 * EN 16931 Schematron through `xmllint`, PDF/A through VeraPDF. The XSD and
 * Schematron are now vendored; VeraPDF is not. A tool that fails internally is
 * a blocker, never a defect of the invoice. A dimension is marked `validated`
 * only when a tool actually ran; otherwise its blocker is reported and the
 * dimension stays `valid: false`. No conformance is claimed by this pipeline.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import {
  VALIDATION_BLOCKERS,
  type EmissionValidationDimension,
  type EmissionValidationIssue,
} from './contract';

export type OfficialResources = {
  xsd?: string;
  schematrons: string[];
  verapdf?: string;
};

export function schemasDirectory(): string {
  return resolve(process.env.INVOICE_SCHEMAS_DIR ?? 'src/modules/invoicing/emission/schemas');
}

/** Discover locally available official artifacts. Never downloads anything. */
export function findOfficialResources(root: string = schemasDirectory()): OfficialResources {
  const resources: OfficialResources = { schematrons: [] };
  let files: string[] = [];
  try {
    files = readdirSync(root).map((name) => join(root, name));
  } catch {
    return resources;
  }
  // The EN 16931 main schema is the one this pipeline emits. Companion
  // schemas are imported by it and must stay beside it; picking the first
  // XSD alphabetically would select MINIMUM instead.
  const xsds = files.filter((file) => file.endsWith('.xsd')).sort();
  resources.xsd = xsds.find((file) => {
    const name = basename(file);
    return /en16931/i.test(name) && !/urn_/i.test(name);
  }) ?? xsds[0];
  resources.schematrons = files.filter((file) => file.endsWith('.sch')).sort();
  const configured = process.env.VERAPDF_PATH;
  if (configured) resources.verapdf = resolve(configured);
  return resources;
}

function xmllint(): string | undefined {
  const probe = spawnSync('xmllint', ['--version'], { encoding: 'utf8' });
  return probe.status === 0 ? 'xmllint' : undefined;
}

function runXmllint(
  tool: string,
  mode: '--schema' | '--schematron',
  schema: string,
  xml: string,
): EmissionValidationIssue[] {
  const dir = mkdtempSync(join(tmpdir(), 'facturx-validation-'));
  const file = join(dir, 'invoice.xml');
  try {
    writeFileSync(file, xml, 'utf8');
    const result = spawnSync(tool, ['--noout', mode, schema, file], { encoding: 'utf8' });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
    if (result.status === 0) return [];
    const message = output || `xmllint exited with status ${result.status}`;
    return [{
      layer: mode === '--schema' ? 'XSD' : 'SCHEMATRON',
      rule: mode === '--schema' ? 'official-xsd' : 'official-schematron',
      message,
    }];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runVeraPdf(binary: string, pdf: Uint8Array): EmissionValidationIssue[] {
  const dir = mkdtempSync(join(tmpdir(), 'facturx-pdfa-'));
  const file = join(dir, 'invoice.pdf');
  try {
    writeFileSync(file, pdf);
    // Windows exposes the CLI as a .bat wrapper, which Node can only spawn
    // through the shell. Linux/macOS use the executable directly.
    const result = spawnSync(binary, ['--format', 'xml', file], {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
      shell: process.platform === 'win32',
    });
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    if (result.status !== 0) {
      return [{ layer: 'PDFA', rule: 'official-pdfa', message: output.trim() || `VeraPDF exited with status ${result.status}` }];
    }
    if (/<validationReport[^>]*\b(?:valid|isCompliant)\s*=\s*['"]false['"]/.test(output)) {
      return [{ layer: 'PDFA', rule: 'official-pdfa', message: 'VeraPDF reported a non-conforming PDF/A document' }];
    }
    return [];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A runner error says nothing about the invoice; keep the dimension unvalidated. */
function toolFailed(issues: EmissionValidationIssue[]): boolean {
  return issues.some((item) => /internal error|failed to compile stylesheet|xslt/i.test(item.message));
}

function dimension(
  name: EmissionValidationDimension['name'],
  issues: EmissionValidationIssue[],
  blocker?: string,
): EmissionValidationDimension {
  return blocker
    ? { name, status: 'unvalidated', valid: false, issues: [], blocker }
    : { name, status: 'validated', valid: issues.length === 0, issues };
}

/**
 * Run every available official validator. Dimensions for absent tools keep
 * their blocker and remain unvalidated; present tools are authoritative.
 */
export function validateWithOfficialTools(
  xml: string,
  pdf: Uint8Array,
  resources: OfficialResources = findOfficialResources(),
): EmissionValidationDimension[] {
  const tool = xmllint();
  const dimensions: EmissionValidationDimension[] = [];

  dimensions.push(
    dimension(
      'xsd',
      tool && resources.xsd ? runXmllint(tool, '--schema', resources.xsd, xml) : [],
      tool && resources.xsd ? undefined : VALIDATION_BLOCKERS.xsd,
    ),
  );

  if (resources.schematrons.length === 0) {
    dimensions.push(dimension('schematron', [], VALIDATION_BLOCKERS.schematron));
  } else {
    for (const schematron of resources.schematrons) {
      const found = tool ? runXmllint(tool, '--schematron', schematron, xml) : [];
      dimensions.push(
        toolFailed(found)
          ? dimension('schematron', [], VALIDATION_BLOCKERS.schematron)
          : dimension('schematron', found, tool ? undefined : VALIDATION_BLOCKERS.schematron),
      );
    }
  }

  dimensions.push(
    dimension(
      'pdfaStructure',
      resources.verapdf ? runVeraPdf(resources.verapdf, pdf) : [],
      resources.verapdf ? undefined : VALIDATION_BLOCKERS.pdfaStructure,
    ),
  );

  return dimensions;
}

/** Merge official dimensions into a deterministic report without losing it. */
export function withOfficialValidation(
  report: import('./contract').EmissionValidationReport,
  official: EmissionValidationDimension[],
): import('./contract').EmissionValidationReport {
  const names = new Set(official.map((item) => item.name));
  const dimensions = [
    ...report.dimensions.filter((item) => !names.has(item.name)),
    ...official,
  ];
  const issues = dimensions.flatMap((item) => item.issues);
  const allValidated = dimensions.every((item) => item.status === 'validated' && item.valid);
  return {
    ...report,
    valid: allValidated,
    issues,
    dimensions,
    checked: {
      ...report.checked,
      pdfaStructure: official.some((item) => item.name === 'pdfaStructure' && item.status === 'validated'),
    },
  };
}
