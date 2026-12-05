1. PRD.md
Product Requirements Document
ARGOS — Government Web Command Center
1. Project Overview
ARGOS is a disaster management and civic connectivity platform designed to strengthen communication between citizens and government authorities.

The platform consists of two separate applications:
- Mobile Application: Used by citizens to report problems, request emergency assistance, view advisories, find shelters and access relief information.
- Web Application: Used by government authorities to monitor emergency requests, manage reports, publish advisories, manage shelters and monitor relief funds.
The website must be designed according to the functionality and database structure already present in the mobile application.
2. Project Scope
This documentation covers only the Government & Authorities Web Application.

The mobile application is an existing project and must remain unchanged.

The website must integrate with the existing Supabase backend and use the same database tables and field structures as the mobile application.
3. Authentication
The website will not contain an authentication system.
- No login page.
- No signup page.
- No password form.
- No authentication redirects.
When someone opens the website, the dashboard should load directly.

Important: This decision applies only to the website. Existing mobile authentication must remain unchanged.

The absence of website authentication has security implications. The current database schema has Row Level Security (RLS) disabled on its core tables. Therefore, the website must be treated as a prototype until a secure access boundary and appropriate database policies are implemented.
4. Existing Mobile Application Functionality
The website must understand and align with the following mobile application functionality.
Mobile section	Existing functionality
SOS	Emergency requests, GPS location, emergency categories, offline queue and SMS fallback
Feed	Citizen reports, images, descriptions, upvotes and advisories
Help	Emergency contacts, shelters, disaster guides and risk-map preview
Funds	Donations, expenses, remaining balance and spending categories

Other existing mobile features include:
- English, Kannada and Hindi language options.
- Light and dark themes.
- Supabase authentication.
- Offline shelter caching.
- Pending SOS queue.
- Trapped Mode with device siren and torch behaviour.
These are existing mobile features. They are not requests to recreate or modify the mobile application.
5. Website Modules
The website will contain five primary modules.
5.1 SOS & Dispatch
Purpose: Monitor emergency requests submitted through the mobile application.

Requirements:
- Display incoming SOS requests.
- Display emergency category.
- Display GPS coordinates.
- Display request creation time.
- Display request source.
- Display assigned rescue team.
- Display current status.
- Show emergency locations on a map.
- Allow available dispatch information to be updated.
SOS statuses:
- new
- dispatched
- resolved
SOS categories include:
- Trapped
- Medical
- Evacuation
- Food/Water
5.2 Civic Reports
Purpose: Display problems reported by citizens.

Requirements:
- Display citizen reports.
- Display descriptions and categories.
- Display uploaded photographs.
- Display upvotes.
- Display available GPS coordinates.
- Allow authorities to update report status.
- Persist status changes in Supabase.
Report statuses:
- open
- in_progress
- resolved
5.3 Advisories
Purpose: Allow government authorities to publish important information.

Requirements:
- Create advisories.
- Display published advisories.
- Specify affected areas.
- Specify severity.
- Persist advisories in Supabase.
Severity values:
- info
- warning
- critical
5.4 Shelters
Purpose: Monitor relief shelters and their availability.

Requirements:
- Display shelter name.
- Display location.
- Display capacity.
- Display current occupancy.
- Display shelter availability.
- Allow supported shelter information to be updated.
- Display shelter locations on a map.
Shelter statuses:
- open
- full
5.5 Relief Funds
Purpose: Provide transparency regarding donations and government expenditure.

Requirements:
- Display total donations received.
- Display total expenses.
- Calculate remaining balance.
- Display category-wise expenditure.
- Display recent transactions.
- Allow authorities to record donations and expenses.
Transaction types:
- donation
- expense
Categories used by the mobile application include:
- Food
- Medical
- Shelter
- Infrastructure
Other existing categories, such as General, must not be silently discarded.
6. Database Requirements
The website must use the existing database structure.
Table	Purpose
sos_requests	Emergency requests
citizen_reports	Citizen-submitted problems
advisories	Government announcements
shelters	Relief shelter information
relief_funds	Donations and expenses

Do not create duplicate tables for functionality that already exists.

Any proposed database modification must be coordinated with the mobile/backend team.
7. Non-Functional Requirements
- Responsive design.
- Simple and understandable interface.
- Reliable Supabase integration.
- Realtime updates where configured.
- Proper error handling.
- Loading and empty states.
- Secure environment configuration.
- No hardcoded credentials.
- No service-role keys in frontend code.
8. Out of Scope
- Modifying the mobile application.
- Changing mobile authentication.
- Rebuilding mobile functionality.
- Creating a separate database structure.
- Introducing incompatible status values.
- Implementing automatic SMS gateway ingestion without an actual backend integration.
9. Acceptance Criteria
1. Website opens directly into the dashboard.
2. No website authentication screens exist.
3. All five website modules align with the existing mobile database.
4. Website changes are reflected in the shared backend.
5. Mobile source remains untouched.
6. Realtime functionality works where configured.
7. Supabase credentials are not committed.
8. Database security limitations are documented.