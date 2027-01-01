# HousingBridge handover

## Proofbench contract follow-up

For local testing, configure the dedicated signing key and tenant as described in [Proofbench setup](PROOFBENCH.md). The separate hosted synthetic integration is documented in [Hosted Proofbench](HOSTED_PROOFBENCH.md). Verify the full staging handoff and reviewer access before relying on it.

## Homepage routing follow-up

Verify the resource handoff after Google and email-code sign-in on staging, and confirm customer-care chat is configured and staffed if live messaging is expected. Emergency housing remains accessible through the public link on the account entry page.

## Engineering baseline follow-up

After the CI workflow reaches GitHub, verify the first green run and review whether to make it a required PR check. Keep migration deployment separate from credential-free CI. Before splitting the account store, use the [staging runbook](STAGING_RUNBOOK.md) to define repository contracts around transaction boundaries and test a restore of synthetic data.

## Authentication follow-up

After the authentication changes reach staging, verify Google and email-code sign-in, refresh after access-token expiry, current-session sign-out, and Proofbench review with an authorized test account. Use the [authentication plan](AUTHENTICATION_PLAN.md) to track release requirements.

## Applicant details milestone

The protected applicant profile now captures synthetic first/last name, date of birth, phone number, residential state, and residential address. The server validates and revision-guards these fields, and the profile progress bar counts complete personal details and address sections. Draft review surfaces the profile status and links back to `/workspace/applicant/profile`; Proofbench and the existing email/phone checks remain the submission gates. Keep this workflow synthetic until an authorized identity provider and retention policy are approved.

## Starting point

The local homepage refresh uses a text-led hero, grouped state search, numbered guide, and native scrolling. After deployment, review the homepage and the 50-state directory on a phone using the protected Vercel preview linked in [Progress](PROGRESS.md). See [Design system](DESIGN_SYSTEM.md) for the public-route styling and motion boundaries.

The protected applicant workspace uses the local Proofbench demo for loopback and a fixture-only Proofbench workflow on canonical Vercel staging. The hosted workflow uses the existing staging database and a separately allowlisted pilot reviewer account. See [Proofbench setup and testing](PROOFBENCH.md). Verify Oakridge County and one optional-phone programme before changing the checklist defaults.

For live customer support, use the approved HousingBridge Crisp Free workspace. Set `HB_CRISP_WEBSITE_ID` to its public Website ID on the Vercel staging deployment to show the hosted chat link on the **Get help using HousingBridge** path. Confirm an agent can receive an alert and reply to a synthetic visitor message before closeout. The HUD counselor referral has its own card. [Crisp hosted chat setup](https://help.crisp.chat/en/article/how-to-create-and-customize-a-direct-link-to-your-crisp-chatbox-174pche/)

The owner confirmed that redeeming a six-digit email code on staging completes sign-in. The Resend test sender is configured for the owner’s test inbox.

Next, review the 50-state directory, renter guide, and sign-up and sign-in pages in the local production preview. Test first-time live enrolment when reviewing a staging deployment with an approved test inbox. The footer’s **Product demo** link leads to the sandbox workflows and the fictional catalog at `/demo-programmes`.

Use `C:\Users\joema\Projects\HousingBridge`. Local `master` holds unpushed checkpoints `19e3ee9` (Phase 2), `c26eebc` (Phase 3A), `d956afa` (Phase 3B), `eb6edf7` (Phase 3C), `f4ebc32` (Phase 4A), `26684a4` (Phase 4B), `5016b5e` (Phase 5A), `420542f` (Phase 5B), `6ef9985` (Phase 5C), `618baa0` (Phase 6A), and `4d7beb3` (Phase 6B) above baseline `50bdbb2`. The local checkpoint following `4d7beb3` completes the **mobile and desktop usability pass**. Always check both tracked and untracked files before editing, and check port `3000` availability before starting a server.

The prototype now includes public discovery and screening, server-backed synthetic account onboarding with simulated email/phone verification, revocable expiring `HttpOnly` sessions (`/account`, `/verify-email`, `/verify-phone`, `/sessions`), single-use digest-backed sandbox return keys, role-protected `/workspace/applicant`, `/workspace/applicant/profile`, `/workspace/applicant/identity`, `/workspace/applicant/draft`, `/workspace/applicant/draft/review`, `/workspace/applicant/draft/receipt`, `/workspace/landlord`, `/workspace/landlord/requests`, and `/workspace/landlord/requests/[requestId]` routes (up to 100% synthetic profile completion plus account- & agency-scoped synthetic drafts, optional sample supporting-document checklists, review, declaration, owner-only submitted receipts, and applicant-initiated synthetic landlord verification requests, pending withdrawal/resend with retained history, and responses), openly browsable synthetic role demo portals, a bilingual SQLite anonymous draft workspace (`hb_draft_session` kept separate from `hb_account_session`), and canned Support. [Master context](MASTER_CONTEXT.md) · [Progress and validation](PROGRESS.md)

## Mobile & desktop usability pass summary

- **Journey continuity, allowlisted programme handoff, & hydration fixes**: Extracted `useHydrated()` (`src/components/use-hydrated.ts`) across `AuthDemo`, `EligibilityScreener`, and `ProgramDirectory` so early form clicks wait cleanly for hydration instead of triggering a raw GET reload; added `"Create sample account to apply"` (`/register?program=...`) alongside `"Try anonymous draft demo"` on `/eligibility` and `/program-details`, and linked `/how-it-works` directly to `/register` and `/workspace`. Added `getSupportedDraftProgramId()` (`src/lib/programs.ts`) allowlisting `"harbor" | "cedar" | "oakridge"` and carrying `?program=` through `/register`, `/sign-in`, `enrollSandboxAccount`, `returnWithSandboxKey`, `/verify-email`, `/verify-phone`, `/account`, and `/workspace/applicant` to preselect new drafts at `/workspace/applicant/draft?agency=...`, while preserving existing drafts and keeping the normal `harbor` default on direct visits.
- **Account/workspace clarity & mobile usability**: Added `"Next step: Open your protected workspace"` with primary CTA near the top of `/account` (demoting `"Sign out"` to secondary styling), corrected stale Phase 5A copy in `/workspace/applicant/draft`, added `"Copy landlord ID"` (`CopyIdButton`) on `/workspace/landlord`, shortened the truncated mobile landlord-ID placeholder on `/workspace/applicant/draft/receipt`, added top back-links on landlord request pages, highlighted the applicant's returned landlord confirmation/discrepancy as a `.badge` + synthetic note on `/workspace/applicant`, and bumped `<summary>` tap height to `>= 44px`.
- **Verification (Agent-reported, post-closeout edit)**: `pnpm lint`, `pnpm typecheck`, `pnpm test` (`35/35` in 4 files), `pnpm build` (`66` static/SSG paths + dynamic routes), and the 5 focused Chromium specs (`programme discovery`, `sandbox account onboarding`, `protected applicant draft saves`, `first-time user journey`, and `programme handoff from Cedar City`; `5/5` passed in `3.8m` from fresh `.next/dev` on isolated `.housingbridge/e2e-drafts.sqlite`) all passed.

## Next assignment

The dedicated `housingbridge-staging` Hobby project automatically deploys pushes to `main` from [Hotboy0001/emergency_rental_assistance](https://github.com/Hotboy0001/emergency_rental_assistance) to the [staging domain](https://housingbridge-staging.vercel.app/). Vercel calls this the Production environment. Keep `HB_STAGING_DATABASE_URL` server-only and `HB_STAGING_PUBLIC=1` and `HB_PILOT_ENABLED=1` in that environment. Preview deployments have separate settings. The project firewall challenges every request path. After deployment, retest the mobile Sign in and Sign up links, pilot email sign-in, and synthetic draft save and resume.

The Supabase schema migration contains the two private staging snapshot rows and RLS grants. The staging login was configured separately with a SCRAM verifier. Each write preserves the existing SQLite validation and uses a revision check in Postgres to retry competing writes. Staging data starts empty and the compressed snapshots are individually limited to 512 KiB. Use the existing local SQLite workflow for local development.

1. **Connect the sign-in pilot**. Use the [setup guide](PILOT_SIGN_IN.md) to configure the pilot origin, Supabase project, Google client, email delivery, and optional Twilio Verify service. Verify real provider delivery before inviting testers. The sample rental assistance demo remains available through the [tester walkthrough](DEMO_WALKTHROUGH.md).
2. **Later milestones (only when authorized)**:
   - Decide whether a user-initiated anonymous-draft claim flow into `account_application_drafts` is wanted, or continue keeping `hb_account_session` and `hb_draft_session` permanently separate.
   - Plan authorized external OAuth/Login.gov, password & key-loss/account recovery, hosted identity proofing, document uploads, and PostgreSQL/Prisma migration.
   - Keep this checkout synthetic with no real applicant credentials or PII; DevBridge remains suspended.
# Customer-care staging handover

The HousingBridge Tawk.to property is connected to
https://housingbridge-staging.vercel.app/. A synthetic chat and reply were
verified in the visitor widget and active-chat dashboard. Missed-chat and
offline-form email notifications were configured for the current owner.
Confirm receipt on a representative's device and invite the remaining staff
before relying on 24/7 coverage. See [the support runbook](CUSTOMER_SUPPORT.md).

The staging deployment was made directly from the tracked baseline plus the
support changes. Local checkpoint `203683b` contains the support implementation.
Push it to the staging branch before the next Git-based deployment so the
integration is retained.
