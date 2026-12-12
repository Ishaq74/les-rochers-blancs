# Coding standards

Judgement rules for the reviewer. Mechanical violations belong in `pnpm check:module-contracts`, not here.

## Modules own domains

A domain feature is a module under `src/modules/<domain>/`, not a new block in `src/actions/index.ts` or a helper in `src/lib/`. The module declares its identity, enabled capabilities and concrete providers in `module.ts` and asserts them at load time. Shared contracts and generic primitives live in `src/core/`.

## Pages are adapters

A page calls a module loader and renders a module component. It does not build domain markup, does not query domain tables, and does not re-map translations. This applies to admin pages as well as public pages. Domain components live under `src/modules/<domain>/components/{cards,lists,single,ui}/`; admin-only panels live under `components/admin/`. They use the shared Starwind design-system primitives, which stay domain-neutral.

## Public and admin loaders are separate

A public loader is narrower than an admin loader. It never becomes an admin loader by accepting a status parameter. A public read returns only publicly visible records.

## SEO metadata belongs to the module

A page imports a JSON-LD builder from `src/modules/<domain>/seo/` and passes it to the layout. It never builds a `jsonLd` object or writes a schema.org `@context` itself. The builder owns the shape; the page owns only the localized values it already loads. `check:module-contracts` rejects inline JSON-LD in `src/pages/` mechanically. Local model: `src/modules/blog/seo/index.ts`. Upstream pattern: `Ishaq74/atlaselle:src/modules/blog/seo/index.ts`.

## Neutral engagement UI is shared

Share bars, reaction buttons and similar domain-neutral controls live in `src/components/engagement/`, with their reusable client binding under `src/core/engagement/`. A module provides a thin wrapper that supplies its labels, target id and action name, then renders the shared component from its own `components/` barrel. The wrapper owns the domain vocabulary; the shared component owns the markup and interaction. Local model: `src/components/engagement/` and `src/core/engagement/`. Upstream pattern: `Ishaq74/atlaselle:src/components/molecules/Engagement/`.

## Capabilities are opt-in

A module enables only the capabilities it actually implements. Revisions, locks, moderation, notifications and audit are not enabled by default. An enabled capability must have a concrete provider; an absent provider is an error, not a fallback.

## Contract tests guard boundaries

Each module has a boundaries test asserting capabilities, providers, presentations and admin resource shape. A change to the shape of a module requires a change to its contract test first.

## ADR accountability

A change that makes a recorded decision stale updates its ADR in the same change. Reviewers flag the mismatch; the implementer closes it before merge.

## Reference fidelity

When a reference project is named for presentation, read its index, category and detail pages before composing the local layout. The structure transfers; domain behaviour stays in the local modules.
