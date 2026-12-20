# Proofbench sandbox integration

Proofbench runs the synthetic identity check and reviewer workflow. HousingBridge creates and resumes checks from the protected applicant identity page. It sends an opaque sandbox account reference and requests only the latest check ID and status. It does not fetch IDs, selfies, extracted fields, or reviewer notes.

## Test the hosted sample flow

On the canonical [HousingBridge staging site](https://housingbridge-staging.vercel.app/), open the [sandbox enrolment](https://housingbridge-staging.vercel.app/register?program=oakridge) and use a sample applicant. Confirm sample email and phone, save an Oakridge County draft, then open **Open identity verification** from the draft review checklist. Select **Send sample identity for review**. The hosted Proofbench sandbox creates a pending check using built-in fictional evidence. It accepts no uploads, camera input, or free-text identity information.

In the same browser or on another device, sign into the [pilot reviewer queue](https://housingbridge-staging.vercel.app/pilot/proofbench) with an authorized pilot account. This session is separate from the sample applicant session. Match the synthetic applicant reference and approve the sample check. Return to the application review and submit. Use **Request a retake** to test the retry path instead. Staging stores only opaque account and check IDs, status, and reviewer metadata in a private database schema.

## Run both projects locally

1. Start Proofbench from `C:\Users\joema\Projects\Proofbench` with `npm start`. Use a sandbox tenant for HousingBridge.
2. In HousingBridge’s ignored `.env.local`, set `HB_IDENTITY_PROVIDER_URL=http://127.0.0.1:4174` and `HB_PROOFBENCH_OPERATOR_KEY` to that tenant’s server-side operator key. Proofbench generates a fresh key at each start unless you configure it to reuse one. Restart HousingBridge after changing the settings.
3. Sign in to a HousingBridge sandbox applicant account and open **Simulated identity verification → Open Proofbench**. Use Proofbench’s synthetic fixtures. To resume an opened check, use the same browser profile. In the separate Proofbench reviewer dashboard, complete the review and choose **Approve identity check** for a passing result. Return to HousingBridge and open the draft review page to see the latest status.

The standalone Proofbench OCR and camera demo runs only on loopback. The protected sandbox draft requires sample email verification and explicit Proofbench approval before submission in either environment. Oakridge County also requires sample phone verification. Harbor County and Cedar City treat it as optional. Earlier **Review completed** results do not qualify. Applicants can save and edit drafts while waiting. Approval unlocks simulated submission and leaves assistance eligibility and synthetic profile progress separate.

Before connecting a hosted verifier, define a minimal status-only service credential, consent and evidence retention, accessibility and assisted review, and a tested process for handling and deleting identity evidence.
