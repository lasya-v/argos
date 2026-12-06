# Glossary — Argos Authority Web Portal

## Backend Modules & Functions
- **`loadConfig` (`backend/src/config.ts`):** Loads `.env` and validates server, storage mode, and Supabase environment variables using `zod`.
- **`EventBus` (`backend/src/realtime/eventBus.ts`):** Manages active Server-Sent Events (SSE) HTTP responses and broadcasts real-time domain events (`alert:created`, `alert:acknowledged`, `report:created`, `report:updated`, `fund:changed`).
- **`DataStore` (`backend/src/store/dataStore.ts`):** Interface abstracting database persistence across `SupabaseStore` and `MemoryStore`, instantiated via `createDataStore`.
- **`SupabaseStore` (`backend/src/store/supabaseStore.ts`):** Production `DataStore` using `@supabase/supabase-js` with `SUPABASE_SERVICE_ROLE_KEY` and Supabase Realtime subscriptions.
- **`MemoryStore` (`backend/src/store/memoryStore.ts`):** In-memory `DataStore` used by automated tests and optional `STORAGE_MODE=memory` local previews.
- **`createApp` (`backend/src/app.ts`):** Configures `helmet`, `cors`, `express.json`, `/api/health`, alerts/reports/funds/events routers, and error handling.

## Frontend Modules & Components
- **`apiClient` (`frontend/src/api/client.ts`):** Typed `fetch` wrapper for alerts, feed reports, and fund allocations.
- **`ViolentAlarmEngine` / `alarmEngine` (`frontend/src/audio/alarmEngine.ts`):** Web Audio API synthesizer generating a high-pitch, high-amplitude emergency siren (`start`, `stop`, `unlockAudio`, `isPlaying`).
- **`App` (`frontend/src/App.tsx`):** Root React component managing SSE synchronization, alarm lifecycle, and 3-column state.
- **`HeaderBar` (`frontend/src/components/HeaderBar.tsx`):** Top command bar displaying `welcome Authority`, live stream badge, critical alert counter, and alarm silence/arm buttons.
- **`ReportsColumn` (`frontend/src/components/ReportsColumn.tsx`):** Left column (`REPORTS`) rendering incoming SOS/urgent messages, GPS `lat`/`lng` coordinates, violent red pulsing alerts, acknowledgment button, and drill simulator.
- **`FeedColumn` (`frontend/src/components/FeedColumn.tsx`):** Center column (`FEED`) rendering Instagram-style citizen report cards with image, written statement, status filters, and bottom-right 4-state status selector.
- **`FundsColumn` (`frontend/src/components/FundsColumn.tsx`):** Right column (`FUNDS ALLOTED`) rendering total funds, stacked distribution bar, color-coded horizontal bar graphs, and add/edit/remove controls.

## Domain Terms & Database Tables
- **`sos_alerts`:** Supabase table storing urgent citizen distress beacons (`HELP NEEDED`, `URGENT ALERT`) with `lat`, `lng`, `severity`, and `acknowledged` state.
- **`citizen_reports`:** Supabase table storing mobile feed posts (`image_url`, `statement`, `status`, coordinates).
- **`fund_allocations`:** Supabase table storing government/donation fund groups (`INFRASTRUCTURE`, `ROADS`, `FOOD AND SHELTER`, and custom groups) with hex colors and allocated amounts.
- **`audit_logs`:** Immutable trail of alert acknowledgments, report status transitions, and fund updates.
- **`NOT SOLVED`:** Citizen report status indicating the issue has not been solved or touched yet.
- **`SOLVED`:** Citizen report status indicating the issue has been resolved.
- **`IN PROGRESS`:** Citizen report status indicating active work is underway on the issue.
- **`ESCALATION REQUIRED`:** Citizen report status indicating the issue must be escalated to higher authorities.
