# Backend Migration Report (Step 4B)
**Unified Shared Backend, Researcher Authentication, Demo Research Environment, and Database Migration for the Research Collection Pipeline**

## 1. Selected Backend/Database Architecture
- **Web Framework**: Express.js with TypeScript (`server.ts`)
- **Database Engine**: SQLite (via Node's native, highly optimized `node:sqlite` module, class `DatabaseSync`)
- **Why Selected**:
  - Extremely lightweight, self-contained, and native to the container environment (Node v22.23.0+).
  - Eliminates the risk of native C++ module compilation failures during deployments.
  - Fully supports relational constraints (foreign keys, uniqueness indices), ACID transactional compliance, and structured queries.
  - Eliminates authorization bypasses and frontend manipulation by processing all authentication, enrollment, screener evaluation, response persistence, and final submission gates on the server side.

## 2. Database Entities / Schema Design
The following tables are managed natively inside the relational SQLite database `mindscore.db`:
- `users`: Core participant, client, and researcher login identity table.
- `workspaces`: High-level Research Workspaces.
- `workspace_memberships`: Ties users to workspaces with specific roles (owner, researcher).
- `research_projects`: Projects nested inside workspaces.
- `project_memberships`: Explicit researcher/user access mapping for projects.
- `research_instruments`: Instrument definitions (drafts/config).
- `instrument_versions`: Immutable published versions of research instruments.
- `research_publications`: Active or draft study deployments referencing an exact published version of an instrument.
- `participant_sessions`: Individual participant study progress sessions, tracked from consent to submission.
- `participant_responses`: Incremental auto-saved question responses tied to participant sessions.
- `raw_submissions`: Immutable post-submission snapshot capturing final answers, protected by a unique index on `session_id` to enforce strict single-submission idempotency.
- `response_amendments`: Audit tables for logging corrections to raw answers without mutating original snapshots.
- `research_audit_events`: Workspace and system-wide activity logging for security reviews.

## 3. Reusable Backend Repository / Service Architecture
- All React component operations fetch and mutate states by calling dedicated, secure HTTP REST endpoints under `/api/research/*`.
- Bypasses traditional distributed local storage for all active research configurations.
- Implements centralized server-side authentication, eligibility routing, response persistence, and submission finalization.

---
*Progress updates and scenario executions will be appended below as they are completed.*
