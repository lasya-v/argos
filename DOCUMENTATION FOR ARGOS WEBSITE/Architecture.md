ARGOS — System Architecture

1. Overview
ARGOS uses two separate frontend applications connected to a shared Supabase backend.

- Mobile application: Citizen-facing.
- Web application: Government-facing.
- Supabase: Shared database and backend services.
The website must integrate with the existing mobile backend rather than creating a separate backend.

2. High-Level Architecture
                 CITIZENS
                    |
                    |
             ARGOS MOBILE APP
                    |
                    |
                    v
          SUPABASE BACKEND
                    |
          PostgreSQL Database
                    |
          Supabase Realtime
                    |
          -------------------
          |                 |
          v                 v
    MOBILE APPLICATION   WEB APPLICATION
                              |
                              |
                    GOVERNMENT DASHBOARD
                              |
             --------------------------------
             |       |       |       |      |
             v       v       v       v      v
            SOS    REPORTS ADVISORY SHELTER FUNDS

2. Website Architecture
The existing website uses:

- React
- Vite
- TypeScript
- Supabase JavaScript Client
- Leaflet
- Lucide React
Do not replace the existing framework without approval.

4. Backend Architecture
Supabase provides:

- PostgreSQL database.
- Realtime subscriptions.
- Storage for uploaded images.
- Backend API access.
The website communicates with Supabase through the Supabase JavaScript client.

5. Data Flow
SOS Flow
1. Citizen submits an SOS through the mobile application.
1. Mobile captures GPS coordinates.
1. Mobile submits the request to Supabase when online.
1. If submission cannot be completed, the mobile app can retain it in its local pending queue.
1. Once connectivity returns, queued requests can be synchronised.
1. The website receives the database record.
1. The website displays the request.
1. Authorities update dispatch information and status.
Important: The mobile SMS fallback opens a pre-filled SMS composer. This does not automatically mean that an SMS has been received and inserted into Supabase.
Citizen Report Flow
1. Citizen submits a report.
1. Mobile uploads an optional photograph.
1. The image is stored in Supabase Storage.
1. Report information is inserted into citizen_reports.
1. Website retrieves and displays the report.
1. Authority updates its status.
1. The updated status is available to the mobile application through the shared database.
Advisory Flow
1. Authority creates an advisory through the website.
1. Website inserts the advisory into Supabase.
1. Mobile Feed retrieves the advisory.
1. Realtime subscriptions can deliver updates.
Shelter Flow
1. Authority manages shelter information.
1. Website updates the shelters table.
1. Mobile Help retrieves shelter information.
1. Mobile application can cache shelter information locally.
1. Cached information remains available when the device is offline.
Relief Funds Flow
1. Authority records a donation or expense.
1. Website inserts the transaction into relief_funds.
1. Website calculates totals.
1. Mobile Funds retrieves the same transactions.
1. Both applications use the shared records.
1. Realtime Architecture
The website subscribes to changes in:

- sos_requests
- citizen_reports
- advisories
- shelters
- relief_funds
Realtime allows the website to reflect database changes without requiring constant manual refreshes.

Realtime is not an authentication or authorisation mechanism.
7. Security Architecture

- Use environment variables for configuration.
- Use only the Supabase publishable key in browser code.
- Never expose the service-role key.
- Enable appropriate RLS policies before production deployment.
- Validate database operations.
- Do not commit credentials.
- Keep local environment files ignored by Git.
Current limitation: The supplied SQL schema disables RLS on the five core tables. Since the website also has no authentication, it cannot provide per-official identity or permissions in its current design.
