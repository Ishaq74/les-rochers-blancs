## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`Ishaq74/les-rochers-blancs`) using the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles map to GitHub labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Architecture

Domain code lives in `src/modules/<domain>/` (`module.ts`, `actions`, `loaders`, `schema`, `validation`, `admin`, `components/{cards,lists,single,ui}`, `i18n`); shared contracts live in `src/core/`. Before adding a domain feature, read `docs/research/reference-repos-astro.md` §1. Done when every new domain file sits under its module, pages call module loaders and render module components, and `pnpm check:module-contracts` passes. See `CODING_STANDARDS.md`.
