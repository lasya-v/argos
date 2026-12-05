# Argos Web Command Center — Requirements for Web Teammate

## 1. Supabase Connection (Same Backend as Mobile)
- **Project URL:** `https://qjrfueywrlrlhjuefhea.supabase.co`
- **Publishable Key:** `sb_publishable_NEKI9e5jKBsgdHR36Xw5tw_3Rxo204e`
- **Recommended Stack:** Next.js or Vite + React + Tailwind CSS + `react-leaflet` (OpenStreetMap) + `@supabase/supabase-js`.

---

## 2. Core Web Dashboard Views

### A. Live SOS Heatmap & Rescue Dispatch
- Subscribe to `sos_requests` via Supabase Realtime (`postgres_changes`).
- Display incoming SOS pins on a **Leaflet** map (color-coded by `status`: `new` = Red, `dispatched` = Amber, `resolved` = Green; show `Via App` vs `Via SMS` badge).
- **Coverage Gap Alert:** Highlight unattended SOS clusters and warn if a second team is assigned to an already-covered area while another area has `assigned_team = null`.
- Allow officials to assign a team and update `status` (`new` -> `dispatched` -> `resolved`).

### B. 2-Way Civic Reports Triage
- Fetch `citizen_reports` sorted by `upvotes DESC, created_at DESC`.
- Display photo (`photo_url`), category, description, location, and upvote count.
- Allow officials to update `status` (`open` -> `in_progress` -> `resolved`) — this updates live on the Mobile `Feed` tab.

### C. Official Advisories Broadcaster
- Form to publish new rows into `advisories` (`title`, `message`, `severity`: `info` | `warning` | `critical`, `area`).
- Appears immediately in the Mobile `Feed` tab.

### D. Shelter & Map Manager
- List/map of `shelters` where officials can add shelters and update `occupied`, `capacity`, and `status` (`open` | `full`).

### E. Relief Fund Transparency Ledger
- Form to log `relief_funds` (`type`: `donation` | `expense`, `amount`, `category`, `area`, `description`).
- Summary cards (Total Received, Total Spent, Remaining Balance) + category breakdown matching the Mobile `Funds` tab.
