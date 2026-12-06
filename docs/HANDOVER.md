# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` holds unpushed checkpoints `19e3ee9` (Phase 2), `c26eebc` (Phase 3A), `d956afa` (Phase 3B), and `eb6edf7` (Phase 3C) above baseline `50bdbb2`, with **Phase 4A — Protected applicant profile** recorded in the local checkpoint following `eb6edf7`. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys, role-protected `/workspace/applicant`, `/workspace/applicant/profile`, and `/workspace/landlord` routes, openly browsable synthetic role demo portals, a bilingual SQLite draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Phase 4A summary

- **Protected editable synthetic profile**: Added `/workspace/applicant/profile` (`src/app/workspace/applicant/profile/page.tsx`, `src/features/accounts/applicant-profile-view.tsx`) linked from `/workspace/applicant` (`src/features/accounts/workspace-views.tsx`). Reuses `requireSandboxRole("applicant")` on reads and enforces `role === "applicant"` + active `sessionId` binding on `saveApplicantProfile` (`src/features/accounts/actions.ts`, HTTP `403` `Access denied` for landlords, `/sign-in?reason=signin-required` for signed-out visitors, `?notice=stale-session` on stale forms).
- **Per-account SQLite presets, revision checks, & 60% server weights**: Added `applicant_profiles` SQLite persistence (including automatic `revision` column migration preserving pre-existing rows), `getApplicantProfile`, transactional revision-checked `saveApplicantProfile` (`src/features/accounts/store.ts`), and `calculateApplicantProfileProgress` (`src/features/accounts/config.ts`) scoring account creation (`10%`), email (`10%`), phone (`10%`), personal preset (`15%`), location preset (`10%`), and profile setup preset (`5%`) up to `60%` max while displaying identity verification (`40%`) strictly as separate future steps. Stale form revisions reject with `?notice=conflict` inside `BEGIN IMMEDIATE` without overwriting newer two-tab saves. Updated `/privacy` (`src/components/public-page.tsx`) and left `/applicant/my-profile`, `/eligibility`, and `hb_draft_session` drafts separate.
- **Verification**: Initial Phase 4A checks passed `pnpm lint`, `pnpm typecheck`, `pnpm test` (`21/21`), `pnpm build`, and 4/4 affected Chromium tests; after adding server-managed profile revisions, post-edit runs passed `pnpm lint`, `pnpm typecheck`, `pnpm test` (`22/22` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic `/account` and `/workspace/**`), and the focused applicant-profile Chromium test (`pnpm exec playwright test -g "protected applicant profile"`, `1/1` in `1.6m` from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`).

## Next assignment

1. **Phase 4B**. Add a protected, simulated identity verification flow for enrolled sandbox applicants, using synthetic scenarios only. See [Progress](PROGRESS.md) for the verified Phase 4A baseline.
2. **Subsequent Phase 3+ milestones (only when authorized)**:
   - Keep `hb_account_session` separate from `hb_draft_session` unless an explicit user-initiated draft-claim workflow is specified.
   - Implement server-side role authorization for operational portal actions when moving beyond openly browsable demo portals.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
