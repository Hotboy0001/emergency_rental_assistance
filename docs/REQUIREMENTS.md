# HousingBridge requirements

“Established” denotes an approved constraint or product requirement. “Planned” denotes intended functionality for a later phase. Implementation and validation status are maintained in [Progress](PROGRESS.md).

## Established constraints

| Area | Requirement |
| --- | --- |
| Scope | Independent U.S. rental assistance prototype using synthetic programmes, accounts, cases, conversations, verification states, balances and submissions |
| Public access | Programme information, discovery and preliminary screening stay accessible without an account or sensitive information |
| Privacy | Collect the minimum needed for each workflow and accurately disclose cookies, URLs, storage and retention. Keep real applicant credentials, IDs, biometrics and banking data out of the prototype |
| Authorization | Enforce session, tenant, owner and role boundaries on the server as appropriate. Frontend filtering can aid navigation. Any future operational portal requires least-privilege access enforcement |
| External services | Use official provider authorization flows and approved test environments where authorized. Prohibit imitation login or verification interfaces and collection of provider passwords or codes |
| Government status | Clearly disclose prototype status. Agency participation, active funding, real submissions, payments and government branding require authorization |
| Accessibility | Preserve keyboard access, readable focus and status indicators, screen-reader support, responsive layouts and a WCAG 2.1 AA or higher design baseline. Keep the floating bottom-right Support widget clear of controls |
| Language and currency | US English first, Spanish second, and USD. The draft workspace currently supplies the bilingual example |
| Development | Use the permanent checkout, preserve existing work, validate the affected workflows and accurately label reported and independently verified results |

## Phase 2 acceptance

- Provide discovery with state, county and ZIP filtering, empty and invalid input states, shareable filters and realistic fictional programme details. Entering a new ZIP must survive completion of earlier searches.
- Screen synthetic scenarios against fictional jurisdiction, intake status, household size, income, hardship and arrears rules. Distinguish blank income from explicit zero. Explain the advertised award cap separately from preliminary eligibility.
- Provide English and Spanish draft workflows with scoped persistence, reload recovery, progress, server validation, simulated submission and session-specific summaries. Reject stale saves and submissions after concurrent edits, resets or agency switches.
- Return HTTP 404 with the fallback UI for unknown portal routes. Keep Support accessible and clear of affected controls across mobile, tablet and desktop.
- Validate lint, typecheck, unit tests, build and Chromium E2E. Use test-specific SQLite storage and report unresolved checks explicitly.

## Planned capabilities and release gates

- Authentication and onboarding cover official provider flows, manual registration, contact verification, recovery, sessions and role authorization. Login.gov requires an authorized partnership. MFA is optional in the product plan.
- Profile completion is server-authoritative using the weights in the [master context](MASTER_CONTEXT.md). Hosted identity proofing includes validated callbacks, minimized data, manual review and assisted alternatives. Custom biometric capture and unnecessary raw identity storage are outside the approved approach.
- Complete application, landlord, support, agency and multi-agency workflows in roadmap order. Keep AI-assisted functions subject to defined human oversight.
- Authorized deployment requires agency approval, formal security, privacy and accessibility assessments, and production safeguards for real records, submissions and payments.
