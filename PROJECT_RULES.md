# Project Rules

Coding standards, workflow, and definition of done for the Executive Sales Dashboard. This expands [ARCHITECTURE.md §8](ARCHITECTURE.md#8-coding-standards) into enforceable rules. When this doc and ARCHITECTURE.md disagree, this doc wins for day-to-day decisions; ARCHITECTURE.md wins for structural/shape decisions.

## 1. TypeScript

- `strict: true` in `tsconfig.json`, no exceptions.
- No `any`. If truly unavoidable (e.g. typing a third-party payload before validation), use `unknown` + a Zod parse, or an inline `// eslint-disable-next-line @typescript-eslint/no-explicit-any` with a one-line reason.
- Domain types are derived from `types/database.ts` (generated via `supabase gen types typescript`), never hand-duplicated. Feature types `extend`/`Pick`/`Omit` from the generated types.
- No `// @ts-ignore`. Use `// @ts-expect-error` with a reason if a suppression is truly needed, so it fails loudly when no longer needed.

## 2. Components

- Function components only.
- One component per file; file name matches the exported component name (`KpiCard.tsx` exports `KpiCard`).
- Props typed via a named `interface Props` (or `KpiCardProps` when exported for reuse), not inline object types, for anything used in more than one place.
- `components/ui` and `components/charts` never import from `features/` or call Supabase directly — see [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) for the full tier rules.
- No default exports for components — named exports only, for consistent refactors and cleaner auto-imports.

## 3. Data fetching

- All server reads/writes go through TanStack Query hooks in `features/*/hooks.ts`. No `supabase.from(...)` calls inside `pages/` or `components/`.
- Query keys follow `[domain, resource, filters]`, e.g. `['sales', 'monthly-revenue', { region, dateRange }]`.
- Mutations invalidate the narrowest matching query key, not a blanket refetch-everything.

## 4. Styling

- Tailwind utility classes in JSX. Shared variants go through `class-variance-authority` (cva), not repeated class strings or `@apply` chains.
- No inline `style={{}}` except for values computed at runtime (e.g. a chart series color pulled from data).
- Design tokens only — no hardcoded hex colors or magic pixel values outside `UI_DESIGN_SYSTEM.md`'s token set.

## 5. Testing

- New feature logic (hooks, utils, validation schemas) ships with unit tests.
- Each page gets at least one integration test covering its happy path.
- Critical flows — login, CSV/Excel import, dashboard load — are covered by Playwright e2e tests; these must pass before a release.
- No PR merges with failing lint, typecheck, or test steps (CI-enforced).

## 6. Git workflow

- **Branch naming:** `feat/<short-desc>`, `fix/<short-desc>`, `chore/<short-desc>`, `docs/<short-desc>`.
- **Commits:** Conventional Commits — `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`. Body explains *why* when the diff alone doesn't make it obvious.
- **PRs:** one logical change per PR. Description states what changed and why, links the roadmap phase/item from [ROADMAP.md](ROADMAP.md) it belongs to, and calls out any schema migration included.
- **Migrations:** additive/forward-only once merged to a shared branch. A destructive schema change (drop column, rename, etc.) requires a documented rollback plan in the PR description — see [DATABASE_SCHEMA.md §Migration policy](DATABASE_SCHEMA.md).
- Squash-merge to `main` to keep history readable; the PR title becomes the commit message.

## 7. Definition of done (per feature/PR)

A change is done when:
1. It matches its roadmap item's scope — no unrelated refactors bundled in.
2. TypeScript strict mode passes, ESLint passes, Prettier formatting applied.
3. Unit/integration tests exist for new logic and pass.
4. If it touches a table: RLS policy exists and is covered by at least one test proving unauthorized access is denied (see [SECURITY.md](SECURITY.md)).
5. If it touches UI: loading, empty, and error states are handled (no bare spinners-forever or blank screens on error).
6. If it touches data import: a malformed-row case is tested, not just the happy path.
7. Docs updated if behavior described in README/ARCHITECTURE/DATABASE_SCHEMA/IMPORT_PROCESS changed.
8. `CHANGELOG.md` updated under `[Unreleased]`.

## 8. Code review expectations

- At least one approval required before merge.
- Reviewer checks: does this match the architecture in [ARCHITECTURE.md](ARCHITECTURE.md), is RLS correct for any new table/policy, are loading/error states handled, is the diff scoped to the stated purpose.
- Author responds to every comment (fix, or explain why not) — no silent force-pushes over unresolved review threads.

## 9. Dependencies

- New dependencies require a one-line justification in the PR description (what it replaces or enables).
- Prefer a well-maintained small library over hand-rolling, and hand-rolling over a heavy framework, in that order — but don't add a dependency for something 10 lines of code would do.
- `pnpm audit` runs in CI; high/critical vulnerabilities block merge unless explicitly waived with a reason in the PR.

## 10. Performance baseline

- Dashboard pages read from materialized views (see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)), not live aggregation queries, to keep load times consistent as data grows.
- Large lists (import history, transaction tables) are paginated server-side, never fetched in full and paginated client-side.
- Images/icons use standard web formats (SVG for icons); no unoptimized large assets committed.
