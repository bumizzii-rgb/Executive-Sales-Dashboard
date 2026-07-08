# AI Development Rules

**These are the permanent, strict rules governing any AI-assisted development on this codebase** — Claude Code or any other AI agent working here reads this file before writing code. Rules here are non-negotiable defaults, not suggestions; deviating from one requires an explicit, stated reason in the PR, not a silent judgment call.

This file is the enforceable checklist. The reasoning and full detail behind each rule lives in [PROJECT_RULES.md](PROJECT_RULES.md), [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md), and [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md) — read those for the "why," this file for the "what, always."

---

## 1. Data

**Never hardcode data.** No sales figures, KPI values, product names, labels, or any business data written directly into components, mock data left in production code paths, or "temporary" hardcoded values that quietly become permanent.
- How to apply: all business data flows from Supabase queries through `features/*` hooks. A component that needs example data for a story/test uses an explicit fixture file in `test/`, never inline literals in the component itself. See [PROJECT_RULES.md §3](PROJECT_RULES.md#3-data-fetching).

**Dashboard must support future years / every new feature must be scalable.** Nothing shipped may assume "this only ever needs to work for 2026" or "this list will always be short."
- How to apply: date/period logic always operates on `report_periods.period_month` as an open-ended date, never a hardcoded year or enumerated month list (see [DATABASE_SCHEMA.md §NFR-6](PRODUCT_REQUIREMENTS.md#nfr-6--extensibility-data-layer)). Lists (KPI cards, customer metrics) render from whatever rows exist in the data, never a fixed hardcoded set of expected keys (see [PRODUCT_REQUIREMENTS.md FR-2](PRODUCT_REQUIREMENTS.md#fr-2--monthly-kpi)).

**Never break backward compatibility.** A schema or API change must not silently break an existing report period's data, an existing saved filter/URL, or an existing role's access.
- How to apply: schema changes are additive-first (new nullable column, new table) per [DATABASE_SCHEMA.md §10](DATABASE_SCHEMA.md#10-migration-policy). A breaking change (rename, drop, type change) requires a documented migration path in the PR, not a silent overwrite. V2 CRM must layer onto V1 tables without altering them, per [DATABASE_SCHEMA.md §7](DATABASE_SCHEMA.md#7-extending-to-v2-crm-without-breaking-v1).

---

## 2. Architecture

**Always use Feature-based Architecture.** Business logic is organized by domain (`features/kpi`, `features/products`, `features/companySales`, etc.), never by technical layer alone (no dumping everything into a generic `hooks/` or `utils/`).
- How to apply: one folder per report domain under `features/`, each owning its own `api.ts`, `hooks.ts`, `types.ts`. Full layout in [ARCHITECTURE.md §2](ARCHITECTURE.md#2-folder-structure).

**Always separate business logic from UI. Always separate UI from data.** A component that renders something is not the same code that decides what to render or where the data came from.
- How to apply: strict `pages → features → components` dependency direction, one-way only. `components/` never calls Supabase or knows about roles/routing. `features/*` never renders JSX beyond trivial wrapper cases. Full rules in [COMPONENT_GUIDELINES.md §1](COMPONENT_GUIDELINES.md#1-the-three-tiers).

**Always use reusable components. Every chart must be reusable.** No one-off `RevenueChartForKPIPage.tsx` next to an almost-identical `RevenueChartForSalesPage.tsx`.
- How to apply: a chart takes shaped data via props and knows nothing about which page it's rendered on (`TrendLineChart`, `RankedBarChart`, `DataTable` — see [COMPONENT_GUIDELINES.md §2](COMPONENT_GUIDELINES.md#2-core-reusable-components-tier-2-and-their-contracts)). Before writing a new chart/table component, check whether an existing one can take the new shape via props first.

**Never duplicate code.** Three near-identical implementations of the same table, the same formatter, the same validation schema is a defect, not a style choice.
- How to apply: shared logic goes in `lib/`, `components/`, or a shared feature hook — not copy-pasted with minor edits. If you're about to paste a block you just wrote, stop and extract it first.

**Follow SOLID principles.** Specifically for this codebase:
- *Single Responsibility* — a component/hook does one thing (a `KpiCard` displays, it doesn't fetch; a hook fetches, it doesn't format currency).
- *Open/Closed* — new KPI keys, new dimensions, new report categories extend the system via new data rows, not by editing a switch statement per new value (see the key/value table design in [DATABASE_SCHEMA.md §4.6](DATABASE_SCHEMA.md#46-monthly_kpi-monthly-kpi)).
- *Liskov* — a `variant` of a component must remain substitutable for the base without the caller special-casing it.
- *Interface Segregation* — component props expose only what that component needs, not a raw database row passed straight through.
- *Dependency Inversion* — `features/*` depend on the Supabase client abstraction, not the other way around; UI components depend on prop contracts, not on `features/*` internals.

**Clean folder structure.** Every file lives where [ARCHITECTURE.md §2](ARCHITECTURE.md#2-folder-structure) says it lives. No ad-hoc top-level folders, no orphaned files outside the established `pages/features/components/lib` structure.

---

## 3. Code quality

**Always use TypeScript. Use proper typing.** No `.js`/`.jsx` files in `src/`. No `any` without an explicit inline justification comment — `unknown` + a Zod parse is the correct escape hatch, not `any`.
- How to apply: `strict: true`, domain types derived from generated Supabase types, never hand-duplicated. Full detail in [PROJECT_RULES.md §1](PROJECT_RULES.md#1-typescript).

**Keep components small. Keep pages under 300 lines whenever possible.** A page or component that's grown past that is a sign it's doing more than one job — split it into a feature hook, a sub-component, or both.
- How to apply: if a `pages/*` file is approaching 300 lines, extract chart/table sections into named components in `components/` or move logic into a `features/*` hook before adding more to the page file itself. This is a strong default, not an absolute wall — a genuinely simple page that's 310 lines of straightforward JSX isn't worth a forced split, but 500+ lines always is.

**Use Error Boundaries.** Every route-level page is wrapped so a rendering error in one dashboard section doesn't take down the whole app shell.
- How to apply: an `ErrorBoundary` component wraps each route in `router.tsx`, rendering the shared `ErrorState` (see [COMPONENT_GUIDELINES.md §2](COMPONENT_GUIDELINES.md#2-core-reusable-components-tier-2-and-their-contracts)) on failure, with the error reported to Sentry, not swallowed silently.

**Use loading skeletons.** No bare spinners, no blank screens while data loads.
- How to apply: every data-fetching view uses `LoadingSkeleton` shaped to match its final layout (see [UI_DESIGN_SYSTEM.md §6](UI_DESIGN_SYSTEM.md#6-component-states)) — this is part of the definition of done in [PROJECT_RULES.md §7](PROJECT_RULES.md#7-definition-of-done-per-featurepr).

---

## 4. UI/UX

**Mobile-first responsive design.** Build the small-viewport layout first, then enhance upward — not the reverse. Every page must be fully usable at 375px width, per [PRODUCT_REQUIREMENTS.md NFR-2](PRODUCT_REQUIREMENTS.md#nfr-2--responsive-design).

**Support Dark Mode.** Every component consumes color via the token system in [UI_DESIGN_SYSTEM.md §2](UI_DESIGN_SYSTEM.md#2-color-tokens) — never a raw hex value — so dark mode is a token swap, not a per-component retrofit. A component shipped without dark-mode-correct tokens is incomplete, not "a follow-up."

---

## 5. Performance

**Performance first.** Every data view reads from the pre-aggregated monthly report tables (never runtime aggregation over raw data — see [ARCHITECTURE.md §1.2](ARCHITECTURE.md#12-why-this-shape)). Query keys are scoped narrowly so a filter change re-fetches only what changed, not the whole page. Large tables (Import History, Product Summary) are paginated, never fetched-in-full-then-paginated-client-side.

---

## 6. How these rules interact with the other docs

| This file's rule | Full detail |
|---|---|
| Feature-based architecture, tier separation | [ARCHITECTURE.md](ARCHITECTURE.md), [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) |
| TypeScript, testing, git workflow, definition of done | [PROJECT_RULES.md](PROJECT_RULES.md) |
| Dark mode, responsive, accessibility, tokens | [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md) |
| Data model, extensibility guarantees | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) |
| What "reusable component" means concretely | [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) |
| Security constraints (RLS, secrets, uploads) | [SECURITY.md](SECURITY.md) |

If a rule in this file and a rule in one of those docs ever conflict, that's a bug in the documentation, not a judgment call to make silently — flag it and reconcile both files in the same PR rather than picking one to follow.

## When a rule can't be followed

Every rule above has a reason, but reasons can have exceptions. If following a rule here would require a worse outcome than breaking it (e.g. a genuinely one-off admin script that doesn't need feature-based architecture), the exception must be:
1. Stated explicitly in the PR description, not left implicit.
2. Scoped as narrowly as possible.
3. Not used as precedent for the next similar-looking case without re-justifying it.

Silence is not an exception — an unstated deviation from this file is treated as a bug.
