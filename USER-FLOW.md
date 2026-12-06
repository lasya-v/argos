# User Flow — Argos Authority Web Portal

## 1. Direct Portal Entry
1. Operator navigates to the Argos Authority Web Portal URL.
2. `App.tsx` loads directly into the 3-column command dashboard with **`welcome Authority`** in the header, live SSE status (`LIVE STREAM`), and active alert controls.
3. `App.tsx` fetches initial data in parallel (`GET /api/alerts`, `GET /api/reports`, `GET /api/funds`) and opens `EventSource('/api/events')`.
4. First user interaction (`pointerdown` or `keydown`) automatically unlocks the browser Web Audio context (`alarmEngine.unlockAudio()`); if a critical SOS is active before interaction, the header also displays **`SOUND VIOLENT ALARM`**.

## 2. SOS & Urgent Alert Handling (`REPORTS` Column)
1. When an unacknowledged `critical` SOS alert exists on load or arrives via SSE (`alert:created`):
   - The alert card and column pulse in violent red (`#a40101`).
   - `alarmEngine.start()` plays a high-pitch, high-amplitude emergency siren once audio is unlocked.
   - Header switches to alert state with **`SILENCE ALARM`** (or **`SOUND VIOLENT ALARM`** if browser autoplay is still awaiting a click).
2. Operator reads the message (`HELP NEEDED`, `URGENT ALERT`) and GPS coordinates (`lat`, `lng`).
3. Operator clicks **`Acknowledge & Stop Alarm`** -> `POST /api/alerts/:id/acknowledge` persists `acknowledged = true`, `acknowledged_by`, and `acknowledged_at` to Supabase and stops the alarm once no unacknowledged critical alerts remain.
4. Operator can also click **`+ Test SOS`** to run a controlled alarm/dispatch drill via `POST /api/alerts/simulate`.

## 3. Citizen Report Triage (`FEED` Column)
1. Operator scrolls the Instagram-style feed of citizen photos and written statements.
2. Operator can filter by `ALL`, `NOT SOLVED`, `IN PROGRESS`, `ESCALATION REQUIRED`, or `SOLVED`.
3. On the **bottom-right** of any report card, operator clicks one of the 4 status buttons (`NOT SOLVED`, `SOLVED`, `IN PROGRESS`, `ESCALATION REQUIRED`).
4. `PATCH /api/reports/:id/status` updates Supabase and logs the action in `audit_logs`, broadcasting `report:updated` to connected clients and making the updated status visible to the future mobile app.

## 4. Fund Utilization Management (`FUNDS ALLOTED` Column)
1. Operator inspects total allotted funds, the proportional stacked bar, and per-category horizontal bar graphs (`INFRASTRUCTURE`, `ROADS`, `FOOD AND SHELTER`, etc.).
2. **Add Group:** Click **`+ Add Group`**, enter category name, description, amount, and color hex -> `POST /api/funds` persists to Supabase.
3. **Edit Values:** Click **`Edit`** on a category card, adjust amount/name/description/color, and click **`Save`** -> `PATCH /api/funds/:id` updates Supabase and re-renders bar widths immediately.
4. **Remove Group:** Click **`Remove`** on a category card -> `DELETE /api/funds/:id` removes the row from Supabase.
