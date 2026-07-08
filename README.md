# Executive Sales Dashboard

A role-based monthly sales reporting dashboard for a single organization: KPIs, product performance, company sales, customers, and returns, fed by a monthly Excel/CSV report upload.

**Status: Planning phase.** Architecture and documentation are complete; no application code has been written yet.

## Documentation index

| Doc | Purpose |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | System architecture, tech stack, folder structure, roadmap overview |
| [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) | V1 functional/non-functional requirements, V2 future features |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Full Postgres schema, RLS policy matrix |
| [ROADMAP.md](ROADMAP.md) | Phased delivery plan with status tracking |
| [PROJECT_RULES.md](PROJECT_RULES.md) | Coding standards, git/PR workflow, definition of done |
| [AI_RULES.md](AI_RULES.md) | Strict, enforceable rules for AI-assisted development on this repo |
| [UI_DESIGN_SYSTEM.md](UI_DESIGN_SYSTEM.md) | Design tokens, typography, color system, accessibility standards |
| [COMPONENT_GUIDELINES.md](COMPONENT_GUIDELINES.md) | Component tiers, prop conventions, composition rules |
| [IMPORT_PROCESS.md](IMPORT_PROCESS.md) | Monthly Excel/CSV import format, validation, error handling |
| [SECURITY.md](SECURITY.md) | Auth, RLS, secrets handling, data protection |
| [CHANGELOG.md](CHANGELOG.md) | Notable changes to the project over time |

## Tech stack (summary — see [ARCHITECTURE.md](ARCHITECTURE.md#3-technology-stack) for full detail)

- **Frontend:** React 18 + TypeScript + Vite, Tailwind CSS, shadcn/ui, TanStack Query, Recharts
- **Backend:** Supabase (Postgres + Auth + Storage + Edge Functions), no custom API server
- **Hosting:** Vercel/Netlify (frontend) + Supabase Cloud (backend)
- **Testing:** Vitest, React Testing Library, Playwright

## Prerequisites (for when implementation begins)

- Node.js 20+
- pnpm 9+
- Supabase CLI (`npm install -g supabase`)
- A Supabase account/project (dev + staging + prod, per [ARCHITECTURE.md](ARCHITECTURE.md#phase-7--production-launch))

## Getting started

Not yet available — implementation has not started. This section will be filled in during Phase 1 (project scaffolding) with install, local dev (`supabase start`, `pnpm dev`), and environment setup steps.

## Environment variables (planned)

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL (client-side, public) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key (client-side, public) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key — **Edge Functions only, never shipped to client** |
| `SENTRY_DSN` | Error monitoring (frontend + functions) |

No secrets are committed to this repo. See [SECURITY.md](SECURITY.md) for the full secrets policy.

## Contributing

See [PROJECT_RULES.md](PROJECT_RULES.md) for coding standards, branch naming, commit conventions, and PR requirements before opening any pull request.

## License

Not yet decided — internal project, license TBD before any external distribution.
