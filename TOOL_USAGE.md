# Tool Usage — Argos Authority Web Portal

## 1. Runtime & Package Management
- **Node.js & npm:** Manages workspace dependencies (`npm run install:all`), concurrent development (`npm run dev`), TypeScript builds (`npm run build`), type-checking (`npm run typecheck`), and backend tests (`npm test`).
- **`scripts/dev.mjs`:** Cross-platform Node launcher starting both `backend` (`tsx watch`) and `frontend` (`vite`) dev servers concurrently.

## 2. Database & Backend Tools
- **Supabase (`@supabase/supabase-js`):**
  - Managed via `backend/src/store/supabaseStore.ts` using `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` loaded from `.env`.
  - Executes SQL schema (`supabase/migrations/001_init.sql`) and non-secret seed data (`supabase/seed.sql`) via Supabase SQL Editor / CLI.
  - Streams live `postgres_changes` events for `sos_alerts`, `citizen_reports`, and `fund_allocations`.
- **Middleware & Validation Tools:**
  - `helmet`: Configures defensive HTTP headers.
  - `zod`: Validates environment configuration (`config.ts`) and all API payloads.

## 3. Frontend & Browser APIs
- **Vite (`vite.config.ts`):** Serves the React SPA on port `5173` and proxies `/api/*` requests to `http://localhost:4000`.
- **Browser `EventSource` API:** Subscribes to `/api/events` for zero-polling real-time SOS alerts, report updates, and fund allocation changes.
- **Browser Web Audio API (`AudioContext` + `OscillatorNode` + `DynamicsCompressorNode`):** Synthesizes the violent red emergency alarm directly in the browser without relying on external audio files.

## 4. Verification & Version Control Tools
- **TypeScript (`tsc --noEmit`):** Verifies strict type safety across both `backend` and `frontend`.
- **Node Test Runner (`tsx --test`):** Executes unit and HTTP integration tests in `backend/src/__tests__/api.test.ts`.
- **Git & `.gitignore`:** Ensures `.env`, `.env.*`, private keys, `node_modules/`, and build outputs remain untracked.
