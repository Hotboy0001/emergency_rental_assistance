# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. On December 2, 2026, `master` remained at baseline `50bdbb2`, with the preserved Phase 2 changes and the Phase 3A sandbox account onboarding and session implementation in the working tree. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), openly browsable synthetic role demo portals, a bilingual SQLite draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Phase 3A summary

- Added `src/features/accounts/` (`config.ts`, `store.ts`, `session.ts`, `actions.ts`, `auth-views.tsx`) and protected server route `src/app/account/page.tsx` (`force-dynamic`).
- Connected `/register` and `/sign-in` (`AuthDemo` in `src/components/demo.tsx`) to server-backed synthetic presets (`avery-morgan`, `jordan-lee`, `taylor-chen`) and the six existing demo providers while preserving `useSyncExternalStore` hydration readiness.
- Added server-persisted simulated email/phone verification with harmless repeat confirmations, server-side `hb_account_session` cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production), session revocation, and sign-out requiring sign-in on `/account`, `/verify-email`, `/verify-phone`, and `/sessions`.
- Verified `pnpm lint`, `pnpm typecheck`, `pnpm test` (`16/16` unit tests), `pnpm build`, and `pnpm test:e2e` (`10/10` Chromium tests using isolated `.housingbridge/e2e-drafts.sqlite`).

## Next assignment

1. Preserve the Phase 2 checkpoint (and optionally Phase 3A after independent review) as separate, owner-authorized Git commits.
2. Phase 3A lifecycle corrections are independently verified. See [Progress](PROGRESS.md) for results. No further corrections are open for this milestone.
3. For subsequent Phase 3 milestones (only when authorized):
   - Keep `hb_account_session` separate unless an explicit user-initiated draft-claim workflow is specified.
   - Implement server-side role authorization for operational portal actions when moving beyond openly browsable demo portals.
   - Plan authorized external OAuth/Login.gov, password/recovery (if applicable), hosted identity proofing, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
