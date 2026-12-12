# Coding standards

Judgement rules for the reviewer. Mechanical violations belong in `pnpm check:module-contracts`, not here.

## Modules own domains

A domain feature is a module under `src/modules/<domain>/`, not a new block in `src/actions/index.ts` or a helper in `src/lib/`. The module declares its identity, enabled capabilities and concrete providers in `module.ts` and asserts them at load time. Shared contracts and generic primitives live in `src/core/`.

## Pages are adapters

A page calls a module loader and renders a module component. It does not build domain markup, does not query domain tables, and does not re-map translations. This applies to admin pages as well as public pages. Domain components live under `src/modules/<domain>/components/{cards,lists,single,ui}/`; admin-only panels live under `components/admin/`. They use the shared Starwind design-system primitives, which stay domain-neutral.

## Public and admin loaders are separate

A public loader is narrower than an admin loader. It never becomes an admin loader by accepting a status parameter. A public read returns only publicly visible records.

## Capabilities are opt-in

A module enables only the capabilities it actually implements. Revisions, locks, moderation, notifications and audit are not enabled by default. An enabled capability must have a concrete provider; an absent provider is an error, not a fallback.

## Contract tests guard boundaries

Each module has a boundaries test asserting capabilities, providers, presentations and admin resource shape. A change to the shape of a module requires a change to its contract test first.
