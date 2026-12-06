# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` holds unpushed checkpoints `19e3ee9` (Phase 2), `c26eebc` (Phase 3A), `d956afa` (Phase 3B), `eb6edf7` (Phase 3C), and `f4ebc32` (Phase 4A) above baseline `50bdbb2`, with **Phase 4B — Protected simulated identity verification** recorded in the local checkpoint following `f4ebc32`. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys, role-protected `/workspace/applicant`, `/workspace/applicant/profile`, `/workspace/applicant/identity`, and `/workspace/landlord` routes up to 100% synthetic profile completion, openly browsable synthetic role demo portals, a bilingual SQLite draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Phase 4B summary

- **Protected simulated identity verification**: Added `/workspace/applicant/identity` (`src/app/workspace/applicant/identity/page.tsx`, `src/features/accounts/applicant-identity-view.tsx`) linked from `/workspace/applicant/profile` and `/workspace/applicant`. Demonstrates `incomplete`, `verified`, `pending`, `unsuccessful`, and `manual-review` synthetic scenarios independently for document verification (`20%`) and identity ownership verification (`20%`) without uploads, cameras, biometrics, or hosted providers. Reuses `requireSandboxRole("applicant")` on reads and role/session/revision checks inside `saveApplicantIdentityVerification` (`src/features/accounts/actions.ts`, HTTP `403` `Access denied` for landlords, `/sign-in?reason=signin-required` when signed out, `?notice=stale-session` / `?notice=conflict` on stale tabs).
- **Per-account SQLite persistence & 100% completion scale**: Added `applicant_identity_verifications` SQLite table, `getApplicantIdentityVerification`, and transactional `saveApplicantIdentityVerification` (`src/features/accounts/store.ts`), and updated `calculateApplicantProfileProgress` (`src/features/accounts/config.ts`, `maxReachablePercent: 100`) so only `verified` adds `20%` per step. Updated `/privacy` (`src/components/public-page.tsx`) while keeping `/applicant/identity-verification`, `/eligibility`, and `hb_draft_session` drafts separate.
- **Verification**: Post-edit checks passed `pnpm lint`, `pnpm typecheck`, `pnpm test` (`23/23` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic `/account` and `/workspace/**`), and the 5 affected Chromium tests (`pnpm exec playwright test -g "all listed portal sections|sandbox account onboarding|protected applicant|protected simulated identity"`, `5/5` in `3.1m` from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`).

## Next assignment

1. **Phase 5A**. Build a small signed-in synthetic rental-assistance draft workflow scoped to the applicant account and fictional agency. Keep anonymous drafts separate. See [Progress](PROGRESS.md) for the verified Phase 4B baseline.
2. **Subsequent Phase 3+ milestones (only when authorized)**:
   - Keep `hb_account_session` separate from `hb_draft_session` unless an explicit user-initiated draft-claim workflow is specified.
   - Implement server-side role authorization for operational portal actions when moving beyond openly browsable demo portals.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
