# Argos — Disaster & Civic Connectivity Platform (HackBites 4.0)

> **Handoff Context File:** Share this file with any AI agent or teammate to immediately resume work on **Argos** with full context.

---

## 1. Event & Rules (HackBites 4.0)
- **Event:** HackBites 4.0 (24-hour hackathon, 5–6 December 2026, Global Academy of Technology, Bengaluru)
- **Theme:** Connectivity (*Strengthen the link between people and government by improving access, communication, transparency, and service delivery across all communities—rural and urban.*)
- **Judging:**
  - **Round 1 (Idea):** 50 marks (3 + 2 min) — Theme fit, Problem understanding, Originality, 24h feasibility, Social impact.
  - **Round 2 (Prototype):** 50 marks (5 + 2 min) — Working progress, Technical build, Design & ease of use, Acting on Round 1 feedback, Teamwork & plan.
  - **Finals (Stage A + B):** 100 + 50 marks — Working prototype (25), Social impact (20, #1 tie-breaker), Technical execution (20), Innovation (15), Scalability (10), Presentation & Q&A (10).
- **Rules:** Keep code on GitHub and commit regularly. Disclose open-source libraries, Supabase, and AI coding assistants to the jury.

---

## 2. Problem Statement
**Disconnected Civic Grievance Resolution, Delayed Disaster Response, and Opaque Relief Accountability**

Across rural and urban communities, citizens have no reliable way to know whether their reported local issues are ever addressed by authorities, leading to low civic trust and unresolved public infrastructure problems. When disasters strike, this disconnect turns critical—people struggle to find verified helplines, safety guidelines, or nearby shelter availability, and cannot send their location when internet connectivity fails. Even after a crisis passes, citizens have little to no visibility into how much relief funding was allocated or how it was actually spent on the ground.

---

## 3. Tech Stack (100% Free / ₹0)
- **Mobile App (`argos-mobile`):** React Native + **Expo** (TypeScript)
  - `@supabase/supabase-js` — Backend, Postgres, Realtime, Storage
  - `expo-location` — Satellite GPS (works with zero internet)
  - `expo-sms` — SMS fallback (`SOS|lat,lng|category`) over 2G cellular
  - `@react-native-async-storage/async-storage` — Offline cache (shelters, guidelines) & `pending_sos` queue
  - `@react-native-community/netinfo` — Online/offline detection & auto-sync trigger
  - `expo-av` — Trapped Mode loud SOS audio siren
  - `expo-camera` — Trapped Mode flashlight strobe + civic report photos
- **Web Command Center:** Next.js or Vite + React + Tailwind CSS + **Leaflet (`react-leaflet` + OpenStreetMap)** + `@supabase/supabase-js`
- **Backend:** **Supabase** (PostgreSQL + Realtime + Storage + Edge Functions)

---

## 4. Core Features & 3-Mode User Flow

### Mode 1: Pre-Crisis / Normal Days (365-Day Civic Loop)
- **2-Way Civic Reporting:** Citizen submits issue (*Blocked Drain, Damaged Road, Power/Water*) with GPS + optional photo → appears in public `Feed`.
- **Community Validation:** Neighbors upvote/validate reports so urgent issues rise to the top.
- **Official Resolution:** Web Dashboard sorts by upvotes, assigns team, updates status (`open` → `in_progress` → `resolved`) → Mobile `Feed` updates live.
- **Gov Advisories:** Official publishes area-specific notices/early warnings → appears in Mobile `Feed` with severity badge (`info`, `warning`, `critical`).

### Mode 2: Crisis Time (Offline-First Rescue Loop)
- **Online SOS:** 1-tap SOS (*Trapped, Medical, Evacuation, Food/Water*) → `expo-location` grabs GPS → inserts into Supabase `sos_requests` → pops up live on Web SOS Heatmap.
- **Offline SOS + SMS Fallback:** If `NetInfo` is offline → saves to `AsyncStorage` (`pending_sos`) + offers 1-tap `expo-sms` pre-filled with `SOS|<lat>,<lng>|<category>` → auto-syncs queue when internet returns.
- **Trapped Mode:** Loops loud SOS siren (`expo-av`) + blinks rear camera torch (`expo-camera`) for physical rescue under debris.
- **Offline Help Tab:** Cached `shelters` (capacity, `open`/`full`), `guidelines` (Flood, Earthquake, Heatwave, First Aid), and 1-tap `helplines` (`112`, `1070`, `108`)—works in Airplane Mode.

### Mode 3: Post-Crisis (Recovery & Transparency Loop)
- **SOS Heatmap & Coverage Gap Alerts (Web):** Clusters SOS pins by proximity; highlights unattended zones in Red and warns if a 2nd team is sent to an already-covered zone while another is unattended.
- **Relief Fund Transparency (`Funds` Tab):** Official logs donations & expenses (`Food`, `Medical`, `Shelter`, `Infrastructure`) by area → Citizen views total received, total spent, and category/area breakdown.

---

## 5. Supabase Schema (Core Tables)
1. `sos_requests`: `id, category, lat, lng, status ('new'|'dispatched'|'resolved'), source ('app'|'sms'), created_at`
2. `citizen_reports`: `id, category, description, photo_url, lat, lng, status ('open'|'in_progress'|'resolved'), upvotes, created_at`
3. `advisories`: `id, title, message, severity ('info'|'warning'|'critical'), area, created_at`
4. `shelters`: `id, name, lat, lng, capacity, occupied, status ('open'|'full'), updated_at`
5. `relief_funds`: `id, type ('donation'|'expense'), amount, category, area, description, created_at`

---

## 6. Live Demo Script (Phone + Laptop Side-by-Side)
1. **Airplane Mode SOS:** Turn Wi-Fi/Data OFF on phone → tap SOS → show offline GPS + SMS fallback → turn internet ON → watch pin auto-sync and pop up live on Laptop map.
2. **Trapped Mode:** Toggle Trapped Mode → phone flashes torch & sounds siren.
3. **2-Way Feed:** Submit civic report on phone → mark `Resolved` on laptop → watch phone update live.
4. **Offline Help & Funds:** Show `Help` tab working offline + `Funds` transparency breakdown.
