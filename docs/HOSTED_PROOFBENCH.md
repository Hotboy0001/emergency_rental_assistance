# Hosted Proofbench staging handoff

The optional `/pilot/verification` flow uses the verified pilot user ID as the
stable applicant reference. Drafts and identity revisions live in the private
`housingbridge_staging.pilot_verification_drafts` table. An identity change
increments the revision, so an older approval cannot authorize submission.
Programme changes preserve a current identity approval. Email is required;
Oakridge also requires a verified phone factor. Drafts remain editable while
Proofbench is unavailable or review is pending.

Apply the HousingBridge staging schema, Proofbench reviewer schema and
`supabase/migrations/20261231090000_pilot_verification_drafts.sql` in order to
the staging Auth project using the database administrator. In the same project, run
`supabase/setup/pilot-verification-login.sql` once. Save its returned password
privately and configure `HB_HOSTED_PROOFBENCH_DATABASE_URL` with the session
pooler URL for `housingbridge_pilot_verify_login.<project-ref>`. This separate
connection leaves the existing `HB_STAGING_DATABASE_URL` and demo snapshots intact.
The provisioning script grants the login access only to verification drafts and
reviewer lookup. Populate the reviewer allowlist administratively with the
approved reviewer's pilot Auth UUID before testing review.

Configure the following server-only Vercel staging variables after following
Proofbench's `HOSTED_INTEGRATION.md` provisioning guide.

| HousingBridge | Proofbench |
| --- | --- |
| `HB_PROOFBENCH_HOSTED_ORIGIN` | `PROOFBENCH_PUBLIC_ORIGIN` |
| `HB_PROOFBENCH_SERVICE_KEY` | `PROOFBENCH_SERVICE_KEY` |
| `HB_PROOFBENCH_HOSTED_RESULT_KEY` | `PROOFBENCH_RESULT_SIGNING_KEY` |
| `HB_PROOFBENCH_REVIEW_SSO_KEY` | `PROOFBENCH_REVIEW_SSO_KEY` |

Use three distinct random keys, each at least 32 bytes. Do not expose them in
`NEXT_PUBLIC_*` variables, logs, screenshots, commits or chat. The return URL is
`https://housingbridge-staging.vercel.app/pilot/verification`.

The applicant opens **Application verification** from the pilot account.
HousingBridge creates or resumes the check and redirects to a short-lived,
single-use Proofbench invitation. The applicant chooses a synthetic document
type. An allowlisted reviewer opens the Proofbench dashboard from the same
HousingBridge pilot account, runs secondary OCR and records a decision. The
applicant returns to HousingBridge to fetch the signed result and submit the
simulated application. The server verifies the result and current revision.

This is synthetic staging only. The existing fixture and anonymous sandbox flows
remain separate. Roll back by removing the hosted configuration and restoring
the benchmark start command. Do not remove data without owner authorization.
