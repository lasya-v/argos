ARGOS — Technology Stack

1. Existing Web Technologies
Technology Purpose
Vite Development server and build tool
React 19 Frontend interface
TypeScript Type safety
Supabase JS Database and Realtime integration
Leaflet Map functionality
Lucide React Icons
Oxlint Code linting
Supabase PostgreSQL Shared database

The website should continue using its existing technology stack.

Do not migrate to Next.js or introduce Tailwind without an explicit decision.
2. Existing Mobile Technologies
The mobile application currently uses:

- Expo SDK 58.
- React Native 0.88.
- TypeScript.
- Supabase JS.
- AsyncStorage.
- NetInfo.
- Expo Location.
- Expo SMS.
- Expo AV.
- Expo Camera.
- Expo Image Picker.
These technologies are documented for integration understanding only.

3. Website Modules
The website interface includes:

- SOS & Dispatch.
- Civic Reports.
- Advisories.
- Shelters.
- Relief Funds.

4. Maps
Leaflet is used for map functionality.

OpenStreetMap can provide map tiles.

The website should display valid SOS and shelter coordinates.
5. Environment Variables
The web project should use:
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=

Create a local .env.local file containing the actual values.

Never expose:
SUPABASE_SERVICE_ROLE_KEY=

in frontend code.
6. UI Colour Palette
Element HEX
Text #171F28
Background #F4F6F8
Secondary #8BAFC4
Accent #287C78
Primary / Pre-crisis #14243E
Warning #DF6E2D
Critical #A40101
Crisis information #398BCB

1. Testing
Run the following commands inside argos_web/:
npm run lint
npm run build

Also verify:

- Dashboard loading.
- Database connectivity.
- Realtime updates.
- Map markers.
- Report status updates.
- Shelter updates.
- Relief-fund calculations.
- Environment variable configuration.
