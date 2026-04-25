# PathLab Pro — Pathology Lab Management System

A premium, desktop-feel web app for running a small/medium pathology lab end-to-end: patients, test catalog, visits, billing, lab reports (printable as PDF), dashboard analytics, settings, and full backup/restore.

## Stack

- Monorepo: pnpm workspaces
- Backend: Express + TypeScript (`artifacts/api-server`), built with esbuild
- Database: PostgreSQL via Drizzle ORM (`lib/db`)
- API contract: OpenAPI 3 (`lib/api-spec/openapi.yaml`) → orval-generated
  - Zod schemas: `lib/api-zod`
  - React Query hooks + typed fetch client: `lib/api-client-react`
- Frontend: React 18 + Vite + Wouter + TanStack Query + Tailwind + shadcn/ui + Framer Motion + Recharts (`artifacts/lab`)
- Auth: simple bearer-token sessions (sha256 password hashing) stored in DB; default user `admin` / `admin123`. Token auto-injected by `lib/api-client-react/src/custom-fetch.ts` from `localStorage["lab_auth_token"]`; 401 redirects to `/login`.

## Artifacts

- `artifacts/api-server` (`/api`) — REST API
- `artifacts/lab` (`/`) — main PathLab Pro web UI (dark mode default, glassmorphism, indigo `#6366f1` primary)
- `artifacts/mockup-sandbox` (`/__mockup`) — design sandbox (unused by app)

## Features

- **Login**: glassmorphic card, `admin` / `admin123` default
- **Dashboard**: stat cards, revenue area chart, recent activity
- **Patients**: CRUD with detail page showing visit history
- **Test Catalog**: CRUD with dynamic parameter rows (name, unit, reference range)
- **Visits**: create with multi-test selection, discount, auto-generates bill + pending reports
- **Billing**: list + detail, partial payments, print-ready invoice via `window.print()`
- **Reports**: enter results per parameter, automatic flag (low/normal/high) using reference ranges, mark complete, print-ready report layout
- **Settings**: lab info, doctor info/signature, currency symbol, report footer
- **Backup**: export full snapshot as JSON, import to replace, destructive reset

## Code generation flow

After editing `lib/api-spec/openapi.yaml`:
```
pnpm --filter @workspace/api-spec run codegen
```
This regenerates `lib/api-zod/src/generated/` and `lib/api-client-react/src/generated/`.

`lib/api-zod/src/index.ts` re-exports `Operations` namespace (`export * as Operations from "./generated/api"`) plus all generated types — backend imports e.g. `import { Operations } from "@workspace/api-zod"`.

## Database

Schemas: `lib/db/src/schema/{users,sessions,patients,tests,visits,bills,reports,settings,counters}.ts`.

```
pnpm --filter @workspace/db run push   # drizzle-kit push
```

Seed demo data (idempotent):
```
pnpm --filter @workspace/api-server run seed
```

The API server calls `ensureAdminUser()` and `ensureSettings()` on boot.

## Codes / IDs

Helper in `artifacts/api-server/src/lib/codes.ts`:
- `newId()` — random hex id
- counter-backed codes: `nextPatientCode` → `P-00001`, tests `T-`, visits `V-`, bills `B-`, reports `R-`

## Currency

All money displayed via `useSettings()` `currencySymbol` (default `₹`).

## User preferences

- Token-based auth required (no third-party SSO).
- Default credentials override via env: `ADMIN_USERNAME`, `ADMIN_PASSWORD`.
