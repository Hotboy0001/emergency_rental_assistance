# HousingBridge progress

## Checkout and active phase

On December 1, 2026, branch `master` remained at baseline `50bdbb2` with Phase 2 features and Phase 2C corrections ready for commit. [Handover](HANDOVER.md)

## Implemented in Phase 2

- Phase 1 delivered public pages, simulated sign-in and identity, sample application tracking, role-based portals and canned support chat. Operational portal pages use synthetic fixtures or placeholders.
- Phase 2 added five fictional programmes across WA, UT, OH and AZ, homepage location search, state and county filtering, ZIP validation, availability badges, programme details and preliminary screening.
- The applicant workspace uses local SQLite, a browser sandbox session, US English and US Spanish messages, synthetic fields, progress, revision checks, simulated `HB-SIM-*` confirmation and session summaries on My applications and Application details.
- The correction code replaced query-key remounting with in-place directory URL updates, added blank-number validation and over-award-cap feedback, bound edits, submissions and resets to valid matching session and draft identities, changed route fallback handling so unknown portal routes return HTTP 404, and expanded the privacy copy.
- Phase 2C restored the floating bottom-right Support trigger across mobile (`375 × 812`), tablet (`768 × 1024`), and desktop (`>= 901 px`), reserving right-hand clearance on `main .container` and `footer .container` (`3.75rem` below `900 px` for the `44 × 44 px` trigger; `max(9.5rem, calc((100% - 1180px) / 2))` above `900 px` and `max(9.5rem, calc((100% - 760px) / 2))` for `.narrow`), `5.5rem` footer bottom padding, and `html { scroll-padding-bottom: 5.5rem }`.
- Phase 2C follow-up confirmed the cold `next dev` sign-in timeout was caused by clicking SSR-rendered `Continue past demo check` (`<button type="button">`) before `AuthDemo` client JS hydrated, and gated the button with React `useSyncExternalStore` hydration readiness (`disabled={!hydrated}`). It also added explicit visibility waits before measuring `County` and `Oakridge` bounding boxes under `<Suspense>` streaming.

## Validation evidence

### Agent-reported results (Antigravity, Phase 2C follow-up)

- `pnpm lint`: passed (exit code 0; 0 errors, 0 warnings).
- `pnpm typecheck`: passed (exit code 0).
- `pnpm test` (`vitest run`): passed (exit code 0; 3 test files, 13 passed).
- `pnpm build` (`next build`): passed (exit code 0; Next.js 16.4.6 Turbopack, 69 static/SSG paths + dynamic `/[role]/[[...section]]`).
- `pnpm test:e2e` (`playwright test`): passed (exit code 0; 9/9 Chromium tests passed in 3.0m from a fresh development server on isolated `.housingbridge/e2e-drafts.sqlite`).

### Independent verification of the Phase 2C follow-up (Codex)

- `pnpm lint`, `pnpm typecheck --incremental false` and `pnpm test` passed. Vitest reported 13 tests across three files. `pnpm build` passed with 69 static pages generated.
- The unmodified `pnpm test:e2e` command passed all nine tests in 2.4 minutes on a fresh development server using the configured isolated SQLite database.
- An additional browser check held delivery of 19 JavaScript requests. The server-rendered sign-in checkpoint stayed disabled while requests were held, then enabled and opened the demo account options after delivery resumed.
- Independent hit-testing found no Support overlap at the original 901, 1024 and 1280 px desktop widths.

## Remaining constraints

Local SQLite is for a single-instance sandbox. Account authentication, identity proofing, operational agency and landlord workflows, live support and payments remain simulated, placeholders or planned for Phase 3 and beyond. [Roadmap](ROADMAP.md)
