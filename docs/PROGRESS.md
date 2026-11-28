# HousingBridge progress

## Phase 2

The applicant portal now has a persistent sample draft under **New application**, also linked from **My applications**. Two fictional agencies demonstrate different field rules. Applicants can save partial drafts, recover them after a reload or local server restart while the session remains valid, and switch the draft form between US English and US Spanish.

The server issues a browser-scoped sandbox session, checks it for each draft read and write, derives tenant and applicant ownership from it, validates the agency policy, and rejects stale writes. Only synthetic preset inputs are accepted. Phase 2 uses a local SQLite repository with a compound tenant and owner key. The planned PostgreSQL and Prisma deployment adapter remains pending.

Direct Node.js checks passed for agency rules, localization parity and fallback, file-backed readback after reopening the database, tenant and same-tenant owner isolation, stale revisions, and expired sessions. Vitest and Playwright coverage was added. The npm registry is still unreachable from this workspace, leaving framework lint, TypeScript, Vitest, Next.js build and Playwright verification pending.

## Phase 1

Public pages, profile and identity simulations, sample application tracking, responsive role-based portal navigation and support chat are implemented. Operational pages remain placeholders. Phase 1 in-memory simulation state resets when its view remounts. Direct Node.js checks passed for profile weighting and uniqueness across 67 route definitions.

## Remaining work

Run the full framework and browser checks in an environment with npm registry access. Prior to multi-instance staging, replace the SQLite adapter with PostgreSQL and Prisma, and verify the tenant boundary in database integration tests. Approved account authentication, coordinated support, formal identity proofing, benefit decisions and payments are later phases.