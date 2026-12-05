ARGOS — Development Tool Usage

1. Repository Structure
The repository contains two separate application areas:

- argos-mobile/
- argos_web/
The current development work is restricted to argos_web/.

The mobile application must be treated as a reference implementation.
2. Development Tools
Tool Purpose
Git Version control
GitHub Repository management
Vite Web development and builds
TypeScript Type checking
Oxlint Linting
Browser DevTools Debugging
Supabase Dashboard Database inspection
Supabase SQL Editor SQL and schema inspection
Supabase Realtime Live database updates
Leaflet Mapping

AI coding agents may assist with implementation, documentation and debugging.

All generated code must be reviewed.
3. Development Workflow

1. Inspect the existing repository.
2. Inspect the existing mobile implementation when understanding functionality.
3. Inspect the shared Supabase schema.
4. Identify the relevant web module.
5. Implement changes only within the website scope.
6. Run linting.
7. Run the production build.
8. Inspect the Git diff.
9. Verify that mobile files have not changed.
10. Update the development journal.
11. Agent Coordination
Use:

- CTP.md for communication between coding agents.
- Development.log for chronological development history.
Every agent must clearly mention:
- Work completed.
- Files changed.
- Tests performed.
- Remaining issues.
- Next steps.
Never record unverified work as completed.

5. Security Rules

- Never paste actual Supabase credentials into AI prompts.
- Never commit .env.local.
- Never expose service-role keys.
- Never store credentials in source code.
- Never include credentials in logs.
- Review Git changes before pushing.
