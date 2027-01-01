# Proofbench sandbox integration

## Signed local results

For the local Proofbench API, configure a distinct random signing secret of at least 32 bytes as `PROOFBENCH_RESULT_SIGNING_KEY` in Proofbench and `HB_PROOFBENCH_RESULT_SIGNING_KEY` in HousingBridge. Set `PROOFBENCH_RESULT_TENANT_ID` to the dedicated Proofbench tenant ID used by HousingBridge's operator key. Keep both secrets server-side in ignored environment files. The signed-result endpoint is restricted to that tenant.

HousingBridge requests `GET /v1/checks/by-reference/{reference}/result` with the operator credential. Proofbench returns a five-minute HMAC-signed result bound to the reference and check ID. HousingBridge validates the signature, issuer, audience, reference, status and expiry on the server. Missing or invalid results fail closed. The browser receives no signing secret and cannot approve a submission.

This contract is for the local synthetic sandbox. The separately hosted synthetic flow is documented in [Hosted Proofbench](HOSTED_PROOFBENCH.md). Neither flow establishes real identity verification.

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
