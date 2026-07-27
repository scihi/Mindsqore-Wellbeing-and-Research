# Portal Foundation, Identity, and Authorization Architecture
**Milestone 1 Acceptance Report**

## Executive Summary
This milestone successfully establishes the core architectural boundary for the Mind Sqore Research Platform, replacing the monolithic identity model with a robust, context-aware Portal Architecture. All existing Client data and functionality remain preserved.

## Acceptance Criteria Verification

### 1. Identify and Authorization Architecture
* **Contextual Access**: Extended the `User` model to support multi-context memberships (`PortalContext` array) representing `client`, `research`, and `control` boundaries.
* **Portal Selector**: Implemented `PortalSelector` component allowing multi-context users to safely switch views without session disruption.
* **Research Identities**: Created `researcherProfile` nested inside the `User` record to track organization, intended use, and TOS acceptance independently of the Client profile.

### 2. Workspace and Project Entities
* **Workspace Isolation**: Defined `ResearchWorkspace`, `ResearchProject`, and `WorkspaceMembership` types ensuring future battery data, response collection, and norms will be properly isolated by workspace boundaries rather than global access.
* **Foundation Shell**: Created `ResearchHub` providing the minimal dashboard shell for workspaces and projects, allowing structural navigation without premature feature development (e.g., surveys).

### 3. Migrations and Backfill
* **Migration Engine**: Developed `src/services/migrationEngine.ts` to execute safely upon bootstrap.
* **Backfill Rules**:
  * All legacy clients lacking explicit `portals` receive a `'client'` access token automatically.
  * All legacy `administrator` accounts receive `'control'` access automatically.
* **Integrity Guarantee**: The app's `App.tsx` mounts the Engine and preserves existing `id`, `username`, and relational links (like `BatterySession` ownership) without disruption.

### 4. Researcher Onboarding
* **Client Upgrade Path**: Configured the "Become a Researcher" feature to prompt existing users for an Organization and intended use, effectively injecting the `'research'` token into their context without destructive account resets.

## Next Steps for Future Milestones
With identity and isolated workspaces now implemented:
- **Milestone 2** will focus on Research Battery construction and Survey Builders strictly constrained to `Workspace` boundaries.
