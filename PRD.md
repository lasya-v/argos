# Product Requirements Document (PRD) — Argos Authority Web Portal

## 1. Product Overview
**Argos** is a 365-day, two-way citizen–government crisis connectivity platform designed to keep citizens and municipal/state authorities synchronized before, during, and after emergencies as well as during daily civic operations.

This repository delivers the **Authority / Government Web Portal** (frontend + backend + database schema/security integration). The companion **Citizen Mobile App** is developed separately and integrated later via GitHub against the shared Supabase PostgreSQL schema.

## 2. Target Users & Market Usage
- **Primary Users:** Government crisis coordinators, emergency dispatch operators, municipal commissioners, public works supervisors, and relief agency administrators.
- **Secondary Consumers (via Shared DB):** Citizens using the future Argos mobile application who submit SOS beacons, photo-backed field reports, and view public fund allocation transparency.
- **Market / Deployment Context:** City/district emergency operations centers (EOCs), municipal governance offices, disaster management authorities, and civic infrastructure departments operating 24/7 across 365 days.

## 3. Scope & Integration Boundaries
- **In Scope:**
  - Direct-entry 3-column command portal displaying `welcome Authority` in the header (no login/authentication system).
  - Left Column (`REPORTS`): Real-time SOS/urgent alerts with `lat`/`lng` coordinates and high-pitch, high-amplitude violent red alarm sound + acknowledgment controls.
  - Center Column (`FEED`): Instagram-style citizen report feed displaying images, written statements, and bottom-right 4-state resolution controls (`NOT SOLVED`, `SOLVED`, `IN PROGRESS`, `ESCALATION REQUIRED`).
  - Right Column (`FUNDS ALLOTED`): Color-coded horizontal bar charts for government/donation fund utilization (`INFRASTRUCTURE`, `ROADS`, `FOOD AND SHELTER`, plus add/edit/remove persistence to Supabase).
  - Secret hygiene (`.env` + `.gitignore`), Row-Level Security (RLS) SQL migrations, and audit logging.
- **Out of Scope:**
  - Citizen mobile app UI/codebase (must not be built or modified in this workspace; integrates later via GitHub and Supabase RLS policies).
  - User authentication / login system (removed per request).

## 4. Functional Requirements
1. **Direct Portal Entry:**
   - Opening the web portal loads the 3-column command dashboard immediately and displays `welcome Authority` in the header.
2. **Left Column — `REPORTS`:**
   - Receive SOS / urgent alerts (`HELP NEEDED`, `URGENT ALERT`, etc.).
   - Display alert text, severity, citizen name, timestamp, and GPS coordinates (`lat`, `lng`).
   - Trigger a violent red visual alert (`#a40101`) and high-pitch, high-amplitude Web Audio siren (`ViolentAlarmEngine`) for unacknowledged `critical` alerts.
   - Provide `Acknowledge & Stop Alarm` per alert and `SILENCE ALARM` / `SOUND VIOLENT ALARM` in the header.
3. **Center Column — `FEED`:**
   - Render Instagram-style report cards with citizen name, handle, location, photo (`image_url`), and written statement (`statement`).
   - Provide status filter pills (`ALL`, `NOT SOLVED`, `IN PROGRESS`, `ESCALATION REQUIRED`, `SOLVED`).
   - Render the 4 status categories in the **bottom-right** of every card:
     - `NOT SOLVED` — Problem is not solved or not touched at all.
     - `SOLVED` — Problem is solved.
     - `IN PROGRESS` — Problem is in progress and work is being done on it.
     - `ESCALATION REQUIRED` — Problem has to be sent or given to higher ups.
   - Persist status updates to Supabase immediately so the mobile app reflects changes.
4. **Right Column — `FUNDS ALLOTED`:**
   - Render horizontal bar graphs with distinct colors per fund group.
   - Default categories:
     - `INFRASTRUCTURE` (public infrastructure such as parks/grounds and private infrastructure such as offices/homes).
     - `ROADS` (highways, normal roads, bridges).
     - `FOOD AND SHELTER` (water, food, shelter for homeless and affected people).
   - Support adding, editing, and removing categories and values with persistence in Supabase.

## 5. Non-Functional Requirements
- **Visual Theme:** Exact hex palette (`#171f28` text, `#F4F6F8` background, `#8BAFC4` secondary, `#287C78` accent, `#14243e` primary-pre, `#df6e2d` warning, `#a40101` critical, `#398BCB` crisis info).
- **Security:** Helmet security headers, Zod input validation, zero Supabase service role keys in browser bundles, `.env` gitignored.
- **Reliability:** Real-time Server-Sent Events (`/api/events`) backed by Supabase Realtime `postgres_changes`.
