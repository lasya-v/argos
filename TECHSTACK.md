# Tech Stack & UI Features — Argos Authority Web Portal

## 1. Backend Stack
- **Runtime:** Node.js (v20+, verified on Node v26.13.0) with ESM (`"type": "module"`)
- **Language:** TypeScript (`5.8.x`) with `tsx` for fast development & test execution
- **Web Framework:** Express (`4.21.x`)
- **Database & Realtime:** Supabase PostgreSQL (`@supabase/supabase-js` `2.49.x`) using `SUPABASE_SERVICE_ROLE_KEY` strictly server-side
- **Middleware & Validation:**
  - `helmet` — HTTP security headers
  - `cors` — Origin-restricted CORS
  - `zod` — Strict runtime schema validation for env vars and API payloads
- **Testing:** Node.js built-in test runner (`node:test` / `tsx --test`) with `node:assert/strict`

## 2. Frontend Stack
- **UI Library:** React (`19.0.x`) + TypeScript (`5.8.x`)
- **Build Tool & Dev Server:** Vite (`6.2.x`) with `/api` proxy to `http://localhost:4000`
- **Styling:** Custom CSS (`frontend/src/styles/theme.css`) with CSS variables implementing the exact Argos color theme
- **Real-Time Client:** Browser `EventSource` consuming Backend SSE (`/api/events`)
- **Audio Alerting:** Native Browser **Web Audio API** (`ViolentAlarmEngine` in `frontend/src/audio/alarmEngine.ts`) — zero external MP3/audio asset dependencies

## 3. UI Features & Exact Color System
| Token | Hex Code | Usage |
|---|---|---|
| Text | `#171f28` | Primary typography across cards, bars, and controls |
| Background | `#F4F6F8` | Page canvas, feed scroll backdrop, input/pill contrast surfaces |
| Secondary | `#8BAFC4` | Header metadata, subtle column header tint, neutral status indicators |
| Accent | `#287C78` | Positive actions, `SOLVED` badge, `FOOD AND SHELTER` default bar, header border |
| Primary (Pre) | `#14243e` | Top header, `NOT SOLVED` active state, `INFRASTRUCTURE` default bar |
| Primary (Warning) | `#df6e2d` | Warning alert borders & tags |
| Primary (Critical) | `#a40101` | Violent red SOS pulsing border/header, `ESCALATION REQUIRED` active state, error banners |
| Crisis Information | `#398BCB` | GPS labels, citizen handles, `IN PROGRESS` active state, `ROADS` default bar |

### Key UI Capabilities
- **Command Header:** Displays `welcome Authority`, live stream badge, critical SOS counter, and emergency alarm silence/arm buttons.
- **3-Column Responsive Grid:** `REPORTS` (Left) | `FEED` (Center) | `FUNDS ALLOTED` (Right), collapsing cleanly to single-column below `1100px`.
- **Violent Red Alarm:** Dual-oscillator high-pitch siren (`1950 Hz` sawtooth + `2850 Hz` square with `6.5 Hz` LFO sweep and staccato amplitude modulation) + pulsing `#a40101` card/header borders.
- **Instagram-Style Feed:** Photo cards with citizen metadata, written statements, fallback handling for unavailable images, and bottom-right 4-button status selector.
- **Horizontal Fund Bar Graphs:** Combined proportional stacked bar + per-category horizontal bars with live percentage calculation and inline CRUD controls.
