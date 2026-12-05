# HousingBridge handover

## Starting point

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` now holds owner-authorized checkpoints `19e3ee9` (Phase 2) and `c26eebc` (Phase 3A) above baseline `50bdbb2` (unpushed), with Phase 3B (**Returning sandbox sign-in**) recorded in the next local checkpoint. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys for returning to an existing sample account, openly browsable synthetic role demo portals, a bilingual SQLite draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Checkpoints & Phase 3B summary

- **Git checkpoint `19e3ee9`**: Standalone Phase 2 discovery, preliminary eligibility, bilingual SQLite drafts, strict session/draft bindings, and layout/viewport fixes (verified before commit).
- **Git checkpoint `c26eebc`**: Phase 3A sandbox accounts, simulated email/phone verification, explicit fresh enrolment, and session-bound account mutations (verified before commit).
- **Phase 3B local checkpoint (following `c26eebc`)**:
  - Added `account_return_keys` in `src/features/accounts/store.ts` and `src/features/accounts/config.ts`, issuing server-generated single-use `HBRK-...` keys displayed once via React `useActionState` (`src/features/accounts/return-key-views.tsx`, `src/features/accounts/actions.ts`), stored only as SHA-256 digests (`key_hash`), never placed in URLs or logs, and revoking prior unused keys upon replacement.
  - Added `Return to an existing sample account` (`ReturnKeySignIn`) on `/sign-in` while keeping fresh demo enrolment clearly separate; valid return keys atomically consume `consumed_at` and start a fresh revocable `hb_account_session` restoring the same `acct-<uuid>` and verification state (`?notice=returned`), while invalid/revoked/used/account-ID inputs return `"Invalid or already-used sandbox return key."` and active sessions reject return-key replacement (`?reason=active-session`) without consuming the key.
  - Updated `/privacy` (`src/components/public-page.tsx`), unit coverage (`tests/unit/accounts.test.ts`), Playwright coverage (`tests/e2e/sandbox.spec.ts`), and validation docs (`docs/PROGRESS.md`).
  - Agent-reported validation after final code/test edits: `pnpm lint`, `pnpm typecheck`, `pnpm test` (`17/17` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic `/[role]/[[...section]]` & `/account`), and `pnpm test:e2e` (`11/11` Chromium tests in `5.2m` from fresh `.next/dev` on `.housingbridge/e2e-drafts.sqlite`).

## Next assignment

1. **Phase 3C role-based access**. Add a protected applicant workspace and a protected landlord workspace for synthetic accounts. Resolve role on the server for every protected page and action. Keep the public demo portals and anonymous drafts available. See [Progress](PROGRESS.md) for the verified Phase 3B baseline.
2. **Subsequent Phase 3+ milestones (only when authorized)**:
   - Keep `hb_account_session` separate from `hb_draft_session` unless an explicit user-initiated draft-claim workflow is specified.
   - Implement server-side role authorization for operational portal actions when moving beyond openly browsable demo portals.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
