# HousingBridge progress

## Checkout and active phase

On December 2, 2026, branch `master` remained at baseline `50bdbb2` with the preserved Phase 2 working-tree changes and the new Phase 3A sandbox account onboarding and session implementation in tracked and untracked working-tree files. [Handover](HANDOVER.md)

## Implemented in Phase 3A (working tree)

- **Server-backed synthetic accounts (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`)**: Added SQLite tables `sandbox_accounts` and `account_sessions` (using `HB_ACCOUNT_DB_PATH` or `HB_DRAFT_DB_PATH`, defaulting to `.housingbridge/drafts.sqlite`). Three clearly labelled synthetic presets (`avery-morgan` Applicant, `jordan-lee` Applicant, `taylor-chen` Landlord) and six demo providers (`Login.gov`, `Google`, `Microsoft`, `Facebook`, `X`, `Email and password`) are validated server-side; each enrolment creates a unique server-generated `acct-<uuid>` ID.
- **Registration & sign-in hydration and forms (`src/components/demo.tsx`, `src/features/accounts/actions.ts`, `src/features/accounts/auth-views.tsx`, `src/components/public-page.tsx`)**: Preserved `useSyncExternalStore` hydration gating on `Continue past demo check`, preserved the six synthetic provider demos, and wired `Create sample account` / `Continue with sample account` to the `enrollSandboxAccount` Server Action without collecting passwords, real contact details, or verification codes.
- **Simulated email & phone verification (`src/features/accounts/actions.ts`, `src/features/accounts/auth-views.tsx`)**: Added server-backed `confirmSampleEmail` and `confirmSamplePhone` actions with idempotent timestamps so repeat confirmations are harmless and send no messages.
- **Protected account page, revocable sessions, & cookie separation (`src/app/account/page.tsx`, `src/features/accounts/session.ts`, `src/app/(portals)/[role]/[[...section]]/page.tsx`)**: Added dynamic server-protected `/account` (plus server protection on `/verify-email`, `/verify-phone`, and `/sessions`), resolving account identity and role server-side from the separate `HttpOnly`, `SameSite=Lax` (and `Secure` in production) `hb_account_session` cookie (`24h` lifetime). Added `signOutAccount` and `revokeAccountSession`; after sign-out, opening or reloading `/account` redirects to `/sign-in?reason=signin-required`. Account sign-in/sign-out never claims, links, or alters `hb_draft_session`.
- **Privacy transparency (`src/components/public-page.tsx`)**: Updated `/privacy` to document `hb_account_session`, SQLite `sandbox_accounts`/`account_sessions`, 24-hour expiration, revocation on sign-out, and separation from `hb_draft_session`.

## Phase 3A validation evidence (Agent-reported, post-edit)

All checks ran after the final Phase 3A code and test edits, with Playwright running against a fresh Next.js dev server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 16 passed** in 8.82s, including 3 new tests in `tests/unit/accounts.test.ts` covering preset/provider validation, unique account IDs, idempotent verification, cross-account revocation rejection, expiry, and SQLite isolation from `draft_sessions`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack, 66 static/SSG paths plus dynamic `/[role]/[[...section]]` and dynamic `/account`).
- `pnpm test:e2e` (`playwright test`): passed (exit code 0; **10/10 Chromium tests passed in 3.9m**), verifying signed-out access denial on `/account`, `/verify-email`, `/verify-phone`, and `/sessions`, onboarding + simulated email/phone verification + harmless repeat confirmation, reload persistence, isolation between two independently enrolled browser contexts (`Avery J. Morgan` Applicant vs `Taylor R. Chen` Landlord), sign-out revocation, public discovery/eligibility, and preserved anonymous `hb_draft_session` drafts.

## Phase 3A independent review

Lint, non-incremental typecheck, 16 unit tests, the production build (66 generated static pages), and all 10 Chromium tests passed. Chromium used a fresh development server and isolated SQLite files for accounts and drafts. The suite covered the protected pages, verification, sign-out, separate browser contexts and preservation of the anonymous draft.

Two corrections remain. An independent browser check verified a sample account to 30%, signed out, and selected the same preset on Sign in. The flow created a new account ID and showed 10% onboarding. Make fresh demo enrolment explicit and keep existing-account re-entry deferred. Source review also found that contact-confirmation and sign-out forms act on the current cookie without checking which session rendered the form. Enrolment also replaces the cookie without retiring an active session. Bind account mutations to the rendered session and handle an existing session explicitly before starting another account.

### Phase 3A corrections (Agent-reported, post-edit)

- **Explicit fresh demo enrolment & active-session protection (`src/components/demo.tsx`, `src/features/accounts/auth-views.tsx`, `src/features/accounts/actions.ts`, `src/components/public-page.tsx`)**: Updated `/sign-in`, `/register`, `AuthDemo`, and `/privacy` to state explicitly that each signed-out enrolment creates a fresh sample account (`Start fresh sample account` / `Create fresh sample account`) even when reusing a preset, that returning to a previous account is deferred, and that reusing a preset or account ID never grants access to an existing account. Active sessions on `/sign-in` and `/register` keep the `/account` link and `Sign out` control while hiding fresh enrolment, and `enrollSandboxAccount` rejects silent session replacement on the server (`?reason=active-session`).
- **Session-bound account mutations (`src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/features/accounts/auth-views.tsx`, `src/app/account/page.tsx`)**: Bound `confirmSampleEmail`, `confirmSamplePhone`, `signOutAccount`, and `revokeAccountSession` to the `sessionId` that rendered the form, rejecting stale or malformed bindings (`?notice=stale-session`) without altering the current account, revoking its session, or clearing its cookie, while preserving `account_id` ownership checks on session revocation.
- **Post-edit validation results (verified December 4, 2026)**:
  - `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
  - `pnpm typecheck`: passed (exit code 0).
  - `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 16 passed** in `3.51s`, covering fresh enrolment after sign-out, independent same-preset enrolments, missing/malformed/mismatched session bindings, cross-account revocation rejection, expiry, and draft separation in `tests/unit/accounts.test.ts`).
  - `pnpm build` (`next build`): passed (exit code 0; `66` static/SSG paths plus dynamic `/[role]/[[...section]]` and `/account`).
  - `pnpm test:e2e` (`playwright test`): passed (exit code 0; **10/10 Chromium tests passed in `3.3m`** from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`, covering stale enrolment rejection, fresh enrolment after sign-out with the same preset, two-context same-preset isolation, stale verify/revoke/sign-out forms leaving the active session intact, and preserved `hb_draft_session` drafts).

Independent review on December 4, 2026 confirmed that the two lifecycle findings are resolved. Lint, non-incremental typecheck, all 16 unit tests, the production build (66 generated static pages), and all 10 Chromium tests passed. The fresh development-server run took 2.9 minutes with isolated account and draft SQLite files. It confirmed that an active session blocks fresh enrolment, same-preset enrolments remain separate, and stale account forms preserve the replacement account, its cookie, and the anonymous draft.

## Implemented in the working tree

- Phase 1 delivered public pages, simulated sign-in and identity, sample application tracking, role-based portals and canned support chat. Operational portal pages use synthetic fixtures or placeholders.
- Phase 2 added five fictional programmes across WA, UT, OH and AZ, homepage location search, state and county filtering, ZIP validation, availability badges, programme details and preliminary screening.
- The applicant workspace uses local SQLite, a browser sandbox session, US English and US Spanish messages, synthetic fields, progress, revision checks, simulated `HB-SIM-*` confirmation and session summaries on My applications and Application details.
- The correction code replaced query-key remounting with in-place directory URL updates, added blank-number validation and over-award-cap feedback, bound edits, submissions and resets to valid matching session and draft identities, changed route fallback handling so unknown portal routes return HTTP 404, and expanded the privacy copy.
- Phase 2C restored the floating bottom-right Support trigger across mobile (`375 × 812`), tablet (`768 × 1024`), and desktop (`>= 901 px`), reserving right-hand clearance on `main .container` and `footer .container` (`3.75rem` below `900 px` for the `44 × 44 px` trigger; `max(9.5rem, calc((100% - 1180px) / 2))` above `900 px` and `max(9.5rem, calc((100% - 760px) / 2))` for `.narrow`), `5.5rem` footer bottom padding, and `html { scroll-padding-bottom: 5.5rem }`.
- Phase 2C follow-up confirmed the cold `next dev` sign-in timeout was caused by clicking SSR-rendered `Continue past demo check` (`<button type="button">`) before `AuthDemo` client JS hydrated, and gated the button with React `useSyncExternalStore` hydration readiness (`disabled={!hydrated}`). It also added explicit visibility waits before measuring `County` and `Oakridge` bounding boxes under `<Suspense>` streaming.

## Validation evidence

### Prior independently verified results (Codex, prior to Phase 2C follow-up)

| Check | Before initial corrections | After initial Phase 2C edits |
| --- | --- | --- |
| ESLint and TypeScript | Both passed | Independent lint and non-incremental typecheck passed |
| Vitest | 12 tests passed | Independent review reproduced 13 passed in 3 files |
| Production build | Passed (69 generated pages) | Independent Next.js 16.4.6 build passed (69 generated pages) |
| Playwright Chromium | 5 of 6 passed | Passed 7/7 against production build on port 3102; fresh dev run failed 2/7 (`Google · Demo` timeout and null `County` box) and independent hit-testing found desktop Support overlap at 901, 1024, and 1280 widths |
| Local HTTP | Six primary routes returned 200; unknown portal showed fallback with HTTP 200 | Independent GET requests returned 200 on primary routes and 404 on `/agency/unknown-section` |

### Agent-reported results (Antigravity, Phase 2C follow-up final edits)

All commands below ran after the final code and test edits, with Playwright run from a fresh `.next/dev` server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; 3 test files, 13 passed).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack, 69 static/SSG paths + dynamic `/[role]/[[...section]]`).
- `pnpm test:e2e` (`playwright test`): passed (exit code 0; **9/9 Chromium tests passed in 3.0m** from a fresh development server), covering:
  - Cold-server sign-in smoke flow and delayed-JS hydration gate test (`Continue past demo check` -> `Google · Demo`).
  - Desktop `Support` clearance, focus unobscured (`elementFromPoint`), and click navigation at `901 × 800` homepage initial load (`Browse all sample programmes`), `1024 × 800` discovery while scrolling (`Check eligibility`), and `1280 × 800` Harbor details intermediate scroll (`Demo portals`).
  - Mobile (`375 × 812`) and tablet (`768 × 1024`) floating `Support` visibility at initial load, `County` and `Oakridge` clearance/usability, keyboard `Enter` + `Escape` + focus return, zero horizontal overflow, and bottom-of-page clearance across all 3 viewport classes.
  - Stale save/submit/reset forms across an agency switch, missing/malformed `sessionOwner` reset rejection, and valid reset.

Portable Playwright screenshots generated during `pnpm test:e2e`:
- `test-results/sandbox-floating-Support-t-36a11-ithout-obstructing-controls/mobile-find-assistance.png`
- `test-results/sandbox-floating-Support-t-36a11-ithout-obstructing-controls/mobile-program-details.png`
- `test-results/sandbox-desktop-floating-S-a0f11-at-901-1024-and-1280-widths/desktop-901-home.png`
- `test-results/sandbox-desktop-floating-S-a0f11-at-901-1024-and-1280-widths/desktop-1024-directory.png`
- `test-results/sandbox-desktop-floating-S-a0f11-at-901-1024-and-1280-widths/desktop-1280-footer.png`

### Independent verification of the Phase 2C follow-up

- `pnpm lint`, `pnpm typecheck --incremental false` and `pnpm test` passed. Vitest reported 13 tests across three files. `pnpm build` passed with 69 static pages generated.
- The unmodified `pnpm test:e2e` command passed all nine tests in 2.4 minutes on a fresh development server using the configured isolated SQLite database. The suite generated the five portable screenshots listed above.
- An additional browser check held delivery of 19 JavaScript requests. The server-rendered sign-in checkpoint stayed disabled while requests were held, then enabled and opened the demo account options after delivery resumed.
- Independent hit-testing found no Support overlap at the original 901, 1024 and 1280 px desktop widths. It checked the interactive homepage, directory and Harbor details controls at the Support button's height, including every eligibility link on the directory. It also checked the 900 px side of the breakpoint. The mobile directory and desktop footer screenshots showed clearance and visible keyboard focus.

## Remaining blockers and constraints

- **Phase 2C and Phase 3A independently verified**. Both Phase 2 and Phase 3A changes remain uncommitted in the working tree pending owner-authorized Git checkpoints.
- **Remaining Phase 3 work**: Official OAuth provider connections (including authorized Login.gov integration), password and account recovery flows (`/forgot-password`, `/recovery`, `/reset-password` remain static previews), role-enforced operational applicant/landlord/agency APIs beyond the openly browsable demo portals, hosted identity proofing callbacks, PostgreSQL/Prisma migration for multi-instance staging, and real notifications/payments. DevBridge remains suspended. [Roadmap](ROADMAP.md)
