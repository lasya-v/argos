1. UPDATE.md
ARGOS — Documentation Update Record
Summary
The ARGOS Government Web documentation has been revised to align the website with the existing mobile application.
Changes
1. Authentication Removed
The website no longer requires authentication.

The dashboard loads directly when the website is opened.

Mobile authentication remains unchanged.
2. Mobile-First Integration Reference
The website documentation is now based on the existing mobile functionality.

The website must use the existing shared database structure.

No changes should be made to the mobile application.
3. Database Alignment
The documentation now uses the five existing tables:

- sos_requests
- citizen_reports
- advisories
- shelters
- relief_funds

4. Status Alignment
The existing database statuses are preserved.
Module Status values
SOS new, dispatched, resolved
Reports open, in_progress, resolved
Advisories info, warning, critical
Shelters open, full
Funds donation, expense

2. Security Improvements

- Local environment files must be ignored.
- Credentials must never be hardcoded.
- Service-role keys must never be exposed to frontend code.
- .env.example must contain placeholders only.
- RLS limitations must be addressed before production deployment.

6. Repository Scope
All website implementation work belongs inside:
argos_web/

The mobile application remains untouched.
Security Warning
Removing website authentication does not automatically make the application secure.

The current SQL schema disables RLS on the five core tables. The website therefore must not be deployed for real government operations until an appropriate security boundary and database policies are established.
