# Relationships — Argos System & Team Integration Map

## 1. Module-to-Module Relationships

### Backend (`backend/src/`)
- `index.ts` -> calls `loadConfig()` (`config.ts`), `createDataStore()` (`store/dataStore.ts`), and `createApp()` (`app.ts`).
- `app.ts` -> instantiates `EventBus` (`realtime/eventBus.ts`), and mounts `alertRoutes`, `reportRoutes`, `fundRoutes`, and `eventRoutes`.
- `alertRoutes.ts`, `reportRoutes.ts`, `fundRoutes.ts` -> mutate state via `DataStore`, log via `store.writeAuditLog()`, and push updates through `EventBus.broadcast()`.
- `supabaseStore.ts` -> implements `DataStore` and bridges Supabase Realtime `postgres_changes` into `EventBus`.
- `memoryStore.ts` -> implements `DataStore` for `api.test.ts` and `STORAGE_MODE=memory` local previews.

### Frontend (`frontend/src/`)
- `main.tsx` -> mounts `App.tsx` and imports `styles/theme.css`.
- `App.tsx` -> coordinates `apiClient` (`api/client.ts`), `alarmEngine` (`audio/alarmEngine.ts`), and `EventSource('/api/events')`, passing state/callbacks to `HeaderBar`, `ReportsColumn`, `FeedColumn`, and `FundsColumn`.
- `ReportsColumn.tsx` -> renders `SosAlert[]` and triggers `onAcknowledge` / `onSimulateAlert`.
- `FeedColumn.tsx` -> renders `CitizenReport[]` and triggers `onStatusChange` across the 4 status categories.
- `FundsColumn.tsx` -> renders `FundAllocation[]` horizontal bars and triggers `onCreateFund`, `onUpdateFund`, `onDeleteFund`.

## 2. Module-to-Database Relationships
| Backend Module / Route | Supabase Table(s) | Operations |
|---|---|---|
| `alertRoutes.ts` | `sos_alerts`, `audit_logs` | Select sorted alerts, insert simulated alert, update `acknowledged` metadata, insert audit |
| `reportRoutes.ts` | `citizen_reports`, `audit_logs` | Select filtered reports, update `status` & `updated_by`, insert status audit |
| `fundRoutes.ts` | `fund_allocations`, `audit_logs` | Select ordered funds, insert/update/delete fund groups, insert fund audit |
| `supabaseStore.ts` (Realtime) | `sos_alerts`, `citizen_reports`, `fund_allocations` | Subscribes to `INSERT` / `UPDATE` / `*` Postgres changes |

## 3. Database-to-Database Relationships (`supabase/migrations/001_init.sql`)
- `audit_logs.authority_name` records attribution for every portal action (`sos_alerts.acknowledged_by`, `citizen_reports.updated_by`, `fund_allocations.updated_by`), alongside `target_type` + `target_id`.
- Tables are intentionally decoupled by `authority_name` text snapshot so historical crisis audit trails remain self-contained.

## 4. Cross-Team Relationships (Frontend, Backend, and Future Mobile Team)
- **Authority Frontend Team <-> Authority Backend Team:**
  - Strict API contract over `/api/*` defined by `frontend/src/types.ts` and `backend/src/store/types.ts`.
  - SSE event names (`alert:created`, `alert:acknowledged`, `report:created`, `report:updated`, `fund:changed`).
- **Authority Backend Team <-> Future Citizen Mobile Team (GitHub Integration):**
  - The mobile app is NOT in this repository. Both teams integrate through the shared **Supabase** database defined in `supabase/migrations/001_init.sql`:
    - **Mobile -> Authority (`REPORTS`):** Mobile inserts into `sos_alerts` (RLS enforces `acknowledged = false`); Authority Backend receives via Supabase Realtime and alerts operators.
    - **Mobile -> Authority (`FEED`):** Mobile inserts into `citizen_reports` (RLS enforces initial `status = 'NOT SOLVED'`); Authority Backend updates `status` (`NOT SOLVED`, `SOLVED`, `IN PROGRESS`, `ESCALATION REQUIRED`); Mobile reads updated status via `SELECT` policy.
    - **Authority -> Mobile (`FUNDS ALLOTED`):** Authority Backend creates/updates/deletes rows in `fund_allocations`; Mobile reads live transparency breakdown via `SELECT` policy.
    - **Isolation Boundary:** Mobile team NEVER receives `SUPABASE_SERVICE_ROLE_KEY` and has zero access to `audit_logs`.
