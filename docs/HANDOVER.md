# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` holds unpushed checkpoints `19e3ee9` (Phase 2), `c26eebc` (Phase 3A), `d956afa` (Phase 3B), `eb6edf7` (Phase 3C), `f4ebc32` (Phase 4A), and `26684a4` (Phase 4B) above baseline `50bdbb2`. The local checkpoint following `26684a4` records **Phase 5A — Protected account draft workflow**. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys, role-protected `/workspace/applicant`, `/workspace/applicant/profile`, `/workspace/applicant/identity`, `/workspace/applicant/draft`, and `/workspace/landlord` routes (up to 100% synthetic profile completion plus account- & agency-scoped synthetic drafts), openly browsable synthetic role demo portals, a bilingual SQLite anonymous draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Phase 5A summary

- **Protected applicant draft workflow**: Added `/workspace/applicant/draft` (`src/app/workspace/applicant/draft/page.tsx`, `src/features/accounts/applicant-draft-view.tsx`) linked from `/workspace/applicant` (`src/features/accounts/workspace-views.tsx`). Allows signed-in applicants to pick a supported open fictional programme (`harbor`, `cedar`, `oakridge`; excluding `mesa` and `bayview`), edit sample household and rent details validated against agency policies (`src/features/drafts/config.ts`, `src/lib/programs.ts`), and resume exact progress (`id`, `agency`, `revision`) after signing out and returning with a sandbox return key.
- **Server-side tenant, agency, & revision boundaries**: Added `account_application_drafts` SQLite table and transactional `getApplicantAccountDraft`, `startApplicantAccountDraft`, `saveApplicantAccountDraft`, and `resetApplicantAccountDraft` (`src/features/accounts/store.ts`, `src/features/accounts/actions.ts`) enforcing `hb_account_session`, `role === "applicant"` (`forbidden()` HTTP `403` for landlords on reads and writes), active `sessionId` binding, `expectedDraftId` + `expectedAgency` scoping, and `expectedRevision` checks inside `BEGIN IMMEDIATE` (`?notice=conflict` on stale tabs). Updated `/privacy` (`src/components/public-page.tsx`) while keeping anonymous `hb_draft_session` drafts, public demos, and `/eligibility` separate. Submission, document uploads, and live agency connections stay deferred.
- **Verification (Agent-reported, post-edit)**: `pnpm lint`, `pnpm typecheck`, `pnpm test` (`24/24` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic `/account` and `/workspace/**`), and the 6 affected Chromium tests on isolated `.housingbridge/e2e-drafts.sqlite` (`pnpm exec playwright test -g "programme discovery|a sandbox draft survives|protected applicant|protected simulated identity" --timeout=180000 --reporter=list`, `6/6` in `5.0m`) all passed after the final code/test edits.

## Next assignment

1. **Phase 5B**. Add a protected review, declaration, and simulated submission flow for account-owned synthetic drafts. Keep anonymous drafts and live services separate. See [Progress](PROGRESS.md) for the verified Phase 5A baseline.
2. **Subsequent Phase 3+ milestones (only when authorized)**:
   - Decide whether a user-initiated anonymous-draft claim flow into `account_application_drafts` is wanted, or continue keeping `hb_account_session` and `hb_draft_session` permanently separate.
   - Implement server-side role authorization and applicant/landlord cross-party links for operational workflow states (e.g. landlord review/confirmation or synthetic submission) when moving beyond draft saving.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, document uploads, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
