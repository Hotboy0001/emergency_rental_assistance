# HousingBridge progress

## Liquid-glass shell and account entry

The account entry and shared navigation use selective glass styling with opaque fallbacks. Operational cards remain solid. Typecheck, lint, 59 unit tests and the production build passed locally. Safari and Firefox visual checks remain outstanding.

## Proofbench signed-result contract

Added a local synthetic signed-result endpoint to Proofbench and server-side verification in HousingBridge. HousingBridge now requires a valid, reference-bound signed result for local approval. The hosted staging fixture remains separate.

Type checking passed in both repositories. HousingBridge lint and 55 unit tests passed. A local Proofbench API test verified a signed created result and denial for the other tenant. No hosted deployment or real identity verification was performed.

## Dedicated account entry screens

Sign-in and sign-up now use a focused, centered layout with a clear account-mode switch, email-code form, and Google option. The screens retain resource context and the existing authentication actions.

## Homepage purpose

Added a responsive section explaining the directory’s purpose, the historical context of Treasury’s pandemic rental assistance, and the distinction between HousingBridge and funding providers. Typecheck, lint, and the three focused homepage Chromium tests passed locally.

## Homepage account and support routing

State selection and the rent, shelter, and affordable housing topics now open pilot account entry. Supported context is retained through sign-in and offered as a resource link on the account page. Counselor, disaster, and HousingBridge help topics open configured customer chat, with the customer-support section as a fallback.

Local verification covered type checking, lint, and the focused homepage Chromium tests at mobile and desktop widths. Live provider sign-in was not exercised in this change.

## Engineering baseline

Added credential-free GitHub CI, a liveness route, and a staging runbook. Local verification passed lint, type checking, all 50 unit tests, the production build, and three Chromium smoke tests. GitHub-hosted CI has yet to run. Supabase settings and migrations were unchanged.

## Homepage design refresh

The homepage now uses a text-led hero with a terracotta search button, numbered guidance, state abbreviations, and a more prominent emergency shelter link. It uses native scrolling and no longer mounts the decorative 3D scene. The state directory and pilot authentication continue to use their existing routes.

Codex verified lint, type checking, 50 unit tests, and the state search at 390 × 844 and 1280 × 800 in Chromium. The changes are local.

## Pilot authentication review

Updated pilot cookie refresh and private response handling. Proofbench decisions now use a writable Supabase client for refresh, enforce the configured origin, and check the reviewer account that rendered the form. OAuth callback errors return to sign-in with a generic message.

Codex verified 50 unit tests, lint, type-checking, and the production build. The refresh and logout tests use a mocked provider. Live Google sign-in, email codes, expired-session refresh, and Proofbench approval still need a staging pass.

## Applicant application details and progress

Extended the protected synthetic applicant profile with server-validated first name, last name, date of birth, phone number, residential state, and residential address fields. Values are stored account-scoped in SQLite with the existing optimistic revision guard and legacy-column migration. Personal details and address now contribute to the existing 100% server-calculated progress bar, and draft review shows a direct link back to incomplete applicant details. Proofbench remains the synthetic identity gate; no real identity data, uploads, or provider callbacks are used.

Codex independently passed lint, type-checking, production build, 44 unit tests, the protected applicant profile Chromium journey, and the Oakridge verification/submission Chromium journey. Live Vercel verification remains pending.

## Proofbench hosted staging sandbox

Added a fixture-only Proofbench flow to canonical Vercel staging. Applicants send a built-in sample identity check from their protected sandbox account. A separately authenticated and allowlisted pilot reviewer can approve or request a retake. The existing staging database stores only opaque identifiers and review state. The standalone camera/OCR demo remains local.

Codex verified lint, the production build, all 43 unit tests, and staging database grants and review transitions. Normal public database roles cannot read the review tables.

## Sandbox submission verification checklist

The protected draft review requires sample email verification and an explicit account-bound Proofbench approval. Oakridge County also requires sample phone verification. Harbor County and Cedar City treat it as optional. The submission action reads the latest Proofbench status and the store enforces the checks before writing a new receipt. Draft saves and existing receipts remain available. The local Proofbench dashboard now distinguishes approval, review without approval, and retake requests.

Codex independently passed lint, type-checking, the production build, all 43 unit tests, and six focused HousingBridge Chromium scenarios covering stale approval, optional phone, required phone, continued draft editing, and repeat submissions. Three focused Proofbench workspace scenarios passed, including explicit approval and tenant isolation. The broader Proofbench run found failures in two separate camera and unreadable-ID tests. The integration is local and synthetic.

## Staging account links restored

The Vercel Production settings for the staging project had `HB_PILOT_ENABLED=0`. Set it to `1`, saved the existing staging availability flag at project level, and redeployed the current source. Vercel marked the deployment ready and assigned the canonical [staging domain](https://housingbridge-staging.vercel.app/).

Codex verified both account links on the live homepage and directory at 390 × 844, opened the sign-in and sign-up pages, and redeemed a six-digit code from the approved test inbox. The code opened the protected account, and signing out returned to the sign-in page. All six local pilot auth tests passed.

## Header and hero refinement

Promoted Vercel deployment `dpl_HeyLe874VAwcBBhtySBet2RpK3dx` to the [main staging domain](https://housingbridge-staging.vercel.app/) using the existing staging environment settings. Vercel confirmed that the domain points to the new deployment. The preceding deployment was `dpl_6EPY7KYgaM3fAFaRh1gDG4RcaoH3`.

Kept the top navigation on one row with a keyboard-operable Menu on narrow screens. The homepage search now aligns the state label, select, and submit button in one bordered group. The hero shows the full photo inside a frame, with a separate caption row. The public palette uses `#25312C` ink with the existing display and body fonts.

Codex independently passed lint, type-checking, the production build, and both homepage motion tests. Local production Chromium verified the layout and Nebraska filter at 320 × 700, 390 × 844, 618 × 565, and 1280 × 800. Vercel marked the [updated protected preview](https://housingbridge-staging-4uhx697t2-hotboy.vercel.app/) ready. The preview URL timed out from the verification machine, so hosted rendering still needs a device check.

## Public frontend redesign

Made state search the primary action on the homepage, added a direct emergency shelter link, and simplified the help topics and 50-state directory into scannable rows. Reused the entrance photo. Installed the two requested design skills from pinned commits after reviewing their files.

Codex independently passed lint, type-checking, all 43 unit tests, and the production build. A local production Chromium check at 320, 390, and 1280 pixels verified reduced motion, state selection and the Nebraska provider link, all 50 directory entries, and keyboard navigation to housing counseling. Reviewed the mobile and desktop screenshots.

Vercel built the redesign and marked the [frontend preview](https://housingbridge-staging-lsvmryp6h-hotboy.vercel.app/) ready. Vercel sign-in protects this deployment. It uses the Preview environment for public UI testing. The canonical staging domain remains assigned to its previous deployment.

## Local Proofbench integration

Connected the protected HousingBridge applicant identity page to Proofbench’s sandbox invitation and status endpoints. Proofbench keeps the synthetic evidence and reviewer notes. HousingBridge reads only the check ID and status and does not use them to change eligibility or profile progress.

Codex independently verified the cross-app handoff in Chromium, including the signed-out guard, invitation exchange, status refresh, resume, and tenant isolation. Both Proofbench workspace tests passed after correcting an event handler for the optional ID-back sample button. HousingBridge lint, type-checking, all 43 unit tests, and the production build passed. The integration is configured for local testing only.

## Homepage motion

Added homepage-only Lenis wheel smoothing, GSAP photo parallax, and a lazy React Three Fiber house by the renter guide. Touch devices retain native scrolling and lightweight CSS parallax, and reduced motion disables the enhancements. Codex verified lint, type-checking, the production build, 43 unit tests, and two focused Chromium tests. A separate production Chromium check verified desktop wheel parallax, viewport-triggered WebGL, and cleanup on navigation to support and pilot sign-in.

## Frontend skill setup

Installed the five requested Vercel, GreenSock, and React Three Fiber skills in `.agents/skills/` and recorded their upstream commits in `skills-lock.json`. Updated `AGENTS.md` with public-only motion, cleanup, reduced-motion, and supply-chain rules. Verified all five skill entrypoints, type-checking, and lint.

## Help topics and customer support

Added eight homepage help topics and separate paths for HUD housing counseling, HousingBridge site support, and local 211 referrals. Codex verified the production build, targeted lint, and browser navigation at 390 and 1280 pixels. Live support messaging awaits an approved team inbox. [Crisp setup and two-seat free plan](https://help.crisp.chat/en/article/getting-started-with-the-free-plan-1rjhsh5/)

Added the configuration for a hosted Crisp chat link on the staging contact page. Verified targeted lint and the production build, and checked that a valid public Website ID renders the support link while an invalid ID keeps the existing fallback. The homepage loads no Crisp assets. Deployment, inbox delivery, the owner's notification, and the agent reply remain pending Crisp workspace sign-in.

## National directory and account screens

Added coverage for all 50 states using HUD’s official state links alongside the existing focused resources. Added a renter guide and homepage steps, scroll-driven photo parallax and decorative 3D motion, and separate passwordless sign-in and sign-up screens. Sign-in requests email codes for existing accounts, while sign-up can start enrolment. Both pages use Google’s official button artwork.

Codex verified lint, the production build including TypeScript, and 43 unit tests. Local production browser checks verified 50 unique state entries, filters, guide navigation, the Google image and email form, sign-in and sign-up links at 390 and 1280 pixels, and that the scroll effects stop under reduced motion. First-time account creation through the live provider remains to be tested on staging. The local preview uses `http://localhost:3108/`, the configured pilot origin.

## Public directory redesign

The public homepage and state directory now point renters to providers in Alaska, Arizona, Nebraska, Ohio, Utah, and Washington, with a link to 211 for other areas. The state selector uses only the selected state in the URL. The fictional catalog and its saved links now use `/demo-programmes`, accessible through **Product demo**. The main sign-in link opens the configured HousingBridge pilot. The owner verified that a six-digit email code completed sign-in on the prior live preview.

Codex verified lint, the production build including TypeScript, and 42 unit tests. The local production build displayed the correct state result and fit the homepage state cards at widths of 320, 390, and 1280 pixels. Codex also verified that the main sign-in link opens the pilot with Google and email code controls. The redesign is available locally at `http://127.0.0.1:3110/`.

Six focused browser checks passed across the initial run and rerun, including the public directory, fictional directory, and Support layout. The longer Cedar City sandbox journey timed out in development and reached the submitted receipt in production, then timed out waiting for the landlord-share confirmation. The full sandbox journey remains unverified in this pass.

## Staging sign-in provider setup

On December 18, Google accepted the staging OAuth setup, the approved Gmail account appeared under Test users, and the dedicated Supabase Auth endpoint redirected to Google. A Resend sending-only key was created. Supabase's SMTP settings did not persist on the first attempt, and the browser lost connectivity and requested reauthentication. The email templates still need to be switched to six-digit codes. Five focused tests passed, including rejection of disabled email-code requests. The Google-only deployment can use `HB_PILOT_EMAIL_ENABLED=0` until email delivery is verified.

Vercel promoted the Google-only deployment to the canonical staging host. The browser connection interrupted the final OAuth callback check. The staging firewall was not changed.

The owner saved the Resend SMTP credential. Codex verified both Supabase code templates after reload, updated the Email provider from eight to six digits after inspecting a test delivery, and verified that Resend delivered a new six-digit code from a direct Supabase request to the approved test inbox. Vercel promoted the staging build with email sign-in enabled (`dpl_6EPY7KYgaM3fAFaRh1gDG4RcaoH3`). The canonical `/pilot` URL timed out during browser and HTTP checks, so live code redemption remains pending.

Created a separate Free Plan `HousingBridge Staging Auth` project in `favour`. Configured and verified the canonical Vercel site URL and its exact `/pilot/callback` redirect. Added the dedicated Auth project URL and publishable key to Vercel's staging settings. The existing four pilot action tests passed. Supabase has Email enabled and Google disabled. The stock email template contains a sign-in link. This Free project requires custom SMTP or a Send Email hook before sending codes. A dedicated Google Cloud project was created for OAuth setup. Both live sign-in methods are pending provider configuration and browser verification.

An unpromoted Vercel build rendered both pilot sign-in controls behind the browser challenge and redirected signed-out visits to `/pilot/account` back to `/pilot`. The canonical staging domain still serves the synthetic demo deployment.

## December 17, 2026 Vercel staging

Created the private `housingbridge_staging` schema and independently checked that anonymous and authenticated API roles have no schema access and the staging login has no table access in `public`, `auth`, or `storage`. The staging adapter stores separate, bounded snapshots and uses PostgreSQL revision checks for competing writes. The scoped role connected using the official Supabase root certificate and verified TLS. Lint, typecheck, the optimized build, and all 41 unit tests passed. Local browser regression attempts against the remote pooler encountered timeouts.

Deployed the synthetic demo to [HousingBridge staging](https://housingbridge-staging.vercel.app/). Vercel published a project-only rule that challenges all request paths. Independent hosted browser verification on the promoted deployment showed the Vercel checkpoint before the home page. A synthetic Cedar City draft saved at revision 2 with two months and a $1,800 balance. Signing out and using a single-use return key in a fresh session reopened the identical draft with those saved values. The Google/email pilot is disabled on this staging project.

## December 17, 2026 online demo preview

The signed-in Cloudflare account showed no configured domain. Cloudflare Quick Tunnel registration timed out on two attempts, and direct requests to the tunnel API and Turnstile host also timed out from this machine. A public URL and live widget are pending. The separate local gate passed an independent production-origin smoke test with a mocked Turnstile provider. That test verified the gate on pages and assets, denial of unauthenticated writes, rejection of invalid tokens and mismatched host or action, fail-closed behavior on provider error, secure clearance cookies, and normal application access after simulated verification. The sign-in pilot was disabled during the check and the test used isolated SQLite paths.

## Checkout and active phase

On December 5, 2026, local `master` holds owner-authorized unpushed checkpoints ahead of baseline `50bdbb2`:

- `19e3ee9`: **Complete Phase 2 discovery, screening, drafts, and layout fixes**.
- `c26eebc`: **Implement Phase 3A sandbox accounts and session lifecycle**.
- `d956afa`: **Implement Phase 3B returning sandbox sign-in**.
- `eb6edf7`: **Implement Phase 3C protected sandbox workspaces**.
- `f4ebc32`: **Implement Phase 4A protected applicant profile**.
- `26684a4`: **Implement Phase 4B protected simulated identity verification**.
- `5016b5e`: **Implement Phase 5A account-owned application drafts**.
- `420542f`: **Implement Phase 5B simulated application submission**.
- `6ef9985`: **Implement Phase 5C sample document checklist and receipt snapshots**.
- `618baa0`: **Implement Phase 6A protected sandbox landlord requests**.
- `4d7beb3`: **Implement Phase 6B landlord request withdrawal and resend**.

The **mobile (`390 × 844`) and desktop (`1280 × 800`) usability pass** is independently verified and recorded in the local checkpoint following `4d7beb3`. No commits were pushed. [Handover](HANDOVER.md)

## Google and email-code sign-in pilot

Added a separately configured HousingBridge pilot account with Google OAuth, one-time email codes, and optional account-bound SMS verification through a Supabase phone factor. The pilot uses a server-managed cookie scoped to /pilot. Sample applicant and landlord accounts still use their existing sandbox sessions and SQLite database. [Pilot setup](PILOT_SIGN_IN.md)

Verified lint, typecheck, all 39 unit tests, and a production build. Chromium checked the pilot entry, signed-out redirects, and the Google PKCE handoff with a mocked provider destination, then passed two sample-flow tests with the pilot disabled. Live Google sign-in, email delivery, and SMS delivery are pending provider configuration.

The owner confirmed the existing Free-plan Supabase project for the pilot. The signup and returning-user email templates were saved with the one-time-code variable, and the exact local callback was added to the allowed redirects. The local pilot is running. Live code delivery and sign-in remain to be verified with a project-team email address. Google still requires OAuth credentials. Phone MFA stays disabled on Free.

## Synthetic demo readiness verification

Codex reviewed the pending demo changes and independently ran lint, non-incremental typecheck, all 35 unit tests, and a production build. Four focused Chromium tests passed against the production build with isolated SQLite databases. They cover the mobile and desktop applicant-to-landlord journey, actual clipboard copy and manual fallback, response visibility, the Cedar City handoff, role boundaries, and request withdrawal and resend.

The loopback preview started on port 3107 with separate synthetic account and draft databases under `.housingbridge/demo-preview`. The homepage, registration, and privacy routes returned HTTP 200. The [tester walkthrough](DEMO_WALKTHROUGH.md) records the preview link, sample inputs, expected results, automated check, and restart commands. The verified demo changes are recorded in the local checkpoint following `a7b76fe`.

On December 13, 2026, the receipt disclosure was corrected to describe optional synthetic landlord verification alongside the simulated-submission notice. The tester walkthrough now uses the $2,000–$3,500 income band, a compatible confirmation note, and the visible route from the receipt to the applicant workspace and back. Lint, non-incremental typecheck, and the production build passed. Both focused Chromium tests passed in 45.8 seconds against a separate production instance with isolated SQLite. The complete Cedar City journey ran at 390 × 844 and 1280 × 800. The second test rechecked programme handoff, draft preservation, and fallback.

The full Chromium suite passed on demo checkpoint `985baff`. Playwright ran all 21 browser tests in 5.4 minutes against the production build with a separate loopback server on port 3106 and fresh synthetic account and draft SQLite databases. The owner preview on port 3107 returned HTTP 200 during the run.

## Implemented in the mobile and desktop usability pass

- **Hydration-safe discovery/eligibility forms & allowlisted programme handoff (`src/lib/programs.ts`, `src/components/use-hydrated.ts`, `src/components/demo.tsx`, `src/components/eligibility-screener.tsx`, `src/components/program-discovery.tsx`, `src/components/program-details.tsx`, `src/components/public-page.tsx`, `src/app/(portals)/[role]/[[...section]]/page.tsx`, `src/features/accounts/auth-views.tsx`, `src/features/accounts/return-key-views.tsx`, `src/features/accounts/actions.ts`, `src/app/account/page.tsx`, `src/app/workspace/applicant/page.tsx`, `src/features/accounts/workspace-views.tsx`, `src/features/accounts/applicant-draft-view.tsx`)**: Extracted shared `useHydrated()` hook and gated interactive submit/filter controls on `/eligibility` and `/find-assistance` (`disabled={!hydrated}`) so early clicks before client hydration no longer fall back to a raw browser GET submit that strips `?program=` and form inputs. Added `getSupportedDraftProgramId()` (strictly allowlisting `"harbor" | "cedar" | "oakridge"` with `draftSupported === true`) and propagated `?program=` across `/program-details`, `/eligibility` (`"Create sample account to apply"` -> `/register?program=...`), `/register`, `/sign-in`, `enrollSandboxAccount`, `returnWithSandboxKey`, `/verify-email`, `/verify-phone`, `/account`, and `/workspace/applicant` (`Open protected draft workspace` -> `/workspace/applicant/draft?agency=...`). When an applicant has no draft yet, `#protected-draft-agency` preselects the supported programme (`cedar` from Cedar City; `harbor` default on direct visits or unsupported slugs); any existing saved or submitted draft is preserved untouched.
- **Account next-step hierarchy, non-contradictory draft guidance, & applicant-to-landlord handoff (`src/app/account/page.tsx`, `src/features/accounts/applicant-draft-view.tsx`, `src/features/accounts/workspace-views.tsx`, `src/features/accounts/copy-id-button.tsx`, `src/features/accounts/applicant-draft-receipt-view.tsx`, `src/features/accounts/landlord-requests-view.tsx`, `src/app/site.css`)**: Added a prominent `"Next step: Open your protected workspace"` card with the primary workspace action near the top of `/account` and demoted `"Sign out"` to secondary styling. Replaced stale Phase 5A copy in `applicant-draft-view.tsx` that previously claimed submission and documents were outside scope. Added `CopyIdButton` (`"Copy landlord ID"`) next to `landlord-account-id` on `/workspace/landlord`, fixed the truncated mobile placeholder in `applicant-draft-receipt-view.tsx` (`"Paste acct-... landlord ID"`), added top back-navigation buttons on `/workspace/landlord/requests` and `/workspace/landlord/requests/[requestId]`, promoted the applicant workspace's landlord response status to a colored `.badge` + synthetic note display, and increased `<summary>` tap height (`padding-block: .6rem; min-height: 44px`).

## Mobile & Desktop Usability Pass validation evidence (Agent-reported, post-closeout edit)

All checks below ran after the final closeout code and test edits, with `.next/dev` cleaned and `next-env.d.ts` restored (`git checkout -- next-env.d.ts`):

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (`tsc --noEmit`, exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 35 passed** in `5.76s`; includes `getSupportedDraftProgramId` allowlist coverage in `tests/unit/programs.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic routes).
- `pnpm exec playwright test -g "programme discovery|sandbox account onboarding|protected applicant draft saves|first-time user journey|programme handoff from Cedar City" --timeout=180000 --reporter=list` (fresh `.next/dev`, isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **5/5 passed in `3.8m`**), covering discovery/eligibility, onboarding, draft saves, the mobile (`390 × 844`) & desktop (`1280 × 800`) first-time user journey, and the new Cedar City programme handoff regression (`23.3s`) verifying `?program=cedar` from `/eligibility` & `/program-details` through `/register`, `/verify-email`, `/verify-phone`, `/account`, and `/workspace/applicant` to `#protected-draft-agency` (`value="cedar"` prior to any dropdown interaction), preservation of existing Cedar drafts when visiting Oakridge handoffs, and fallback to the normal `harbor` default on direct visits or unsupported slugs (`mesa`). (Remaining Playwright specs outside this filter were not run in this focused closeout run.)

## Mobile and desktop usability pass independent review

Lint, non-incremental typecheck, all 34 unit tests, the production build, and the focused first-time user Chromium test passed. The Chromium test exercised the Harbor County journey at 390 × 844 and 1280 × 800 against the production build with isolated SQLite. Reviewed the mobile eligibility and desktop account screenshots before and after. They show the new account creation option and the more prominent workspace link.

An independent mobile check started from Cedar City programme details, created a fresh sample applicant, completed email and phone verification, and opened the protected draft. The draft preselected Harbor County. Carry the selected programme from details or eligibility through registration and verification to the draft. Preserve any existing saved draft. Add a non-default programme assertion before manually selecting anything. The reported journey test also checks the visibility of the Copy landlord ID button, while the test reads the on-page ID directly for sharing.

## Usability pass independent closeout verification

Lint, non-incremental typecheck, all 35 unit tests, and the production build passed. Both focused Chromium tests passed in 34 seconds against the production build on port 3106 with fresh isolated SQLite files. The Cedar City test verified the eligibility link, full registration and verification from programme details, Cedar City preselection before any dropdown interaction, existing Cedar draft preservation through an Oakridge handoff, and the Harbor fallback for Mesa. The other test covered the complete first-time applicant-to-landlord journey at 390 × 844 and 1280 × 800. The next assignment is the synthetic demo readiness pass.

## Implemented in Phase 6B (`4d7beb3`)

- **Pending withdrawal, history-bound share/resend forms, & concurrent-safe migration (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/features/accounts/applicant-draft-receipt-view.tsx`)**: Added `"withdrawn"` to `landlordRequestStatuses` and added `withdrawn_at TEXT` to `landlord_verification_requests`, replacing the Phase 6A table-level `UNIQUE (applicant_account_id, draft_id)` constraint with partial unique index `idx_active_landlord_request_per_draft ON landlord_verification_requests (applicant_account_id, draft_id) WHERE status != 'withdrawn'`. In `openAccountStore`, `inspectLandlordRequestsSchema()` is rechecked **after** acquiring the `BEGIN IMMEDIATE` migration write lock (`PRAGMA foreign_keys = OFF` outside the transaction and `ON` in `finally`), and `CREATE UNIQUE INDEX IF NOT EXISTS idx_active_landlord_request_per_draft` runs inside that same transaction so concurrent opens never re-run a stale rebuild or overwrite existing `withdrawn_at` timestamps with `NULL`. Added `withdrawApplicantLandlordRequest` + `withdrawPendingLandlordRequest` (`POST` from `/workspace/applicant/draft/receipt`) checking active session, `applicant` role, active `sessionId`, applicant ownership, `draftId`, `agency`, `status === 'pending'`, and `revision === expectedRevision` inside `BEGIN IMMEDIATE`. Bound each share/resend form in `applicant-draft-receipt-view.tsx` and `shareSubmittedDraftWithLandlord` -> `shareDraftWithLandlord` via `expectedPreviousRequestId` and `expectedPreviousRevision`: initial shares must observe empty history (`""`, `0`), and resends must match the latest withdrawn request's `id` and `revision` inside `BEGIN IMMEDIATE`, rejecting stale initial shares after withdrawal or older resends after another withdrawal with `"revision-conflict"` (`?notice=share-conflict`) while leaving history and landlord access untouched.
- **Landlord access revocation, first-write-wins concurrency, & history/resend UI (`src/features/accounts/store.ts`, `src/features/accounts/applicant-draft-receipt-view.tsx`, `src/features/accounts/workspace-views.tsx`, `src/features/accounts/landlord-requests-view.tsx`, `src/components/public-page.tsx`)**: Excluded `status != 'withdrawn'` from `listLandlordVerificationRequests` and `getLandlordVerificationRequest` (`"forbidden"` -> HTTP `403` for the prior landlord after withdrawal). Updated `respondToLandlordRequest` inside `BEGIN IMMEDIATE` (`!current || current.status === "withdrawn"` -> `"forbidden"`, conditional `UPDATE ... WHERE ... AND status != 'withdrawn' AND revision = ?`) so withdrawal vs landlord response races resolve strictly first-valid-write-wins without mutating newer state or the immutable `account_application_drafts` receipt. Ordered `getApplicantLandlordRequest` `history` newest-first (`ORDER BY requested_at DESC, rowid DESC`), rendered `"Withdraw pending request"`, dynamic `"Share with sandbox landlord"` / `"Resend to sandbox landlord"` (`?notice=withdrawn`, `?notice=withdraw-conflict`, `?notice=share-conflict`, `?notice=resent`), and `"Landlord request history"` on `/workspace/applicant/draft/receipt`, updated `/workspace/applicant` status (`"Withdrawn (ready to resend)"`), added `withdrawn` badge metadata in `landlord-requests-view.tsx`, and updated `/privacy`.

## Phase 6B validation evidence (Agent-reported, post-closeout edit)

All checks below ran after the final Phase 6B closeout code and regression test edits, with `next-env.d.ts` restored cleanly (`git checkout -- next-env.d.ts`) and Playwright run from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (`tsc --noEmit`, exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 34 passed** in `5.81s`; `21/21` in `tests/unit/accounts.test.ts` including pending withdrawal, previous-landlord read/response rejection, history-bound share/resend validation rejecting stale original shares after withdrawal and older resends after another withdrawal without changing history or landlord access, resend to the same or a different landlord with a distinct request ID, both concurrency orders `[withdraw first, response rejected]` and `[response first, withdraw rejected]`, stale withdrawal rejection, newest-first request history, Phase 6A SQLite schema migration preserving existing rows, a `worker_threads` concurrent-open migration regression confirming schema recheck under `BEGIN IMMEDIATE` and preservation of `withdrawn_at` plus `idx_active_landlord_request_per_draft`, immutable submitted receipts, and separate `hb_draft_session` drafts).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/draft`, `/workspace/applicant/draft/receipt`, `/workspace/applicant/draft/review`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, `/workspace/landlord`, `/workspace/landlord/requests`, and `/workspace/landlord/requests/[requestId]`).
- `pnpm exec playwright test -g "protected sandbox landlord requests" --timeout=180000 --reporter=list` (focused Chromium run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **2/2 passed in `3.1m`** — Phase 6A test `1.5m` + Phase 6B test `1.0m`), verifying pending withdrawal, removal from Landlord 1's list and HTTP `403` denial on Landlord 1's prior detail URL, both race orders (Applicant withdraws first blocking late Landlord response -> HTTP `403`; Landlord 2 responds first blocking late withdraw -> `notice=withdraw-conflict`), submitting a stale original share after withdrawal (`notice=share-conflict` leaving `1 request(s)` and `0 total` for both landlords), explicit resend with a new request ID (`req2 !== req1`), duplicate resend conflict (`notice=already-shared`), withdrawing `req2` and submitting an older resend bound to `req1` (`notice=share-conflict` leaving `2 request(s)` and `0 total` for both landlords), final resend `req3` reaching `3 request(s)` (`req3 Confirmed`, `req2 Withdrawn`, `req1 Withdrawn`), workspace status (`"Withdrawn (ready to resend)"` then updated confirmation), immutable receipt text, `/privacy` disclosure, and intact anonymous `hb_draft_session` drafts. (Remaining Chromium tests outside `-g "protected sandbox landlord requests"` were not run in Phase 6B.)

## Phase 6B independent review

Lint, non-incremental typecheck, all 33 unit tests, the production build, and both focused landlord request Chromium tests passed. Chromium used isolated SQLite and took 2.5 minutes. The browser tests covered withdrawal, direct denial of the previously linked landlord, first-write-wins between withdrawal and response, and explicit resend to a different landlord.

A separate isolated store check reproduced a stale share reopening access. After withdrawing the first request, the original share inputs created a new pending request for the previous landlord. The form supplies only the session, draft, agency, and target, so the transaction cannot distinguish a stale share or resend from one opened against the current request history. Bind the form to the latest request identity and revision, or explicit empty history, and validate that binding inside the share transaction.

Source review also found that the migration reads the landlord request schema before acquiring the write lock. A second opener can retain the old schema decision and rebuild an already migrated table, copying NULL in place of existing withdrawal timestamps. Recheck the schema and install the partial unique index in the migration transaction.

## Phase 6B independent closeout verification

Lint, non-incremental typecheck, all 34 unit tests, and the production build passed. The new tests cover rejection of stale share and resend forms and preservation of withdrawal timestamps during concurrent SQLite opens. The focused Phase 6A Chromium test passed independently. The Phase 6B Chromium test was initially blocked by a full disk, then passed in 31.8 seconds against the production build with fresh isolated account and draft SQLite files after the owner freed space. The usability pass follows this checkpoint.

## Implemented in Phase 6A (`618baa0`)

- **Applicant-initiated landlord sharing & status display (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/features/accounts/applicant-draft-receipt-view.tsx`, `src/features/accounts/workspace-views.tsx`, `src/components/public-page.tsx`)**: Added separate SQLite table `landlord_verification_requests` keyed separately from immutable `account_application_drafts` submission receipts. Added `shareDraftWithLandlord` and `getApplicantLandlordRequest` plus `shareSubmittedDraftWithLandlord` Server Action allowing a signed-in applicant with a submitted receipt to share only minimal sample lease and arrears fields (`months`, `rentArrears`, `propertyPreset`, `applicantPreset`, `leaseDocumentTitle`, `confirmationCode`, `agency`) with one specific enrolled sandbox landlord account (`role === 'landlord'`). Enforces active `hb_account_session`, `applicant` role, active `sessionId`, `draftId`, `agency` programme scope, and `UNIQUE (applicant_account_id, draft_id)` duplicate-request protection inside `BEGIN IMMEDIATE`. Displays request status (`Pending landlord review`, `Confirmed by landlord`, `Discrepancy flagged by landlord`) and synthetic note on `/workspace/applicant/draft/receipt` and `/workspace/applicant`, updates `/privacy`, and keeps income band, household size, hardship reason, non-lease documents, receipts, and `hb_draft_session` anonymous drafts separate and immutable.
- **Protected landlord request list, detail view, & compatible transactional decisions (`src/app/workspace/landlord/requests/page.tsx`, `src/app/workspace/landlord/requests/[requestId]/page.tsx`, `src/app/workspace/landlord/requests/forbidden.tsx`, `src/features/accounts/landlord-requests-view.tsx`, `src/features/accounts/landlord-response-form.tsx`, `src/app/site.css`)**: Added `/workspace/landlord/requests` and `/workspace/landlord/requests/[requestId]` linked from `/workspace/landlord`. Added `listLandlordVerificationRequests`, `getLandlordVerificationRequest`, and transactional `respondToLandlordRequest` + `respondToLandlordVerificationRequest` enforcing active `landlord` role, active `sessionId`, exact `landlord_account_id` ownership (`forbidden()` HTTP `403`), linked `applicant_account_id`/`draft_id`/`agency` scope, compatible `(decision, notePreset)` validation (`isCompatibleLandlordDecisionNote` inside `BEGIN IMMEDIATE`, rejecting both mismatch directions without mutating saved state or revision), and `expectedRevision` checks against stale tabs. Added `LandlordResponseForm` client component filtering note options per selected decision (`none` `"No additional synthetic note"` allowed for either decision) and automatically resetting incompatible notes to `"none"` when the decision changes.

## Phase 6A validation evidence (Agent-reported, post-closeout edit)

All checks below ran after the final Phase 6A closeout code and regression test edits, with `next-env.d.ts` restored cleanly (`git checkout -- next-env.d.ts`) and Playwright run from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 31 passed** in `5.74s`; `18/18` in `tests/unit/accounts.test.ts` including compatible option helpers, both decision-note mismatch directions leaving saved state and revision intact, switching decisions with `"none"` and compatible notes, minimal landlord projection, duplicate-share rejection, cross-landlord isolation, stale revision checks, receipt immutability, and `hb_draft_session` separation).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/draft`, `/workspace/applicant/draft/receipt`, `/workspace/applicant/draft/review`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, `/workspace/landlord`, `/workspace/landlord/requests`, and `/workspace/landlord/requests/[requestId]`).
- `pnpm exec playwright test -g "protected sandbox landlord requests" --reporter=list` (focused Chromium run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **1/1 passed in `2.3m`**, `1.8m` test runtime), verifying invalid-landlord rejection, explicit applicant sharing, duplicate-share rejection, landlord minimal view hiding private income/reason/non-lease docs, compatible note filtering and automatic reset to `"none"` when switching between `Confirm lease & arrears details` and `Flag discrepancy`, saving `"none"` for discrepancy and switching back with a compatible note, stale-tab conflict rejection, second landlord (`landlord2`) isolation (`0 total` + HTTP `403`), applicant HTTP `403` on landlord routes, return-key sign-out/reopen showing `Confirmed by landlord` alongside an immutable receipt, `/privacy` disclosure, and intact anonymous `hb_draft_session` drafts. (Remaining Chromium tests outside `-g "protected sandbox landlord requests"` were not run in Phase 6A.)

## Phase 6A independent review (prior to closeout fix)

Lint, non-incremental typecheck, all 31 unit tests, the production build, and the focused Chromium landlord request test passed. The Chromium run used isolated SQLite and passed in 2.3 minutes. It covered explicit sharing, duplicate and stale responses, linked landlord isolation, applicant status, and receipt preservation.

The same note selector serves both decision buttons, and the store validates each field independently (see `src/features/accounts/landlord-requests-view.tsx` and `src/features/accounts/store.ts`). A decision can therefore be saved with a contradictory note, including when a change of decision reuses the previous note by default. Closeout requires compatible decision and note options in the UI and server validation that preserves the current request on rejection.

## Phase 6A independent closeout verification

Lint, non-incremental typecheck, all 31 unit tests, the production build (66 static/SSG paths), and the focused Chromium landlord request test (1/1 in 1.6 minutes using isolated SQLite) passed. The transaction tests confirmed that both mismatch directions preserve the saved response and revision. Chromium verified that switching decisions resets any incompatible note and saves a compatible response, while preserving linked-landlord isolation, stale-response protection, and the immutable applicant receipt. The owner authorized the local Phase 6A checkpoint on December 9, 2026.

## Phase 5C (`6ef9985`) — Implemented & verified

- **Supporting-document fixture catalogue & SQLite persistence (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/components/public-page.tsx`)**: Added an allowlisted catalogue (`sampleDraftDocumentCatalog`, `listSampleDraftDocuments`, `getSampleDraftDocument`) mapping built-in synthetic sample documents directly to each supported fictional programme's `requiredDocuments` (`harbor`, `cedar`, `oakridge`) with no file uploads or real documents. Added `sample_documents TEXT NOT NULL DEFAULT '[]'` and `submitted_documents_snapshot TEXT` to `account_application_drafts` (including `PRAGMA table_info` migrations) and `attachApplicantAccountDocument` / `removeApplicantAccountDocument` Server Actions enforcing account ownership, `applicant` role (`forbidden()` HTTP `403`), active `sessionId`, `draftId`, `agency`, cross-agency fixture allowlist, `revision` checks inside `BEGIN IMMEDIATE`, and submitted immutability (`already-submitted`). Keeps selection order via `normalizeSampleDraftDocuments`, keeps the checklist optional so existing drafts still submit to 100%, preserves pre-5C receipts, preserves `hb_draft_session` anonymous drafts, and updates `/privacy`.
- **Closeout snapshot & pre-snapshot migration (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/applicant-draft-summary.tsx`, `src/features/accounts/applicant-draft-view.tsx`)**: Inside `submitApplicantAccountDraft` (`BEGIN IMMEDIATE`), captures an ordered JSON snapshot (`submitted_documents_snapshot`: `[{ id, title, requirement }]`) from the attached sample document IDs at submission time. `resolveDisplaySampleDocuments` renders submitted summaries and receipts (`/workspace/applicant/draft` read-only view, `/workspace/applicant/draft/review`, `/workspace/applicant/draft/receipt`) strictly from `submittedDocuments`, while editable drafts resolve live entries from the current catalogue. On startup, `migrateSubmittedDocumentSnapshots` preserves pre-5C empty receipts (`[]`), recovers current-catalogue `title`/`requirement` labels in stored order for pre-snapshot Phase 5C submissions, marks missing/corrupted historical entries (`unrecoverable: true`), and reports unrecoverable details via `getDocumentMigrationReport()`.

## Phase 5C validation evidence (Agent-reported, post-closeout edit)

All checks below ran after the final Phase 5C closeout code and regression test edits, with `next-env.d.ts` clean and Playwright run from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 30 passed** in `5.52s`; `17/17` in `tests/unit/accounts.test.ts` including ordered submission snapshot preservation across catalogue renames/reordering/removals while editable drafts reflect the new catalogue, pre-5C empty receipt preservation, and pre-snapshot Phase 5C migration reporting unrecoverable entries).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/draft`, `/workspace/applicant/draft/receipt`, `/workspace/applicant/draft/review`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, and `/workspace/landlord`).
- `pnpm exec playwright test -g "protected applicant draft checklist" --reporter=list` (focused Chromium run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **1/1 passed in `1.4m`** (`53.7s` test runtime)), verifying attach/remove, reload persistence, two-tab stale-edit conflict, cross-account isolation, review/receipt display, post-submit immutability, return-key receipt reopen, and intact `hb_draft_session` drafts. *(The broader 8-test filtered Chromium batch passed earlier before the closeout snapshot edit: `8/8` in `8.1m` with `--timeout=180000`.)*

## Phase 5C independent review (prior to closeout fix)

Lint, non-incremental typecheck, all 28 unit tests, the production build, and the focused Chromium checklist test passed. The browser run used isolated SQLite and covered attachment persistence, account isolation, stale forms, and read-only submission. Antigravity separately reported eight affected Chromium tests passed.

Open closeout finding from source review: submission stores fixture IDs, and submitted receipts resolve them against the current catalogue. Removing or renaming a fixture or changing its catalogue order can change an existing receipt. Save the ordered display details at submission and verify receipt stability across catalogue changes before checkpointing.

## Phase 5C independent closeout verification

Lint, non-incremental typecheck, all 30 unit tests, the production build (66 static/SSG paths), and the focused Chromium checklist test (1/1 in 1.4 minutes with isolated SQLite) passed. The receipt snapshot regression verified exact titles, requirements, and order after catalogue edits and reopening SQLite. The migration test verified empty legacy receipts and recovery of available details. Original wording for legacy fixture IDs cannot be recovered once overwritten in the catalogue. The owner authorized the local Phase 5C checkpoint on December 8, 2026.

## Phase 5B (`420542f`) — Implemented & verified

- **Protected review, explicit sample declaration, & owner-only receipt routes (`src/app/workspace/applicant/draft/review/page.tsx`, `src/app/workspace/applicant/draft/receipt/page.tsx`, `src/app/workspace/applicant/draft/receipt/forbidden.tsx`, `src/features/accounts/applicant-draft-review-view.tsx`, `src/features/accounts/applicant-draft-receipt-view.tsx`, `src/features/accounts/applicant-draft-summary.tsx`, `src/features/accounts/applicant-draft-view.tsx`, `src/features/accounts/workspace-views.tsx`)**: Added `/workspace/applicant/draft/review` and `/workspace/applicant/draft/receipt` linked from `/workspace/applicant/draft` and `/workspace/applicant`. The review page displays draft checklist steps (`draftCompletion`), missing-field guidance, a read-only summary (`AccountDraftSummaryCard`), an explicit synthetic declaration checkbox (`I understand this is a synthetic prototype draft and not a real assistance application.`), and the `Submit sample application (Demo)` button. Once submitted, `/workspace/applicant/draft` and `/workspace/applicant/draft/receipt` show the read-only summary and owner-bound confirmation receipt (`confirmationCode`, `submittedAt`, `id`, `account.id`, scoped agency) reopenable after signing out and returning with a sandbox return key. Document uploads, landlord review, and live agency services stay deferred; `/privacy` (`src/components/public-page.tsx`) reflects simulated receipts while keeping `hb_draft_session` anonymous drafts separate.
- **Transactional submission validation, idempotent duplicate protection, & owner-only receipt guards (`src/features/accounts/store.ts`, `src/features/accounts/actions.ts`)**: Extended `account_application_drafts` with `declaration`, `status`, `confirmation_code`, and `submitted_at` (including `PRAGMA table_info` column migration for existing Phase 5A databases). Added `submitApplicantAccountDraft` inside one SQLite `BEGIN IMMEDIATE` transaction validating completeness (`isDraftComplete`, positive arrears, explicit declaration), agency policy (`parseExtendedDraft`), applicant ownership, role, active `sessionId`, and draft `revision` (`?notice=conflict` preserves newer edits; incomplete fields or unchecked declaration return `?notice=incomplete`). Repeated valid submissions from concurrent or replayed forms return the existing single submission (`alreadySubmitted: true`, single `HB-SIM-...` reference) without creating a second submission, and `saveApplicantAccountDraft`/`resetApplicantAccountDraft` lock submitted drafts as immutable. Added `getApplicantAccountReceipt` returning HTTP `403` `Access denied` (`forbidden()`) for landlords and non-owner applicant `?id=` requests.

## Phase 5B validation evidence (Agent-reported, post-edit)

All checks below ran after all Phase 5B code and test edits, with `next-env.d.ts` restored cleanly and Playwright run from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 26 passed** in `4.09s`, adding incomplete/missing-declaration/stale-revision submission rejection, duplicate-submission idempotency, submitted immutability, owner-only receipt guards + landlord/other-applicant denial, return-key receipt reopening, anonymous draft separation, and legacy `account_application_drafts` migration in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/draft`, `/workspace/applicant/draft/receipt`, `/workspace/applicant/draft/review`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, and `/workspace/landlord`).
- `pnpm exec playwright test -g "programme discovery|a sandbox draft survives|protected applicant|protected simulated identity" --timeout=180000 --reporter=list` (filtered Chromium run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **7/7 affected Chromium tests passed in `5.6m`**; individual test durations `14.5s`, `33.4s`, `1.1m`, `54.9s`, `40.2s`, `46.2s`, `49.0s`), verifying incomplete field & unchecked declaration rejections, two-tab stale submission conflict preserving newer edits, concurrent duplicate submission returning a single confirmation reference, read-only locking after submit, return-key sign-out and receipt reopen, cross-applicant `403` owner-only receipt protection (`jordan-lee` vs `avery-morgan`), landlord `403` on review GET, receipt GET, and stale submit POST, and intact anonymous `hb_draft_session` drafts. (The other browser tests outside the `-g` filter were not run.)

## Phase 5B independent review

Lint, non-incremental typecheck, all 26 unit tests, the production build, and the focused submission and receipt Chromium test passed. The isolated SQLite browser run verified that incomplete and stale forms are rejected, duplicate submissions preserve one receipt, a submitted draft stays read-only, and only the submitting applicant can reopen the receipt. The independent run covered the focused case. Antigravity separately reported the seven affected Chromium tests passed. Phase 5B is independently verified and recorded in the local checkpoint following `5016b5e`.

## Phase 5A (`5016b5e`) — Implemented & verified

- **Protected applicant draft route & workspace link (`src/app/workspace/applicant/draft/page.tsx`, `src/features/accounts/applicant-draft-view.tsx`, `src/features/accounts/workspace-views.tsx`)**: Added dynamic route `/workspace/applicant/draft` linked from `/workspace/applicant` (`Protected sample application draft` card with live status/progress and `Open protected draft workspace` link). Reuses `requireSandboxRole("applicant")` on reads, lists only supported open fictional programmes (`draftSupported: true` in `src/lib/programs.ts`: `harbor`, `cedar`, `oakridge`; excluding `mesa` waitlist and `bayview` closed), locks the chosen draft to the account and fictional agency, and reuses agency policies (`agencies` / `draftCompletion` / `draftMessages` in `src/features/drafts/`) to edit sample household and rent details (`months`, `reason`, `householdSize`, `incomeBand`, `rentArrears`, `applicantPreset`, `landlordPreset`). Submission, document uploads, and live agency integrations remain out of scope; public demo portals, `/eligibility`, and anonymous browser drafts (`hb_draft_session` at `/applicant/new-application`) remain open and separate.
- **Account- & agency-scoped SQLite persistence, role/session bindings, & two-tab revision locking (`src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/components/public-page.tsx`)**: Added `account_application_drafts` table keyed by `account_id`, plus `getApplicantAccountDraft`, `startApplicantAccountDraft`, transactional `saveApplicantAccountDraft`, and transactional `resetApplicantAccountDraft` enforcing `hb_account_session`, `role === "applicant"` (`forbidden()` HTTP `403` for landlords on both GET and POST), active `sessionId` binding, `expectedDraftId` + `expectedAgency` scope, `parseExtendedDraft` agency rule validation (with relative imports `../drafts/config` and `../../lib/programs` for Vitest compatibility), and `expectedRevision` checks inside `BEGIN IMMEDIATE` SQLite transactions (`?notice=conflict` preserves newer work). Documented `account_application_drafts` on `/privacy`.

## Phase 5A validation evidence (Agent-reported, post-edit)

All checks below ran after the final Phase 5A code and test edits, with `next-env.d.ts` clean and Playwright run against isolated `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 24 passed** in `4.88s`, adding SQLite account-draft rule enforcement, agency/account scoping, stale-session and two-tab revision conflict handling, return-key sign-out/resume, landlord denial, two-applicant isolation, and anonymous draft separation in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/draft`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, and `/workspace/landlord`).
- `pnpm exec playwright test -g "programme discovery|a sandbox draft survives|protected applicant|protected simulated identity" --timeout=180000 --reporter=list` (filtered Chromium run on isolated `.housingbridge/e2e-drafts.sqlite`, dev server warm across `.next/dev`): passed (exit code 0; **6/6 affected Chromium tests passed in `5.0m`**; individual test durations `11.0s`, `42.4s`, `53.2s`, `1.3m`, `47.0s`, `46.6s`). Earlier runs under the default 90s `test.slow()` cap passed Test 14 (`1.1m`) and Test 15 (`1.1m`–`1.2m` after increasing Test 15's timeout to `180_000`) while pre-existing multi-context Tests 12 and 13 hit 90s under slow `next dev` runs; re-running with `--timeout=180000` verified all 6 affected tests pass end-to-end. Verified programme rule filtering (`cedar` `maxMonths=3`, `lost-income` only; `mesa`/`bayview` excluded), two-tab conflict & recovery, sign-out & return-key resume to the exact draft/revision, `jordan-lee` vs `avery-morgan` isolation, HTTP `403` `Access denied` for landlords on GET & POST, stale same-role tab protection, separate `/eligibility`, `/privacy` disclosure, and intact `hb_draft_session` drafts. (The remaining 9 unrelated Playwright tests were outside this filtered run.)

## Phase 5A independent review

Lint, non-incremental typecheck, all 24 unit tests, the production build, and the six affected Chromium tests passed. Chromium used isolated account and draft SQLite files and took 6.4 minutes with the reported 180-second timeout setting. The run verified programme filtering, same-account return-key resume, two-tab revision rejection, landlord denials, applicant-account isolation, and preservation of anonymous drafts. The other nine browser tests were outside this targeted run. Phase 5A is independently verified and recorded in the local checkpoint following `26684a4`.

## Phase 4B (`26684a4`) — Implemented & verified

- **Protected simulated identity verification page & profile links (`src/app/workspace/applicant/identity/page.tsx`, `src/features/accounts/applicant-identity-view.tsx`, `src/features/accounts/applicant-profile-view.tsx`, `src/features/accounts/workspace-views.tsx`)**: Added dynamic route `/workspace/applicant/identity` linked directly from `/workspace/applicant/profile` (`Open simulated identity verification`, showing live verified weight out of `40%`) and `/workspace/applicant` (`Simulated identity verification`). Provides clearly labelled synthetic scenarios (`incomplete`, `verified`, `pending`, `unsuccessful`, `manual-review`) independently for `Identity document verification` (`20%` when verified) and `Identity ownership verification` (`20%` when verified), with no uploads, cameras, biometrics, real PII, or hosted providers. Preserves public `/applicant/identity-verification`, `/eligibility`, and anonymous drafts (`/applicant/new-application`).
- **Per-account SQLite persistence, guards, & 100% profile weighting (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/components/public-page.tsx`)**: Added `applicant_identity_verifications` SQLite table, `getApplicantIdentityVerification`, and transactional revision-checked `saveApplicantIdentityVerification` enforcing session lookup (`hb_account_session`), `applicant` role guard (`forbidden()` HTTP `403` for landlords), stale `sessionId` binding, and optimistic `revision` checks inside `BEGIN IMMEDIATE`. Updated `calculateApplicantProfileProgress` (`maxReachablePercent: 100`) so each identity step adds `20%` strictly when `"verified"` (all other outcomes contribute `0%`) and updated `/privacy` with `applicant_identity_verifications`.

## Phase 4B validation evidence (Agent-reported, post-edit)

All checks below ran after the final Phase 4B code and test edits, with Playwright run from a fresh `.next/dev` server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 23 passed** in `4.09s`, expanding weight/progression coverage up to `100%` and adding SQLite simulated-identity persistence, role/session/revision denial, pending/manual-review/unsuccessful 0% scoring, two-applicant isolation, return-key retention, and draft separation in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/identity`, `/workspace/applicant/profile`, and `/workspace/landlord`).
- `pnpm exec playwright test -g "all listed portal sections|sandbox account onboarding|protected applicant|protected simulated identity" --reporter=list` (filtered run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **5/5 affected Chromium tests passed in `3.1m`**), verifying signed-out redirect, open `/applicant/identity-verification` demo, persistent `Pending` / `Manual review` (`60%`, 0% identity), `Verified` + `Unsuccessful` (`80%`), both `Verified` (`100%` on identity, profile, and reload), two-context applicant isolation (`jordan-lee` vs `avery-morgan`), HTTP `403` `Access denied` for landlords on both read and POST save action, stale same-role session rejection, separate `/eligibility`, `/privacy` disclosure, and intact Harbor County drafts (`months=3`). (The remaining 9 unrelated Playwright tests were outside this filtered run.)

## Phase 4B independent review

Lint, non-incremental typecheck, all 23 unit tests, the production build, and all five affected Chromium tests passed. The fresh development browser run used isolated account and draft SQLite files and took 3.6 minutes. The tests confirmed saved synthetic outcomes across reload, 20 percentage points for each verified step, no points for other outcomes, landlord denials, per-account isolation, and preservation of the public demo, eligibility screen, and anonymous draft. The remaining nine Chromium tests were outside this targeted run. Phase 4B is independently verified and recorded in the local checkpoint following `f4ebc32`.

## Implemented in Phase 4A (`f4ebc32`)

- **Protected synthetic profile page & workspace link (`src/app/workspace/applicant/profile/page.tsx`, `src/features/accounts/applicant-profile-view.tsx`, `src/features/accounts/workspace-views.tsx`)**: Added dynamic route `/workspace/applicant/profile` linked from `/workspace/applicant` (`Edit synthetic applicant profile`, displaying the live server-calculated percentage of the 60% profile slice). Kept the public demo profile (`/applicant/my-profile`), preliminary eligibility (`/eligibility`), and anonymous drafts (`/applicant/new-application`) open and separate.
- **Role guard, per-account SQLite presets, & 60% weighted progress (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/components/public-page.tsx`)**: Reused `requireSandboxRole("applicant")` on reads and role/session guards inside `saveApplicantProfile` + transactional SQLite `saveApplicantProfile` (`applicant_profiles` table keyed by `account_id`), storing clearly labelled synthetic presets for personal information (`15%`), residential location (`10%`), and profile setup (`5%`) alongside account creation (`10%`), email verification (`10%`), and phone verification (`10%`) to calculate server completion up to `60%`. Displays `Identity document verification` (`20%`) and `Identity ownership verification` (`20%`) strictly as separate future steps, preserves stale `sessionId` binding protection, isolates each applicant account, and documents `applicant_profiles` on `/privacy`.

## Phase 4A validation evidence (Agent-reported, post-edit)

All checks below ran after the final Phase 4A code and test edits, with Playwright run from a fresh `.next/dev` server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 21 passed** in `2.93s`, adding weighted progress calculation assertions and SQLite profile persistence/revision/role-denial/stale-session/two-applicant-isolation/draft-isolation coverage in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/profile`, and `/workspace/landlord`).
- `pnpm exec playwright test -g "all listed portal sections|sandbox account onboarding|protected applicant" --reporter=list` (filtered run from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`): passed (exit code 0; **4/4 affected Chromium tests passed in `2.9m`**), verifying signed-out redirect, partial -> 60% completion -> revision + reload persistence, separate future identity steps, two-context applicant isolation (`avery-morgan` vs `jordan-lee`), HTTP `403` `Access denied` for landlords on both page read and save action, stale same-role session rejection, public demo `/applicant/my-profile`, separate `/eligibility`, `/privacy` disclosure, and intact anonymous `hb_draft_session` drafts (`months=3`). (The remaining 9 unrelated Playwright tests were outside this filtered run.)

## Phase 4A independent review

Lint, non-incremental typecheck, 21 unit tests, the production build, and all four affected Chromium tests passed. The browser run used isolated account and draft SQLite files. The profile test covered the 60% progress ceiling, reload persistence, landlord denials, applicant isolation, and the separate anonymous draft.

One correction remains. In two tabs of the same applicant session, saving personal information in the first tab and then saving only a location in the second erased the saved personal information. The second tab submitted an older snapshot of all three fields. Check a profile revision inside the save transaction so a stale form cannot overwrite newer work.

### Phase 4A closeout fix (Agent-reported, post-edit)

- **Server-managed profile revision & transactional conflict protection (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/features/accounts/actions.ts`, `src/features/accounts/applicant-profile-view.tsx`)**: Added a server-managed `revision` integer on `applicant_profiles` (migrating legacy tables without a `revision` column cleanly via `PRAGMA table_info` + `ALTER TABLE ... DEFAULT 1` to preserve existing rows), included `<input type="hidden" name="revision" value={String(profile.revision)} />` and `data-testid="applicant-profile-revision"` in the rendered form, and verified `expectedRevision === current.revision` strictly inside the `BEGIN IMMEDIATE` SQLite transaction alongside applicant role checks, `sessionId` binding, and intentional section clearing. Stale or malformed revisions roll back cleanly and redirect to `/workspace/applicant/profile?notice=conflict` with an alert banner preserving the latest saved profile so the user can refresh and retry.
- **Post-edit validation results (verified December 5, 2026)**:
  - `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
  - `pnpm typecheck`: passed (exit code 0).
  - `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 22 passed** in `3.29s`, updating profile tests for revision increments and conflict preservation and adding legacy `applicant_profiles` row migration coverage in `tests/unit/accounts.test.ts`).
  - `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, `/workspace/applicant/profile`, and `/workspace/landlord`).
  - `pnpm exec playwright test -g "protected applicant profile" --reporter=list`: passed (exit code 0; **1/1 focused applicant-profile Chromium test passed in `1.6m`** from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`, covering the two-tab concurrent save regression where Tab B at `v0` hits `?notice=conflict`, Tab A's `v1` personal info survives reload, and refreshing Tab B to `v1` and saving location reaches `v2` preserving both sections). (The other 12 Playwright tests were outside this focused rerun.)

### Independent verification of the Phase 4A closeout

Lint, non-incremental typecheck, all 22 unit tests, the production build, and the focused applicant-profile Chromium test passed. The unit suite verified preservation of legacy profile rows. The browser run used isolated SQLite and confirmed that a stale tab cannot erase newer profile data and that refreshing lets the user save both sections. The remaining 12 browser tests were outside this focused rerun. The two-tab finding is closed.

## Implemented in Phase 3C (`eb6edf7`)

- **Protected applicant and landlord workspaces (`next.config.ts`, `src/app/workspace/`, `src/features/accounts/workspace-views.tsx`)**: Enabled `experimental.authInterrupts` and added dynamic role-protected routes `/workspace/applicant` and `/workspace/landlord` (plus `/workspace` role-redirect index and custom HTTP 403 `Access denied` boundary at `src/app/workspace/forbidden.tsx`) built from one shared parameterized `ProtectedWorkspaceView` component. Kept existing public demo portals (`/applicant`, `/landlord`, `/support`, `/agency`, `/platform`, `/demo-portals`) openly browsable.
- **Role enforcement on reads and Server Actions (`src/features/accounts/session.ts`, `src/features/accounts/actions.ts`, `src/app/account/page.tsx`, `src/features/accounts/auth-views.tsx`)**: Added `requireSandboxRole` reusing `requireSandboxAccount` / `resolveSession`, redirecting signed-out users to `/sign-in?reason=signin-required` and invoking `forbidden()` (HTTP 403) when signed in with the wrong role. Added shared server helper `toggleWorkspaceTourForRole` backing `toggleApplicantWorkspaceTour` and `toggleLandlordWorkspaceTour`, enforcing session lookup, expected role, and `sessionId` binding on every toggle while keeping `/account` and active-session `/sign-in`/`/register` cards linked to `/workspace/${account.role}`.
- **Per-account SQLite workspace state & privacy copy (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`, `src/components/public-page.tsx`)**: Added `account_workspace_state` table keyed by `account_id`, plus `getWorkspaceState` and transactional `toggleWorkspaceTour` in SQLite (evaluating session, role, and stale-session binding inside `BEGIN IMMEDIATE`, storing per-account `"Workspace tour complete"` boolean + UTC `updated_at`, and leaving `hb_draft_session` drafts separate). Updated `/privacy` and `/demo-portals` copy.

## Phase 3C validation evidence (Agent-reported, post-edit)

All checks below ran after the final Phase 3C code and test edits, with Playwright run from a fresh `.next/dev` server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 19 passed** in `3.91s`, adding role boundary denial on reads and toggles, per-account persistence and reset, isolation between same-role accounts, return-key preservation, stale/malformed `sessionId` protection, and `hb_draft_session` isolation in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, and `/workspace/landlord`).
- `pnpm test:e2e` (`playwright test`): passed (exit code 0; **12/12 Chromium tests passed in `4.3m`**), verifying signed-out workspace redirect to `/sign-in`, open `/applicant` and `/landlord` demo portals, `/account` workspace links, reversible `"Workspace tour complete"` persistence for both roles, wrong-role HTTP `403` `"Access denied"` on both page reads and stale cross-role Server Action submission, two-context isolation between `avery-morgan` and `jordan-lee` (`Applicant`), stale same-role form protection, `/privacy` disclosure, and preserved anonymous drafts (`months=3`).

## Phase 3C independent review

Lint, non-incremental typecheck, 19 unit tests, the production build, and all 12 Chromium tests passed. Chromium took 3.9 minutes on a fresh development server with isolated account and draft SQLite files. The browser suite confirmed signed-out redirects, both wrong-role page denials, a wrong-role action denial, per-account persistence, and separation from anonymous drafts.

One correction remains. In two open tabs of the same applicant session, pressing “Mark workspace tour complete” in the first tab saved Completed. Pressing the same labelled control in the second tab reset it to Not completed. The store inverts the current state regardless of which label the user clicked. Save the explicit requested completion state and test repeated submissions from two tabs.

### Phase 3C closeout fix (Agent-reported, post-edit)

- **Idempotent target-state workspace saves (`src/features/accounts/workspace-views.tsx`, `src/features/accounts/actions.ts`, `src/features/accounts/store.ts`)**: Replaced blind toggle inversion with explicit `completed` form target values (`"true"` for `"Mark workspace tour complete"`, `"false"` for `"Mark workspace tour incomplete"`) validated and persisted via transactional `setWorkspaceTour(token, expectedRole, expectedSessionId, completed)`. Repeated submissions from another tab requesting the same state keep the existing saved completion state and timestamp intact while preserving server-side session lookup, role enforcement, invalid-input rejection, and stale `sessionId` protection.
- **Post-edit validation results (verified December 5, 2026)**:
  - `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
  - `pnpm typecheck`: passed (exit code 0).
  - `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 19 passed** in `3.26s`, updated `tests/unit/accounts.test.ts` for explicit boolean `setWorkspaceTour`, non-boolean rejection, and idempotent repeats in both directions).
  - `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack with `authInterrupts`, `66` static/SSG paths plus dynamic `/[role]/[[...section]]`, `/account`, `/workspace`, `/workspace/applicant`, and `/workspace/landlord`).
  - `pnpm exec playwright test -g "protected applicant and landlord workspaces" --reporter=list`: passed (exit code 0; **1/1 filtered workspace test passed in `1.4m`** from a fresh `.next/dev` server on isolated `.housingbridge/e2e-drafts.sqlite`, covering two-tab idempotent repeats for both `"Mark workspace tour complete"` and `"Mark workspace tour incomplete"` alongside role denials, same-role isolation, stale sessions, and anonymous draft separation).

### Independent verification of the Phase 3C closeout

Lint, non-incremental typecheck, all 19 unit tests, the production build, and the focused Chromium workspace test passed. The focused run used isolated account and draft SQLite files and verified that both same-session two-tab repeats preserve the chosen tour state and original timestamp. It also covered role denials, stale sessions, per-account isolation, and draft separation. The earlier 12-test browser run passed before this fix. The other 11 browser tests were outside the focused rerun. The two-tab finding is closed.

## Implemented in Phase 3B (`d956afa`)

- **Digest-only single-use return keys (`src/features/accounts/config.ts`, `src/features/accounts/store.ts`)**: Added `account_return_keys` in SQLite storing only the SHA-256 `key_hash`, issuance/expiry (`7d` default via `accountReturnKeyLifetime`), consumption, and revocation metadata alongside `generateReturnKey()`, `issueReturnKey()`, `hasActiveReturnKey()`, and `consumeReturnKey()`. Issuing a replacement key atomically revokes prior unused keys for that account and enforces the active `sessionId` binding; consuming a key atomically validates hash/expiry/unused state, marks `consumed_at`, and starts a fresh revocable `account_sessions` row without exposing raw keys in SQLite or URLs.
- **Explicit separation of fresh enrolment vs returning sign-in (`src/features/accounts/actions.ts`, `src/features/accounts/return-key-views.tsx`, `src/features/accounts/auth-views.tsx`, `src/app/account/page.tsx`, `src/components/demo.tsx`)**: Kept fresh enrolment (`Start fresh sample account` / `Create fresh sample account`) separate from `Return to an existing sample account` (`ReturnKeySignIn` on `/sign-in`). Added `ReturnKeyIssuer` on `/account` so signed-in users can issue or replace a key shown once in memory (disappearing on reload), return after signing out to the exact same `account.id` and simulated verification progress (`?notice=returned`), receive a generic error (`"Invalid or already-used sandbox return key."`) on revoked/used/invalid/account-ID inputs, and block silent active-session overwrites (`?reason=active-session`) without consuming submitted keys.
- **Privacy copy (`src/components/public-page.tsx`)**: Updated `/privacy` to document single-use `account_return_keys` digest storage, once-only key display, replacement revocation, active-session guards, separate `hb_draft_session` isolation, and deferred key-loss recovery.

## Phase 3B validation evidence (Agent-reported, post-edit)

All checks below ran after the final Phase 3B code and test edits, with Playwright run against a fresh `.next/dev` server and isolated database `.housingbridge/e2e-drafts.sqlite`:

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 17 passed** in `4.63s`, adding single-use return-key issuance, raw SQLite digest-only verification, replacement revocation, stale/malformed `sessionId` rejection, normalization, single-use & expiry rejection, account restoration with preserved verification flags, and `hb_draft_session` isolation in `tests/unit/accounts.test.ts`).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack, `66` static/SSG paths plus dynamic `/[role]/[[...section]]` and `/account`).
- `pnpm test:e2e` (`playwright test`): passed (exit code 0; **11/11 Chromium tests passed in `5.2m`**), verifying single-use key generation & reload hiding on `/account`, replacement invalidating prior keys, stale signed-out issuance rejection, generic errors on revoked/account-ID/already-used keys, fresh `hb_account_session` creation restoring the original `acct-<uuid>` and `30% onboarding`, active-session guard blocking return-key overwrite without consuming the unused key, `/privacy` disclosure, and preserved `hb_draft_session` drafts (`months=3`).

## Phase 3B independent review

Verified the local checkpoint order: Phase 2 `19e3ee9`, followed by Phase 3A `c26eebc`. Independently reproduced passing lint, non-incremental typecheck, the production build (66 generated static pages), 17 unit tests, and 11 Chromium tests with isolated SQLite. The Chromium suite confirmed return to the original account with verification state intact, replacement and single-use behavior, and preservation of the anonymous draft.

Two corrections remain before closeout. Return-key issuance checks the session before taking the SQLite write lock, and consumption captures its expiry comparison time before taking that lock. Check session validity and key expiry inside the respective write transactions. Also show the seven-day lifetime and the issued key's expiration to the user, and disclose the lifetime on the privacy page.

### Phase 3B final return-key corrections (Agent-reported, post-edit)

- **Write-lock transactional validity (`src/features/accounts/store.ts`)**: Moved `issueReturnKey` active session resolution (`resolveSession(token, now)`) and `expectedSessionId` binding verification inside `BEGIN IMMEDIATE` (using a post-lock `now` timestamp), rolling back before touching existing keys so rejected issuance always leaves any valid unused key intact. Moved `consumeReturnKey` time capture (`now = nowSeconds()`) inside `BEGIN IMMEDIATE`, keeping expiry checking (`expires_at > now`), atomic `consumed_at` update, fresh `account_sessions` creation, and post-insert session resolution in one SQLite write transaction.
- **User-facing expiry disclosures (`src/features/accounts/return-key-views.tsx`, `src/components/public-page.tsx`)**: Added explicit 7-day lifetime copy (`"valid for 7 days"`) on `/account` (`ReturnKeyIssuer`) and `/privacy`, and rendered the server-returned `state.expiresAt` UTC ISO-8601 timestamp (`data-testid="issued-return-key-expiry"`) when a return key is issued.
- **Post-edit validation results (verified December 5, 2026)**:
  - `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
  - `pnpm typecheck`: passed (exit code 0).
  - `pnpm test` (`vitest run`): passed (exit code 0; **4 test files, 18 passed** in `3.06s`, adding exact expiry boundary checks at `expiresAt - 1` vs `expiresAt`, rejected-issuance preservation of active unused keys, and write-lock probe checks proving session/binding evaluation on issuance and expiration evaluation on return run inside `BEGIN IMMEDIATE` in `tests/unit/accounts.test.ts`).
  - `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack, `66` static/SSG paths plus dynamic `/[role]/[[...section]]` and `/account`).
  - `pnpm test:e2e` (`playwright test`): passed (exit code 0; **11/11 Chromium tests passed in `3.0m`** from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`, including 7-day lifetime visibility on `/account` and `/privacy`, server-returned UTC expiry assertion on key issuance, reload hiding of the raw key and expiry, and all existing Phase 2 / 3A / 3B journeys).

### Independent verification of the final Phase 3B corrections

On December 5, 2026, lint, non-incremental typecheck, 18 unit tests, the production build with 66 generated static pages, and all 11 Chromium tests passed. Chromium took 2.9 minutes on a fresh development server with isolated account and draft SQLite files. Unit tests confirmed validity checks under the SQLite write lock, rejection at the exact key expiry boundary, and preservation of the active key after rejected issuance. Browser tests confirmed the seven-day disclosure, the issued UTC expiry timestamp, and same-account return with verification progress and the anonymous draft intact. Both review findings are closed.

## Implemented in Phase 3A (checkpoint `c26eebc`)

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

- **Phase 2 (`19e3ee9`) and Phase 3A (`c26eebc`) committed locally (unpushed)**; **Phase 3B (Returning sandbox sign-in)** is independently verified and recorded in the local checkpoint following `c26eebc`.
- **Remaining Phase 3 & staging work**: Official OAuth provider connections (including authorized Login.gov integration), password and account recovery / key-loss recovery flows (`/forgot-password`, `/recovery`, `/reset-password` remain static previews), role-enforced operational applicant/landlord/agency APIs beyond the openly browsable demo portals, hosted identity proofing callbacks, PostgreSQL/Prisma migration for multi-instance staging, and real notifications/payments. DevBridge remains suspended. [Roadmap](ROADMAP.md)
# Public customer-care chat

Integrated Tawk.to on public resource pages with a contact fallback and a
general-support phone link. Local typecheck, lint, and 58 unit tests passed.
Vercel staging reported READY. A synthetic visitor message and representative
reply were observed in both the live widget and Tawk.to active chat, including
at 390px width. The dashboard showed the incoming chat; device notification
delivery and round-the-clock staffing remain unverified.
