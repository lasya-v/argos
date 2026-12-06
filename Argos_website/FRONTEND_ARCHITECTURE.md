# ARGOS Web Command Center — Frontend Architecture & Guide

This document explains how the `Argos_website` frontend works, what technologies are used, and how each module and function operates.

---

## 1. Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **Vite** (`vite`, `@vitejs/plugin-react`) | Development server and production bundler |
| **React 19** (`react`, `react-dom`) | Component-based UI and state management |
| **TypeScript** (`typescript`) | Strict static typing for database records and props |
| **Supabase JS** (`@supabase/supabase-js`) | PostgreSQL queries, mutations, and Realtime subscriptions |
| **Leaflet** (`leaflet`) | Interactive maps with OpenStreetMap tiles |
| **Lucide React** (`lucide-react`) | Sidebar and status icons |
| **Oxlint** (`oxlint`) | Fast code linting (`npm run lint`) |
| **Plain CSS** (`src/styles/index.css`) | Responsive layout and ARGOS colour palette |

---

## 2. Project Structure

```text
Argos_website/
├── index.html                  # Root HTML entry point
├── package.json                # Dependencies and scripts (dev, build, lint, preview)
├── tsconfig.json               # TypeScript compiler configuration (strict mode)
├── vite.config.ts              # Vite + React plugin configuration
├── .env.example                # Placeholder environment variables
├── .gitignore                  # Ignores node_modules, dist, .env.local
├── development.log             # Development journal and change log
└── src/
    ├── main.tsx                # Mounts <App /> into #root
    ├── vite-env.d.ts           # Vite client types for import.meta.env
    ├── App.tsx                 # Main shell, state, Supabase fetch/realtime, handlers
    ├── lib/
    │   └── supabase.ts         # Supabase client initialization & env check
    ├── types/
    │   └── database.ts         # TypeScript interfaces for all 5 Supabase tables
    ├── styles/
    │   └── index.css           # Global styles, layout, and colour variables
    └── components/
        ├── MapPanel.tsx        # Reusable Leaflet map component
        ├── SosModule.tsx       # SOS & Dispatch view + map
        ├── ReportsModule.tsx   # Civic Reports view + status updates
        ├── AdvisoriesModule.tsx# Advisories form + published list
        ├── SheltersModule.tsx  # Shelters view + map + occupancy updates
        └── FundsModule.tsx     # Relief Funds summary, breakdown, and form
```

---

## 3. How the Frontend Works

### A. Entry Point & Direct-Load Dashboard
- `src/main.tsx` renders `<App />` inside `React.StrictMode`.
- Per `UPDATE.md`, there is **no authentication** on the website. Opening the app loads the Government Command Center directly.

### B. Environment & Supabase Client (`src/lib/supabase.ts`)
- Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `import.meta.env`.
- `isSupabaseConfigured` checks that both values exist and are not the placeholder strings from `.env.example`.
- If configured, `createClient(...)` creates the `supabase` client; otherwise `supabase` is `null` and `App.tsx` displays a warning banner instead of crashing.

### C. Data Fetching & Realtime Sync (`src/App.tsx`)
- **`fetchAll()`**: Uses `Promise.all` to query all 5 shared tables in parallel:
  - `sos_requests` (ordered by `created_at` descending)
  - `citizen_reports` (ordered by `created_at` descending)
  - `advisories` (ordered by `created_at` descending)
  - `shelters` (ordered by `updated_at` descending)
  - `relief_funds` (ordered by `created_at` descending)
- **Realtime Subscription**: A `useEffect` hook subscribes to `postgres_changes` (`event: '*'`) on all 5 tables via `supabase.channel('argos-realtime')`. Any insert or update from the mobile app or another browser tab triggers `fetchAll()` to keep the dashboard in sync.

---

## 4. Module & Function Reference

### 1. `MapPanel` (`src/components/MapPanel.tsx`)
- Initializes a Leaflet map (`L.map`) with OpenStreetMap tiles on mount and cleans it up on unmount.
- Whenever `markers` changes, clears the `L.LayerGroup`, plots `L.circleMarker` for each item with finite `lat`/`lng`, attaches a popup (`title` + `subtitle`), and calls `map.fitBounds(...)`.

### 2. `SosModule` (`src/components/SosModule.tsx`)
- **Map**: Filters `sosRequests` with non-null `lat`/`lng` and colours markers by status (`new`: `#a40101`, `dispatched`: `#df6e2d`, `resolved`: `#287c78`).
- **`handleSave(req, nextStatus)`**: Calls `onUpdateSos(req.id, nextStatus, draftTeam)` in `App.tsx`, which updates `status` and `assigned_team` in `sos_requests`.

### 3. `ReportsModule` (`src/components/ReportsModule.tsx`)
- Displays citizen reports with photo thumbnails (`photo_url`), `category`, `description`, GPS coordinates, and `upvotes`.
- **`handleStatusChange(id, status)`**: Calls `onUpdateStatus(id, status)` in `App.tsx`, which updates `status` (`open` | `in_progress` | `resolved`) in `citizen_reports`.

### 4. `AdvisoriesModule` (`src/components/AdvisoriesModule.tsx`)
- **`handleSubmit(e)`**: Validates `title`, `area`, `severity` (`info` | `warning` | `critical`), and `message`, then calls `onCreateAdvisory(...)` in `App.tsx` to insert into `advisories`.
- Renders the published advisories table below the form.

### 5. `SheltersModule` (`src/components/SheltersModule.tsx`)
- **Map**: Plots shelters with valid coordinates (`open`: `#287c78`, `full`: `#a40101`).
- **`handleSave(shelter, nextStatus)`**: Calls `onUpdateShelter(shelter.id, occupied, nextStatus)` in `App.tsx`, which updates `occupied`, `status`, and `updated_at` in `shelters`.

### 6. `FundsModule` (`src/components/FundsModule.tsx`)
- **Calculations**:
  - `totalDonations`: Sum of `amount` where `type === 'donation'`.
  - `totalExpenses`: Sum of `amount` where `type === 'expense'`.
  - `balance`: `totalDonations - totalExpenses`.
  - `expenseByCategory`: Groups `expense` transactions by `category` (preserving `Food`, `Medical`, `Shelter`, `Infrastructure`, `General`, etc.).
- **`handleSubmit(e)`**: Calls `onCreateTransaction(...)` in `App.tsx` to insert a new `donation` or `expense` into `relief_funds`.
