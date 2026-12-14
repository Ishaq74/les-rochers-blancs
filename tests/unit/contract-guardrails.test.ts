import { describe, expect, it } from 'vitest';

import { findMissingKeys } from '@/core/catalogue';
import {
  findMissingActionRegistrations,
  findNonRouteTypeScriptFiles,
  findStaleCapabilityFlags,
  findUnrenderedPresentations,
  findUntestedModules,
  type PresentationGrammar,
} from '@/core/contract-guardrails';

const emptyGrammar = (): PresentationGrammar => ({ card: [], list: [], single: [], ui: [] });

describe('contract guardrails', () => {
  it('fails when a module action is declared but never registered on the server', () => {
    const monolith = `export const actions = {\n  issueInvoice: defineAction({}),\n};`;

    expect(findMissingActionRegistrations(monolith, [
      {
        path: 'src/modules/invoicing/actions/index.ts',
        source: `  issueInvoice: defineAction({}),\n  issueCreditNote: defineAction({}),`,
      },
    ])).toEqual(['server is missing module action issueCreditNote']);

    expect(findMissingActionRegistrations(monolith, [
      { path: 'src/modules/invoicing/actions/index.ts', source: `  issueInvoice: defineAction({}),` },
    ])).toEqual([]);
  });

  it('fails when a capability flag contradicts its declared provider', () => {
    const expected = (capability: string): boolean | undefined =>
      ({ moderation: true, search: false } as Record<string, boolean | undefined>)[capability];

    const errors = findStaleCapabilityFlags(
      'src/modules/demo/capabilities.ts',
      `  moderation: false,\n  search: true,`,
      ['moderation', 'search'],
      expected,
    );

    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('moderation');
    expect(errors[1]).toContain('search');
    expect(findStaleCapabilityFlags(
      'src/modules/demo/capabilities.ts',
      `  moderation: true,\n  search: false,`,
      ['moderation', 'search'],
      expected,
    )).toEqual([]);
  });

  it('fails when a module has no test of its public seam', () => {
    expect(findUntestedModules(['blog', 'invoicing'], ['blog-module.test.ts'])).toEqual([
      "src/modules/invoicing n'a aucun test",
    ]);
    expect(findUntestedModules(['blog'], ['blog-module.test.ts'])).toEqual([]);
  });

  it('fails when a TypeScript file under pages is not a route handler', () => {
    expect(findNonRouteTypeScriptFiles([
      { path: 'src/pages/api/invoices.ts', source: 'export const GET = () => new Response();' },
      { path: 'src/pages/helpers/total.ts', source: 'export const total = (a: number) => a;' },
    ])).toEqual([
      'src/pages/helpers/total.ts is not a route handler; move shared contracts and helpers to src/core/ or the owning module',
    ]);
    expect(findNonRouteTypeScriptFiles([
      { path: 'src/pages/api/invoices.ts', source: 'export async function POST() {}' },
    ])).toEqual([]);
  });

  it('fails on a declared variant, a declared kind and an undeclared renderer alike', () => {
    const audit = {
      module: 'demo',
      declared: { ...emptyGrammar(), card: ['compact'] },
      renderers: new Set<string>(),
      renderedVariants: new Set<string>(),
      sharedRenderers: new Set<string>(),
      isDocumented: () => false,
      documentedKinds: [] as string[],
    };

    expect(findUnrenderedPresentations(audit)).toEqual([
      'src/modules/demo déclare des variantes de présentation sans composant de rendu',
      'src/modules/demo : la variante "compact" déclarée n\'a aucun rendu',
      'src/modules/demo : la présentation "card" est déclarée sans composant de rendu',
    ]);

    const rendered = findUnrenderedPresentations({
      ...audit,
      renderers: new Set(['DemoCard']),
      renderedVariants: new Set(['compact']),
    });
    expect(rendered).toEqual([]);

    expect(findUnrenderedPresentations({
      ...audit,
      declared: emptyGrammar(),
      renderers: new Set(['DemoCard']),
      renderedVariants: new Set(['retired']),
    })).toEqual([
      'src/modules/demo : la variante "retired" n\'est ni déclarée ni documentée comme retirée',
    ]);
  });

  it('fails when a key is absent from one of the four locale catalogues', () => {
    const reference = { invoices: { title: 'Factures', journal: { title: 'Journal' } } };
    const withoutKey = { invoices: { title: 'Invoices' } };

    expect(findMissingKeys({
      fr: reference,
      en: withoutKey,
      ar: reference,
      zh: reference,
    })).toEqual([{ locale: 'en', key: 'invoices.journal.title' }]);

    expect(findMissingKeys({ fr: reference, en: reference, ar: reference, zh: reference })).toEqual([]);
  });
});
