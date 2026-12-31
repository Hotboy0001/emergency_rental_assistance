# Hosted Proofbench staging handoff

The optional `/pilot/verification` flow uses the verified pilot user ID as the
stable applicant reference. Drafts and identity revisions live in the private
`housingbridge_staging.pilot_verification_drafts` table. An identity change
increments the revision, so an older approval cannot authorize submission.
Programme changes preserve a current identity approval. Email is required;
Oakridge also requires a verified phone factor. Drafts remain editable while
Proofbench is unavailable or review is pending.

Apply `supabase/migrations/20261231090000_pilot_verification_drafts.sql` to the
staging project using the database administrator. The migration grants only the
existing `housingbridge_staging_app` role access. Keep the existing staging
database URL and pilot settings server-side.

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
