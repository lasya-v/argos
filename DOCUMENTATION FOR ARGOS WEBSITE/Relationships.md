1. Database Relationships
3.1 sos_requests
Purpose: Store emergency requests.

Fields:
Field Description
id Unique identifier
category Emergency category
lat Latitude
lng Longitude
status Emergency status
source Request source
notes Additional information
assigned_team Assigned rescue team
created_at Creation timestamp

Allowed status values:

- new
- dispatched
- resolved
Allowed sources:
- app
- sms
3.2 citizen_reports
Purpose: Store citizen-submitted reports.
Field Description
id Unique identifier
category Report category
description Report description
photo_url Image URL
lat Latitude
lng Longitude
status Report status
upvotes Number of upvotes
created_at Creation timestamp

Allowed statuses:

- open
- in_progress
- resolved
3.3 advisories
Purpose: Store government announcements.
Field Description
id Unique identifier
title Advisory title
message Advisory content
severity Severity level
area Affected area
created_at Creation timestamp

Allowed severity values:

- info
- warning
- critical
3.4 shelters
Purpose: Store relief shelter information.
Field Description
id Unique identifier
name Shelter name
area Location/area
lat Latitude
lng Longitude
capacity Maximum capacity
occupied Current occupancy
status Shelter availability
updated_at Last updated timestamp

Allowed status values:

- open
- full
3.5 relief_funds
Purpose: Store financial transactions.
Field Description
id Unique identifier
type Transaction type
amount Transaction amount
category Transaction category
area Related area
description Transaction description
created_at Creation timestamp

Allowed transaction types:

- donation
- expense

4. Cross-Application Relationships
SOS
Mobile creates emergency requests.

Website monitors and updates dispatch information.
Reports
Mobile creates citizen reports.

Website reviews and updates report status.
Advisories
Website creates advisories.

Mobile displays them in the Feed.
Shelters
Website manages shelter records.

Mobile retrieves and caches shelter information.
Funds
Website records financial transactions.

Mobile displays financial summaries.
5. Database Relationship Diagram
The supplied schema defines five independent tables. It does not define foreign-key relationships between them.6. Important Integration Rules

- Never introduce new report statuses without coordinating with the mobile team.
- Never change existing database field names without agreement.
- Do not create duplicate tables.
- Do not modify mobile source.
- Do not assume that SMS fallback automatically inserts records into Supabase.
- Coordinate shared database migrations before deployment.
