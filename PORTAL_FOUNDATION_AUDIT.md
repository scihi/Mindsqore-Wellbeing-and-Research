# Mind Sqore Portal Foundation Audit

## Current Identity and Authorization Architecture

- **User Model**: Defined in `src/types.ts` as a flat object (`User`), having a single `role: string` property (typically `'client'` or `'administrator'`).
- **Identity Persistence**: Passed as state `currentUser` inside `App.tsx` and propagated down. Authentication data and registered users are persisted via local storage (`ms_registered_users`).
- **Authorization Enforcement**: Implicit through route visibility. The `AdminPanel` uses the hardcoded check for the `administrator` role. Client views do not have explicit RBAC checking; access depends heavily on client ID (`userId` or `guestSessionId`).
- **Global Data Ownership**: Most entities like `TestBattery`, `Questionnaire`, and `NormDefinition` are globally accessible to admins. Clients own entities like `BatterySession`, `SessionResult`, `MindSession`, and `SavedJournalEntry` through the `userId` field. No workspace or scope isolation currently exists.

## Routing Architecture
- **Route Manager**: Custom state-based router (`currentView` in `App.tsx`). Navigation is handled by `setCurrentView` and `navigateTo` via `NavigationContext.tsx`.
- **View States**: Includes client views (`hub`, `client_dashboard`, `mind_space`, `assessment`, etc.), battery views, and admin views (`admin`, `battery_builder`, etc.).

## Identified Gaps for Researcher Workspace Integration
- A single string `role` cannot support a user acting as both a Client and a Researcher.
- There are no explicit boundaries for "Portals". A user just logs in, and the UI conditionally renders buttons.
- No structure exists for "Workspace" or "Project". All assets are either globally owned (Platform) or individually owned (Client).
- Missing server-like authorization middleware for data fetches; all components currently filter from an injected context or prop array directly, meaning a role change on the client could expose unauthorized arrays.
- There's no formalized RBAC or Policy Enforcement Point beyond UI switches.

## Path Forward for Milestone 1
1. Refactor `User` to include multi-context role assignments (e.g. `roles: string[]` or a `memberships` array).
2. Introduce explicit contexts: `Mind Sqore Client`, `Mind Sqore Research`, `Mind Sqore Control`.
3. Introduce Workspace and Project models to serve as isolation scopes.
4. Add a Portal Switcher/Selector experience for multi-context users.
5. Create explicit route checks via a structured authorization policy engine before a view renders or data filters.
6. Enable an onboarding path to attach "Researcher" capabilities to existing Client accounts without data loss.

