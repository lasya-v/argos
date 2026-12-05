1. USER-FLOW.md
ARGOS — Government Website User Flow
1. Website Entry
1. User opens the ARGOS website.
1. Website loads directly.
1. Dashboard appears.
1. User can navigate between the five primary modules.
There is no login or signup process on the website.
1. Main Navigation
             OPEN ARGOS WEBSITE
                     |
                     v
               MAIN DASHBOARD
                     |
       --------------------------------
       |       |       |       |      |
       v       v       v       v      v
      SOS    REPORTS ADVISORY SHELTER FUNDS
       |       |       |       |      |
       v       v       v       v      v
    Dispatch Status Publish Manage Transactions

1. SOS & Dispatch Flow
1. Open SOS & Dispatch.
1. Retrieve incoming emergency requests.
1. Review emergency category.
1. Review GPS location.
1. Review request source.
1. Review current status.
1. Assign a rescue team using the available functionality.
1. Update the status to dispatched.
1. After the response is completed, update the status to resolved.
Current web functionality uses a fixed Alpha Rescue assignment action. A complete rescue-team management system is not defined by the supplied database schema.
1. Civic Reports Flow
1. Open Civic Reports.
1. View citizen-submitted reports.
1. Review description and category.
1. View photographs where available.
1. Review upvotes.
1. Review location.
1. Change status to open, in_progress or resolved.
1. Save the update to Supabase.
1. Advisories Flow
1. Open Advisories.
1. Enter advisory title.
1. Enter message.
1. Select severity.
1. Enter affected area.
1. Publish advisory.
1. Save to Supabase.
1. Shelters Flow
1. Open Shelters.
1. View available shelter records.
1. Review occupancy.
1. Review capacity.
1. Review location.
1. Update supported shelter information.
1. Save changes.
1. Relief Funds Flow
1. Open Relief Funds.
1. Review total received.
1. Review total spent.
1. Review remaining balance.
1. Review category-wise spending.
1. Review recent transactions.
1. Record a donation or expense.
1. Save the transaction.
1. Recalculate the dashboard totals.
1. Error Handling
The website should display appropriate messages when:

- Supabase is unavailable.
- Realtime disconnects.
- A database operation fails.
- No records are available.
- Coordinates are missing.
- An image cannot be loaded.
