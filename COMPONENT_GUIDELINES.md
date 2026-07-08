# Component Guidelines

How components are structured, composed, and reused. Expands [ARCHITECTURE.md §6](ARCHITECTURE.md#6-reusable-component-architecture). Visual tokens (color/type/spacing) those components consume live in [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md); code-level conventions (props typing, exports, testing) are enforced by [PROJECT_RULES.md](PROJECT_RULES.md).

---

## 1. The three tiers

Strict one-way dependency: `pages` → `features` → `components`. A component in a lower tier never imports from a higher one.

```
pages/          (routes — thin, compose features + components)
   ↓ imports
features/       (business logic — owns data fetching, per domain)
   ↓ imports
components/     (presentational — no business logic, no data fetching)
```

**Rule of thumb:** if a component needs to know about Supabase, the current user's org/role, or routing, it belongs in `features/` or `pages/` — not `components/`.

### Tier 1 — Primitives (`components/ui`)
shadcn/ui-based building blocks: `Button`, `Card`, `Table`, `Dialog`, `Select`, `Badge`, `Tabs`, `Skeleton`, `Tooltip`. Fully generic, theme-token driven, no domain knowledge. These should be usable in a completely different app with zero changes.

### Tier 2 — Composed display components (`components/charts`, `components/data-display`)
Take **shaped data via props**, never raw query results, never a Supabase call. Own visual composition and interaction (hover, sort, pagination), not data-fetching or authorization.

### Tier 3 — Feature containers (`features/*`)
Own Supabase queries via TanStack Query hooks (`features/sales/hooks.ts`) and pass shaped data down into Tier 2 components. Feature-specific — `features/sales/` doesn't get reused as `features/imports/`.

---

## 2. Core reusable components (Tier 2) and their contracts

### `KpiCard`
Props: `label: string`, `value: string | number`, `trend?: { direction: 'up' | 'down' | 'flat'; percent: number }`, `isLoading?: boolean`, `isEmpty?: boolean`.
No data fetching. Formatting (currency/number) happens before the value reaches this component — see `lib/formatters.ts`.

### `RevenueLineChart`, `PipelineFunnelChart`, `LeaderboardBarChart`
Props: `data: Array<...>` (pre-shaped, already scoped/filtered by the calling feature hook), `isLoading?: boolean`. Chart-internal color assignment follows the fixed categorical order in [UI_DESIGN_SYSTEM.md §2.2](UI_DESIGN_SYSTEM.md#22-categorical-palette-fixed-order--never-cycled-or-reassigned) — never re-derives colors per render based on filtered subsets.

### `DataTable`
Generic sortable/paginated table wrapping TanStack Table. Props: `columns`, `data`, `pageSize?`, `onRowClick?`. Used for leaderboards, import history, and transaction lists — one implementation, not one per use case.

### `TrendBadge`
Up/down/flat indicator. Always icon + color + text percentage — never color alone (see [UI_DESIGN_SYSTEM.md §7](UI_DESIGN_SYSTEM.md#7-accessibility-standards)).

### `EmptyState`, `ErrorState`, `LoadingSkeleton`
Every data view (page or card) that fetches data uses these three for its three non-happy-path states. A page should never ship with only a happy path implemented — this is part of the [PROJECT_RULES.md definition of done](PROJECT_RULES.md#7-definition-of-done-per-featurepr).

---

## 3. Composition example

```
pages/DashboardOverview/index.tsx
  → features/sales/hooks.ts: useMonthlyRevenue(filters)
      → queries mv_monthly_revenue via Supabase client, scoped by RLS
  → renders <Card><RevenueLineChart data={shapedData} isLoading={isLoading} /></Card>
```

The page never touches Supabase. The chart never touches Supabase. Only the feature hook does.

---

## 4. Prop conventions

- Boolean props are `is`/`has`-prefixed (`isLoading`, `hasError`), never bare adjectives (`loading`).
- Callback props are `on`-prefixed (`onRowClick`, `onFilterChange`).
- A component that can render in more than one visual size/emphasis takes a `variant` prop backed by a `cva` definition — not a pile of individual boolean flags (`isLarge`, `isPrimary`, `isCompact` all separately).
- Optional props have sane defaults defined at the component, not at every call site.

## 5. File structure per component

```
components/data-display/KpiCard/
  KpiCard.tsx        -- component
  KpiCard.test.tsx    -- unit test
  index.ts             -- re-export
```

For simple single-file components, a flat `components/ui/Button.tsx` is fine — reserve the folder pattern for components with tests, sub-parts, or variants worth separating.

## 6. Testing requirements per tier

| Tier | Requirement |
|---|---|
| `components/ui` | Render test + interaction test (click/keyboard) where applicable |
| `components/charts`, `data-display` | Render test with representative data, loading state, and empty state |
| `features/*` hooks | Unit test with mocked Supabase client covering success and error paths |
| `pages/*` | One integration test covering the happy path end-to-end for that page |

## 7. Anti-patterns to avoid

- A chart component calling `supabase.from(...)` directly "just this once" — breaks the tier boundary and untestable in isolation.
- A `components/` component importing `useAuth()` or reading the current user's role — role-based behavior belongs in the `features/` or `pages/` layer, which decides *what* to pass down, not the component deciding *how* to behave differently per role.
- Duplicating `DataTable` logic into a bespoke table per page instead of extending the shared one via props/columns.
- Boolean-flag explosion instead of a `variant` prop (see §4).
- Inline color/spacing values instead of tokens from [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md).
