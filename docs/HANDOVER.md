# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` holds unpushed checkpoints `19e3ee9` (Phase 2), `c26eebc` (Phase 3A), and `d956afa` (Phase 3B) above baseline `50bdbb2`, with **Phase 3C — Protected sandbox workspaces** recorded in the local checkpoint following `d956afa`. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys, role-protected `/workspace/applicant` and `/workspace/landlord` routes with reversible SQLite workspace state, openly browsable synthetic role demo portals, a bilingual SQLite draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Phase 3C summary

- **Protected role workspaces & boundaries**: Enabled `experimental.authInterrupts` in `next.config.ts`, added `requireSandboxRole` in `src/features/accounts/session.ts`, custom HTTP `403` `Access denied` UI in `src/app/workspace/forbidden.tsx`, dynamic `/workspace/applicant`, `/workspace/landlord`, and `/workspace` routes backed by shared `ProtectedWorkspaceView` (`src/features/accounts/workspace-views.tsx`), and direct role links from `/account` and signed-in `/sign-in`/`/register` cards while keeping existing public demo portals open.
- **Reversible per-account action & SQLite isolation**: Added `account_workspace_state` SQLite table, `getWorkspaceState`, and idempotent transactional `setWorkspaceTour` (`src/features/accounts/store.ts`) invoked by `toggleApplicantWorkspaceTour` and `toggleLandlordWorkspaceTour` (`src/features/accounts/actions.ts`), saving the explicit `completed` state named by the clicked button while enforcing server session lookup, expected role, stale `sessionId` binding protection, per-account state isolation across accounts sharing a role, and strict separation from `hb_draft_session`.
- **Verification**: Initial post-edit runs passed `pnpm lint`, `pnpm typecheck`, `pnpm test` (`19/19`), `pnpm build`, and `pnpm test:e2e` (`12/12`); after the closeout fix for idempotent two-tab saves, post-edit runs passed `pnpm lint`, `pnpm typecheck`, `pnpm test` (`19/19` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic `/account` and `/workspace/**`), and the filtered Chromium workspace test (`pnpm exec playwright test -g "protected applicant and landlord workspaces"`, `1/1` in `1.4m` from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`).

## Next assignment

1. **Next planned milestone**. Begin Phase 4 with a small synthetic applicant profile workflow when authorized. Phase 3C provides the protected workspace. See [Progress](PROGRESS.md) for its verified baseline.
2. **Subsequent Phase 3+ milestones (only when authorized)**:
   - Keep `hb_account_session` separate from `hb_draft_session` unless an explicit user-initiated draft-claim workflow is specified.
   - Implement server-side role authorization for operational portal actions when moving beyond openly browsable demo portals.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
