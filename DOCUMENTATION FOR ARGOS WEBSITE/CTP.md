1. CTP.md
ARGOS — Context Transfer Protocol
1. Purpose
CTP stands for Context Transfer Protocol.

It allows different AI coding agents and developers to continue working on ARGOS without losing important project context.

Every agent must document what it has completed and what the next agent needs to do.
2. Required Information
Every handoff must include:

1. Agent/model name.
2. Date and time.
3. Task assigned.
4. Work completed.
5. Files created.
6. Files modified.
7. Tests performed.
8. Actual test results.
9. Remaining tasks.
10. Known issues.
11. Recommended next steps.
12. Rules

- Always append new handoff entries.
- Never delete previous entries.
- Never invent completed tasks.
- Never claim tests passed without running them.
- Never include passwords or credentials.
- Never include sensitive personal or emergency information.
- Never modify argos-mobile/ under this web workstream.
- Flag any shared database change for coordination.

4. Handoff Entries
Initially empty. Agents should append entries when actual development work begins.
