# HousingBridge Demo Walkthrough (First-Time Tester Guide)

HousingBridge is a local synthetic prototype. **Do not enter real names, addresses, contact details, or documents.** Every account, programme rule, confirmation code, and landlord verification status uses sample data stored only in your local SQLite database.

To test the applicant-to-landlord flow from one computer, open **two separate browser contexts** (for example, a normal window for the **Applicant** and a private/incognito window for the **Landlord**) so each account keeps its own session cookie.

## Verify the current preview

Open [HousingBridge on this computer](http://127.0.0.1:3107/). Use a new private window for one role and a regular window for the other. If you already have a sample account on this preview, sign out or use a separate browser profile to try fresh enrolment. Keep the two windows open when switching roles.

The main check is that the selected programme carries into a new draft, the landlord can copy the ID and respond, and the applicant can find that response. To check the mobile layout, set the browser viewport to 390 × 844. If something goes wrong, capture the page address, step, and what you expected to see.

To rerun the automated journey from the project folder, use the command below. The test starts its own server on port 3000 with an isolated database.

```powershell
pnpm exec playwright test -g 'first-time user journey|programme handoff from Cedar City' --timeout=180000 --reporter=list
```

If the preview stops, run these commands from the HousingBridge checkout in PowerShell. This reuses the local preview database, so your sample accounts remain available. Use the same URL when reopening the preview.

```powershell
$preview = Join-Path (Get-Location) '.housingbridge/demo-preview'
New-Item -ItemType Directory -Path $preview -Force | Out-Null
$env:HB_ACCOUNT_DB_PATH = Join-Path $preview 'accounts.sqlite'
$env:HB_DRAFT_DB_PATH = Join-Path $preview 'drafts.sqlite'
pnpm build
if ($LASTEXITCODE -eq 0) {
  pnpm exec next start --hostname 127.0.0.1 --port 3107
}
```

## Part 1 — Applicant: Discover a programme, screen eligibility, and submit

1. **Find a programme (`/demo-programmes`)**: From the footer, open **Product demo**, then **Browse all sample programmes**. Pick a fictional programme that is accepting drafts, such as **Harbor County Rental Stability Program** or **Cedar City Housing Relief Fund**.
2. **Check sample eligibility (`/eligibility`)**: Click **Check preliminary eligibility**, enter a household of 2, monthly income of $2,400, loss of income, 2 months of outstanding rent, and $2,400 in past-due rent. Click **Check sample eligibility**.
3. **Create a sample applicant account (`/register`)**: From a matching result (or programme details), click **Create sample account to apply**. Pass the simulated security check, choose **Avery J. Morgan · Applicant** (or **Jordan Lee · Applicant**), select any demo sign-in button, and click **Create fresh sample account**.
4. **Verify contact channels**: Click **Confirm sample email**, then **Confirm sample phone**. On `/account`, click **Open protected applicant workspace**. *(Optional: generate and save a single-use sandbox return key on `/account` if you plan to sign out and return later.)*
5. **Complete and submit your sample application**:
   - Click **Open protected draft workspace** (your chosen supported programme is preselected for a new draft) and click **Start protected sample draft**.
   - Use 2 months, loss of income, household size 2, the **$2,000 – $3,500 / month** sample income band, and $2,400 past-due rent. Select the Avery applicant preset and a sample landlord/property preset. Optionally attach the built-in sample lease, then click **Save protected draft**.
   - Click **Review & simulated submit**, check the sample declaration box, and click **Submit sample application (Demo)**. You will land on your immutable **Sample application receipt**.

## Part 2 — Landlord: Copy your landlord ID and respond

6. **Create a sample landlord account**: In your second (private/incognito) browser window, open **Product demo** → **Create a demo account**, pass the simulated check, select **Taylor R. Chen · Landlord**, choose a demo provider, and create + confirm email/phone.
7. **Copy your Landlord Account ID (`/workspace/landlord`)**: Click **Open protected landlord workspace**, then click **Copy landlord ID** (if your browser blocks automatic clipboard access over plain HTTP, select and copy the highlighted `acct-...` field shown beneath the button).

## Part 3 — Share, respond, and check the outcome

8. **Share from the applicant receipt**: Switch back to the Applicant window (`/workspace/applicant/draft/receipt`), paste the landlord's `acct-...` ID into **Target sandbox landlord account ID**, and click **Share with sandbox landlord**.
   - *Optional*: While status is **Pending landlord review**, you can click **Withdraw pending request** and later click **Resend to sandbox landlord** (withdrawn requests stay in your history).
9. **Respond as the landlord**: In the Landlord window, open `/workspace/landlord/requests` (**Open landlord verification requests**), click **Review request**, choose **Confirm lease & arrears details**, select **Past-due rent balance and unit lease details match landlord sample ledger**, and click **Save verification decision**.
10. **Check the response as the applicant**: Switch back to the Applicant window. From your receipt, click **Back to protected applicant workspace**. If you are already on the workspace, refresh it. Find **Confirmed by landlord** and the sample note, then click **View landlord response & receipt** to see the response beside your submitted receipt.
