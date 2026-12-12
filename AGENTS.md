## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`Ishaq74/les-rochers-blancs`) using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles map to GitHub labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Architecture

Before writing any action, page, or component under `src/actions`, `src/pages`, or `src/components`, read `docs/research/reference-repos-astro.md` §1. Domain code lives in `src/modules/<domain>/` (`module.ts`, `actions`, `loaders`, `schema`, `validation`, `admin`, `components/{cards,lists,single,ui}`, `i18n`); shared contracts live in `src/core/`. Done when every new domain file sits under its module, pages call module loaders and render module components (admin pages included), and `pnpm check:module-contracts` passes. See `CODING_STANDARDS.md`.

When writing or reviewing a public page, read `docs/research/reference-repos-astro.md` §6–7 and the reference's `BlogListingPage`, `BlogPostPage`, `ServicesListingPage` and `ServiceDetail` before composing the layout. When a card or section needs a visual, read `src/lib/default-media.ts` and `public/images/fallback/` first.
