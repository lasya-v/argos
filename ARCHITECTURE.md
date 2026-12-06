# System Architecture — Argos Authority Web Portal

## 1. High-Level Architecture
Argos Authority Portal follows a **Backend-for-Frontend (BFF)** architecture so sensitive database credentials (`SUPABASE_SERVICE_ROLE_KEY`) remain strictly on the server environment. Authentication has been removed; the browser portal connects directly to the Express API and SSE stream.

```
+-----------------------+        HTTP / Fetch + SSE         +-------------------------+
|   Authority Browser   | <-------------------------------> |  Express API Backend    |
|  (React + Vite SPA)   |                                   |  (Node.js + TypeScript) |
+-----------------------+                                   +------------+------------+
                                                                         |
                                                     Service Role Key    | Realtime + SQL
                                                     (Server-only .env)  v
                                                            +-------------------------+
                                                            |   Supabase PostgreSQL   |
                                                            |  & Realtime Engine      |
                                                            +------------+------------+
                                                                         ^
                                                     Anon/Auth Key + RLS | (Future Integration)
                                                            +------------+------------+
                                                            |   Citizen Mobile App    |
                                                            |  (Separate GitHub Repo) |
                                                            +-------------------------+
```

## 2. Module Breakdown
- **`backend/src/config.ts`**: Loads `.env` from workspace/backend root via `dotenv` and validates variables with `zod`. Fails fast if `STORAGE_MODE=supabase` lacks `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`.
- **`backend/src/app.ts`**: Configures `helmet`, `cors`, `express.json`, `/api/health`, `/api/alerts`, `/api/reports`, `/api/funds`, `/api/events`, and centralized error handling.
- **`backend/src/store/`**:
  - `types.ts`: Domain models (`SosAlert`, `CitizenReport`, `FundAllocation`, `ReportStatus`, `AlertSeverity`).
  - `dataStore.ts`: `DataStore` abstraction and `createDataStore` factory.
  - `supabaseStore.ts`: Production PostgreSQL + Supabase Realtime adapter.
  - `memoryStore.ts`: Isolated in-memory adapter for automated tests (`api.test.ts`) and optional local preview (`STORAGE_MODE=memory`).
- **`backend/src/realtime/eventBus.ts`**: `EventBus` manages SSE response streams and broadcasts `alert:created`, `alert:acknowledged`, `report:created`, `report:updated`, and `fund:changed`.
- **`frontend/src/`**:
  - `api/client.ts`: Typed fetch client communicating with `/api/*`.
  - `audio/alarmEngine.ts`: Web Audio API synthesizer (`ViolentAlarmEngine`) generating a high-amplitude, high-pitch emergency siren on unacknowledged critical SOS alerts.
  - `components/`: `HeaderBar`, `ReportsColumn`, `FeedColumn`, `FundsColumn`.

## 3. Database Architecture (`supabase/migrations/001_init.sql`)
- `sos_alerts`: Stores incoming SOS beacons (`alert_type`, `message`, `severity`, `lat`, `lng`, `acknowledged`, `acknowledged_by`, `acknowledged_at`).
- `citizen_reports`: Stores mobile photo reports (`citizen_name`, `image_url`, `statement`, `status`, `lat`, `lng`, `updated_by`).
- `fund_allocations`: Stores fund utilization categories (`category_name`, `description`, `allocated_amount`, `color_hex`, `display_order`).
- `audit_logs`: Records alert acknowledgments, report status changes, and fund modifications. **RLS enabled with zero anon/authenticated policies.**

## 4. `.gitignore` & Security Boundary
- `.gitignore` explicitly excludes `.env`, `.env.*` (except `!.env.example`), `*.pem`, `*.key`, `*.crt`, `secrets/`, `node_modules/`, and build artifacts.
- Only `.env.example` (containing placeholder text) is tracked in git.
- The frontend Vite bundle never embeds `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`. All browser traffic goes to `/api/*` through the Express BFF.
- HTTP headers are hardened (`helmet`), and all JSON bodies are validated (`zod`).
