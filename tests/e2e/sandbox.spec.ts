import { expect, test, type Page } from "@playwright/test";

async function setSampleProofbenchStatus(page: Page, accountId: string, status: "reviewed" | "approved") {
  expect(accountId).toMatch(/^acct-[0-9a-f-]+$/);
  const response = await page.request.post(
    `http://127.0.0.1:43174/v1/checks/by-reference/housingbridge-${accountId}?status=${status}`,
    { headers: { Authorization: "Bearer synthetic-playwright-proofbench" } },
  );
  expect(response.ok()).toBe(true);
}

async function verifySampleApplicant(page: Page, status: "reviewed" | "approved" = "approved") {
  await page.goto("/verify-email");
  const accountId = (await page.locator("main code").innerText()).trim();
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/\/verify-phone/, { timeout: 15_000 });
  await setSampleProofbenchStatus(page, accountId, status);
  await page.goto("/account");
  return accountId;
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test("Oakridge verification blocks submission while keeping the draft editable", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await page.goto("/workspace/applicant/draft?agency=oakridge");
  await page.getByRole("button", { name: "Start protected sample draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("2");
  await page.getByLabel("Reason for requesting help").selectOption("lost-income");
  await page.getByLabel("Sample household size").selectOption("2");
  await page.getByLabel("Synthetic monthly household income").selectOption("2000-3500");
  await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
  await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
  await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
  await page.getByRole("button", { name: "Save protected draft" }).click();
  await expect(page).toHaveURL(/notice=saved/);
  await page.getByRole("link", { name: "Review & simulated submit" }).click();

  const submit = page.getByRole("button", { name: "Submit sample application (Demo)" });
  await expect(submit).toBeDisabled();
  await expect(page.getByRole("link", { name: "Verify sample email" })).toBeVisible();
  const accountId = await verifySampleApplicant(page);
  await page.goto("/workspace/applicant/draft/review");
  await expect(submit).toBeDisabled();
  await page.getByRole("link", { name: "Verify sample phone" }).click();
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/\/account/);
  await page.goto("/workspace/applicant/draft/review");
  await expect(submit).toBeEnabled();
  const declaration = page.getByLabel("I understand this is a synthetic prototype draft and not a real assistance application.");
  await declaration.check();

  await setSampleProofbenchStatus(page, accountId, "reviewed");
  await submit.click();
  await expect(page).toHaveURL(/notice=verification-required/);
  await expect(submit).toBeDisabled();
  await page.getByRole("link", { name: "Edit draft details" }).click();
  await expect(page.getByLabel("Sample past-due rent balance (USD, 0–25,000)")).toHaveValue("2400");

  await setSampleProofbenchStatus(page, accountId, "approved");
  await page.goto("/workspace/applicant/draft/review");
  await declaration.check();
  await submit.click();
  await expect(page).toHaveURL(/\/draft\/receipt\?id=.*notice=submitted/);
});

test("public directory and sandbox account flow are reachable", async ({ page }, testInfo) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Find help with rent." })).toBeVisible();
    const help = page.getByRole("region", { name: "How can we help?" });
    await expect(help.getByRole("link")).toHaveCount(8);
    await help.getByRole("link", { name: /Speak to a housing counselor/ }).click();
    await expect(page).toHaveURL(/\/contact#housing-counseling$/);
    await expect(page.getByRole("link", { name: "Find a housing counselor" })).toHaveAttribute("href", /^https:\/\/www\.hud\.gov\//);
    await expect(page.getByRole("heading", { name: "HousingBridge customer support" })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Support", exact: true })).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/sample|fictional/i);
    await page.locator(".housing-photo img").evaluate((image: HTMLImageElement) => image.decode());
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`housing-home-${viewport.width}.png`), fullPage: true });

    await page.getByLabel("Choose your state").selectOption("NE");
    await page.getByRole("button", { name: "Find rental help" }).click();
    await expect(page.getByRole("heading", { name: "Resources in Nebraska" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nebraska Investment Finance Authority" })).toHaveAttribute("href", "https://www.nifa.org/emergency-rental-assistance");
    await expect(page.getByRole("link", { name: "Alaska Housing Finance Corporation" })).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath(`housing-directory-${viewport.width}.png`), fullPage: true });

    await page.getByRole("link", { name: "View all states" }).click();
    await expect(page.locator(".housing-resource-grid > li")).toHaveCount(50);
    await expect(page.getByRole("link", { name: "HUD New York" })).toHaveAttribute("href", "https://www.hud.gov/states/new-york");
    await page.getByLabel("Choose your state").selectOption("AK");
    await page.getByRole("button", { name: "Filter resources" }).click();
    await expect(page.getByRole("heading", { name: "Resources in Alaska" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Alaska Housing Finance Corporation" })).toHaveAttribute("href", "https://www.ahfc.us/tenants/how-to-apply-rental-assistance");
  }

  await page.goto("/find-assistance?state=XX");
  await expect(page.getByText("We couldn’t find that state", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Product demo" }).click();
  await page.getByRole("link", { name: "Sign in to the demo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Avery J. Morgan" })).toBeVisible();
  await expect(page.getByText(/acct-/)).toBeVisible();
  await page.getByRole("link", { name: /Open applicant demo portal/i }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Avery" })).toBeVisible();
});

test("sign-in checkpoint waits for hydration before accepting clicks under delayed JS", async ({ page }) => {
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await expect(page.getByRole("button", { name: "Google · Demo" })).toBeVisible();
});

test("programme discovery, details, preliminary eligibility, and privacy work accurately", async ({ page }) => {
  await page.goto("/demo-programmes");
  await expect(page.getByRole("heading", { name: "All sample programmes (5)" })).toBeVisible();

  await page.getByLabel("State").selectOption("WA");
  await page.getByLabel("County").selectOption("Harbor County");
  await page.getByRole("button", { name: "Search programmes" }).click();
  await expect(page.getByRole("heading", { name: "Matching sample programmes (1)" })).toBeVisible();
  await expect(page.getByText("Open — Accepting sample drafts")).toBeVisible();

  // Error state on invalid ZIP
  await page.getByLabel("ZIP code (5 digits)").fill("123");
  await page.getByRole("button", { name: "Search programmes" }).click();
  await expect(page.getByRole("heading", { name: "Invalid ZIP code format" })).toBeVisible();

  // Empty state on unserved ZIP
  await page.getByLabel("ZIP code (5 digits)").fill("10001");
  await page.getByRole("button", { name: "Search programmes" }).click();
  await expect(page.getByRole("heading", { name: "No fictional programmes match that location" })).toBeVisible();
  await page.getByRole("button", { name: "Show all sample programmes" }).click();
  await expect(page.getByRole("heading", { name: "All sample programmes (5)" })).toBeVisible();

  // Programme details
  await page.getByRole("link", { name: "Programme details" }).first().click();
  await expect(page.getByRole("heading", { name: "Harbor County Rental Stability Program" })).toBeVisible();

  // Preliminary eligibility screening: blank income rejected, explicit 0 accepted, over-cap notice shown
  await page.getByRole("link", { name: "Check preliminary eligibility" }).click();

  await page.getByLabel("Sample monthly gross income (USD)").fill("");
  await page.getByRole("button", { name: "Check sample eligibility" }).click();
  await expect(page.getByRole("heading", { name: "Check your sample entries" })).toBeVisible();
  await expect(page.getByText(/between \$0 and \$50,000/)).toBeVisible();

  await page.getByLabel("Sample monthly gross income (USD)").fill("0");
  await page.getByLabel("Estimated past-due rent balance (USD)").fill("15000");
  await page.getByRole("button", { name: "Check sample eligibility" }).click();
  await expect(page.getByRole("heading", { name: /Preliminary demonstration match/ })).toBeVisible();
  await expect(page.getByText(/not an official government eligibility determination/)).toBeVisible();
  await expect(page.getByText(/Advertised award cap notice:.*\$9,000 demo award cap/)).toBeVisible();

  // Privacy page accuracy
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Server-side draft storage" })).toBeVisible();
  await expect(page.getByText("hb_draft_session").first()).toBeVisible();
  await expect(page.getByText("hb_account_session").first()).toBeVisible();
  await expect(page.getByText(".housingbridge/drafts.sqlite")).toBeVisible();
  await expect(page.getByText(/demo directory also uses URL parameters.*ZIP code/i)).toBeVisible();
  await expect(page.getByText(/Expired draft sessions and their linked draft records are removed/i)).toBeVisible();
});

test("discovery ZIP input survives a delayed earlier county navigation", async ({ page }) => {
  await page.goto("/demo-programmes");
  await page.route("**/demo-programmes?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });

  await page.getByLabel("State").selectOption("WA");
  await page.getByLabel("County").selectOption("Harbor County");
  await page.getByRole("button", { name: "Search programmes" }).click();
  await expect(page.getByRole("heading", { name: "Matching sample programmes (1)" })).toBeVisible();

  await page.getByLabel("ZIP code (5 digits)").fill("123");
  await page.waitForTimeout(500);
  await expect(page.getByLabel("ZIP code (5 digits)")).toHaveValue("123");

  await page.getByRole("button", { name: "Search programmes" }).click();
  await expect(page.getByRole("heading", { name: "Invalid ZIP code format" })).toBeVisible();
});

test("verification progress and support work with sample data", async ({ page }) => {
  await page.goto("/applicant/identity-verification");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "60");
  await page.getByLabel("Simulated identity verification result").selectOption("Complete");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "100");
  await page.getByRole("button", { name: "Support", exact: true }).click();
  await page.getByRole("button", { name: "Speak to an agent" }).click();
  await page.getByRole("button", { name: "Send sample offline request" }).click();
  await expect(page.getByRole("log")).toContainText("Sample offline request recorded");
});

test("all listed portal sections load and unknown routes return 404", async ({ page }) => {
  test.slow();
  await page.goto("/demo-portals");
  const portals = await page.locator("main ul a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
  expect(portals).toHaveLength(5);
  for (const portal of portals) {
    await page.goto(portal);
    const links = await page.locator(".sidebar nav a").evaluateAll((items) => items.map((item) => (item as HTMLAnchorElement).href));
    for (const link of links) {
      expect((await page.goto(link))?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  }
  const unknownResponse = await page.goto("/agency/unknown-section");
  expect(unknownResponse?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page unavailable" })).toBeVisible();
});

test("a sandbox draft survives reload, stays private, enforces session bindings on save/submit/reset, and submits", async ({
  browser,
  page,
}) => {
  test.slow();
  // Start Harbor draft (revision 0) and open stale copies before agency switch
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible({ timeout: 10_000 });

  const staleSaveTab = await page.context().newPage();
  await staleSaveTab.goto("/applicant/new-application");
  await expect(staleSaveTab.getByText("Sample agency Harbor County")).toBeVisible();

  const staleResetTab = await page.context().newPage();
  await staleResetTab.goto("/applicant/new-application");
  await expect(staleResetTab.getByText("Sample agency Harbor County")).toBeVisible();

  const staleSubmitTab = await page.context().newPage();
  await staleSubmitTab.goto("/applicant/new-application");
  await expect(staleSubmitTab.getByText("Sample agency Harbor County")).toBeVisible();

  // Switch agency in primary tab to Cedar City (replacement session at revision 0)
  await page.getByRole("button", { name: "Start over / switch agency" }).click();
  await page.getByLabel("Sample agency").selectOption("cedar");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await expect(page.getByText("Sample agency Cedar City")).toBeVisible();

  // Stale save tab -> rejected with conflict alert, Cedar remains untouched
  await staleSaveTab.getByLabel("Months of outstanding rent").selectOption("2");
  await staleSaveTab.getByLabel("Reason for requesting help").selectOption("lost-income");
  await staleSaveTab.getByRole("button", { name: "Save draft" }).click();
  await expect(
    staleSaveTab.getByText(/changed in another tab or was already submitted/i)
  ).toBeVisible({ timeout: 15_000 });
  await staleSaveTab.close();

  // Stale reset tab -> rejected with conflict alert, Cedar session & cookie remain intact
  await staleResetTab.getByRole("button", { name: "Start over / switch agency" }).click();
  await expect(
    staleResetTab.getByText(/changed in another tab or was already submitted/i)
  ).toBeVisible({ timeout: 15_000 });
  await staleResetTab.close();

  // Stale submit tab -> rejected with conflict alert, Cedar remains untouched
  await staleSubmitTab.getByLabel("Months of outstanding rent").selectOption("2");
  await staleSubmitTab.getByLabel("Reason for requesting help").selectOption("lost-income");
  await staleSubmitTab.getByLabel("Sample household size").selectOption("2");
  await staleSubmitTab.getByLabel("Synthetic monthly household income").selectOption("2000-3500");
  await staleSubmitTab.getByLabel("Sample past-due rent balance (USD, 1–25,000)").fill("2000");
  await staleSubmitTab.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
  await staleSubmitTab.getByLabel("Synthetic landlord / property preset").selectOption("harbor-oak");
  await staleSubmitTab.getByLabel(/synthetic prototype draft/i).check();
  await staleSubmitTab.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(
    staleSubmitTab.getByText(/changed in another tab or was already submitted/i)
  ).toBeVisible({ timeout: 15_000 });
  await staleSubmitTab.close();

  // Replacement Cedar draft remains intact and untouched
  await page.reload();
  await expect(page.getByText("Sample agency Cedar City")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("");

  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible();

  // Missing and malformed sessionOwner bindings on reset must not clear the active draft
  await page.evaluate(() => {
    const input = document.querySelector('form button[class*="compact"]')?.closest("form")?.querySelector('input[name="sessionOwner"]');
    input?.remove();
  });
  await page.getByRole("button", { name: "Start over / switch agency" }).click();
  await expect(page.getByText("Choose values allowed by this sample agency.")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");

  await page.evaluate(() => {
    const input = document.querySelector('form button[class*="compact"]')?.closest("form")?.querySelector('input[name="sessionOwner"]') as HTMLInputElement | null;
    if (input) input.value = "malformed-session-owner";
  });
  await page.getByRole("button", { name: "Start over / switch agency" }).click();
  await expect(page.getByText("Choose values allowed by this sample agency.")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");

  await page.reload();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
  await page.getByRole("link", { name: "Español" }).click();
  await expect(page.getByLabel("Meses de alquiler pendiente")).toHaveValue("3");

  // Session isolation across contexts
  const other = await browser.newContext();
  try {
    const guest = await other.newPage();
    await guest.goto(page.url());
    await expect(guest.getByRole("button", { name: "Iniciar un borrador de demostración" })).toBeVisible();
    await expect(guest.getByText("Referencia del borrador")).toHaveCount(0);
  } finally {
    await other.close();
  }

  // Switch back to English, verify same-session stale-edit protection, incomplete submit check, and simulate submission
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.getByRole("button", { name: "Save draft" })).toBeVisible({ timeout: 15_000 });

  const secondTab = await page.context().newPage();
  await secondTab.goto("/applicant/new-application");
  await expect(secondTab.getByLabel("Months of outstanding rent")).toHaveValue("3");

  await page.getByLabel("Reason for requesting help").selectOption("lost-income");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  await secondTab.getByLabel("Months of outstanding rent").selectOption("2");
  await secondTab.getByRole("button", { name: "Save draft" }).click();
  await expect(
    secondTab.getByText(/changed in another tab or was already submitted/i)
  ).toBeVisible({ timeout: 15_000 });
  await secondTab.close();

  await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(page.getByText(/Complete all required sample fields/i)).toBeVisible();

  await page.getByLabel("Sample household size").selectOption("2");
  await page.getByLabel("Synthetic monthly household income").selectOption("2000-3500");
  await page.getByLabel("Sample past-due rent balance (USD, 1–25,000)").fill("3100");
  await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
  await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
  await page.getByLabel(/synthetic prototype draft/i).check();
  await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();

  await expect(page.getByText("Sample application submitted (Demo).", { exact: true })).toBeVisible();
  await expect(page.getByText("Simulated submission confirmation")).toBeVisible();
  await expect(page.getByText(/HB-SIM-/)).toBeVisible();

  await page.getByRole("link", { name: "My applications" }).click();
  await expect(page.getByText("Your browser session draft")).toBeVisible();
  await expect(page.getByText("Submitted (Demo)")).toBeVisible();

  // Valid reset from submitted state works cleanly
  await page.getByRole("link", { name: "View simulated confirmation" }).click();
  await page.getByRole("button", { name: "Start a new sample draft" }).click();
  await expect(page.getByRole("button", { name: "Start a demo draft" })).toBeVisible();
});

test("floating Support trigger works on mobile, tablet, and desktop without obstructing controls", async ({
  page,
}, testInfo) => {
  test.slow();
  // Mobile (375x812) and Tablet (768x1024): floating Support visible on initial load, clear of controls
  for (const vp of [
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // /demo-programmes at scrollY = 0 (original overlap position)
    await page.goto("/demo-programmes");
    await page.evaluate(() => window.scrollTo(0, 0));
    const supportBtn = page.getByRole("button", { name: "Support", exact: true });
    await expect(supportBtn).toBeVisible();
    const supportBoxFind = await supportBtn.boundingBox();
    const countySelect = page.getByLabel("County");
    await expect(countySelect).toBeVisible();
    const countyBox = await countySelect.boundingBox();
    expect(supportBoxFind).not.toBeNull();
    expect(countyBox).not.toBeNull();
    if (supportBoxFind && countyBox) {
      expect(supportBoxFind.y + supportBoxFind.height).toBeLessThanOrEqual(vp.height);
      expect(supportBoxFind.x + supportBoxFind.width).toBeLessThanOrEqual(vp.width);
      expect(rectsOverlap(countyBox, supportBoxFind), `${vp.name} Support overlaps County at y=0`).toBe(false);
    }
    await countySelect.focus();
    const focusedCountyBox = await countySelect.boundingBox();
    const supportAfterFocus = await supportBtn.boundingBox();
    if (focusedCountyBox && supportAfterFocus) {
      expect(rectsOverlap(focusedCountyBox, supportAfterFocus), `${vp.name} Support overlaps focused County`).toBe(false);
    }
    await countySelect.selectOption("Harbor County");
    await expect(countySelect).toHaveValue("Harbor County");
    if (vp.name === "mobile") {
      await page.screenshot({ path: testInfo.outputPath("mobile-find-assistance.png") });
    }

    // /program-details?program=harbor at scrollY = 0 (original overlap position)
    await page.goto("/program-details?program=harbor");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(supportBtn).toBeVisible();
    const supportBoxDetails = await supportBtn.boundingBox();
    const oakridgeLink = page.getByRole("link", { name: "Oakridge Metro Tenant Assistance" });
    await expect(oakridgeLink).toBeVisible();
    const oakridgeBox = await oakridgeLink.boundingBox();
    expect(supportBoxDetails).not.toBeNull();
    expect(oakridgeBox).not.toBeNull();
    if (supportBoxDetails && oakridgeBox) {
      expect(rectsOverlap(oakridgeBox, supportBoxDetails), `${vp.name} Support overlaps Oakridge at y=0`).toBe(false);
    }
    if (vp.name === "mobile") {
      await page.screenshot({ path: testInfo.outputPath("mobile-program-details.png") });
    }
    await oakridgeLink.click();
    await expect(page.getByRole("heading", { name: "Oakridge Metro Tenant Assistance" })).toBeVisible();
  }

  // Touch/click, keyboard Enter, Escape dismissal, and focus return check on mobile (375x812) and desktop (1280x800)
  for (const vp of [
    { name: "mobile", width: 375, height: 812 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/demo-programmes");
    const supportBtn = page.getByRole("button", { name: "Support", exact: true });

    // Keyboard activation, Escape dismissal, and focus return
    await supportBtn.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: "HousingBridge support" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("region", { name: "HousingBridge support" })).toHaveCount(0);
    await expect(supportBtn).toBeFocused();

    // Pointer/tap activation and minimize focus return
    await supportBtn.click();
    await expect(page.getByRole("region", { name: "HousingBridge support" })).toBeVisible();
    await page.getByRole("button", { name: "Minimize chat" }).click();
    await expect(page.getByRole("region", { name: "HousingBridge support" })).toHaveCount(0);
    await expect(supportBtn).toBeFocused();
  }

  // Overflow, focus clearance, and bottom-of-page clearance across all 3 viewports
  const viewports = [
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1280, height: 800 },
  ];
  const routes = [
    "/demo-programmes",
    "/program-details?program=harbor",
    "/eligibility",
    "/applicant/new-application",
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const route of routes) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `${vp.name} overflow on ${route}`).toBe(false);

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const supportBox = await page.getByRole("button", { name: "Support", exact: true }).boundingBox();
      expect(supportBox).not.toBeNull();
      const bottomBoxes = await page.locator("footer a, main button:not(.support button), main a.button").evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: el.textContent?.trim() ?? "",
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
          };
        })
      );
      for (const box of bottomBoxes) {
        if (!supportBox || box.width === 0 || box.height === 0) continue;
        expect(
          rectsOverlap(box, supportBox),
          `${vp.name} support button overlaps "${box.text}" on ${route}`
        ).toBe(false);
      }
    }
  }
});

test("desktop floating Support stays clear of controls at 901, 1024, and 1280 widths", async ({
  page,
}, testInfo) => {
  async function assertUnobscuredAndClickable(
    locator: ReturnType<typeof page.locator>,
    label: string
  ) {
    await expect(locator).toBeVisible();
    const supportBtn = page.getByRole("button", { name: "Support", exact: true });
    await expect(supportBtn).toBeVisible();
    const supportBox = await supportBtn.boundingBox();
    const targetBox = await locator.boundingBox();
    expect(supportBox, `${label}: Support boundingBox`).not.toBeNull();
    expect(targetBox, `${label}: target boundingBox`).not.toBeNull();
    if (supportBox && targetBox) {
      expect(rectsOverlap(targetBox, supportBox), `${label}: Support overlaps target`).toBe(false);
    }

    await locator.focus();
    const focusedTargetBox = await locator.boundingBox();
    const focusedSupportBox = await supportBtn.boundingBox();
    expect(focusedTargetBox).not.toBeNull();
    expect(focusedSupportBox).not.toBeNull();
    if (focusedTargetBox && focusedSupportBox) {
      expect(
        rectsOverlap(focusedTargetBox, focusedSupportBox),
        `${label}: Support overlaps focused target`
      ).toBe(false);

      const hitIsTarget = await locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        return hit === el || el.contains(hit);
      });
      expect(hitIsTarget, `${label}: elementFromPoint obscured`).toBe(true);
    }
  }

  // 1) 901 x 800, demo landing page at initial load — Browse all sample programmes
  await page.setViewportSize({ width: 901, height: 800 });
  await page.goto("/demo-portals");
  await page.evaluate(() => window.scrollTo(0, 0));
  const browseAllLink = page.getByRole("link", { name: "Browse all sample programmes" });
  await assertUnobscuredAndClickable(browseAllLink, "901x800 homepage Browse all");
  await page.screenshot({ path: testInfo.outputPath("desktop-901-home.png") });
  await browseAllLink.click();
  await expect(page).toHaveURL(/\/demo-programmes/, { timeout: 15_000 });

  // 2) 1024 x 800, /demo-programmes while scrolling — Check eligibility
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/demo-programmes");
  const checkEligLink = page.getByRole("link", { name: "Check eligibility" }).first();
  await expect(checkEligLink).toBeVisible();
  const supportBox1024 = await page.getByRole("button", { name: "Support", exact: true }).boundingBox();
  const eligBoxInitial = await checkEligLink.boundingBox();
  if (supportBox1024 && eligBoxInitial) {
    await page.evaluate((delta) => window.scrollBy(0, delta), eligBoxInitial.y - supportBox1024.y);
  }
  await assertUnobscuredAndClickable(checkEligLink, "1024x800 discovery Check eligibility");
  await page.screenshot({ path: testInfo.outputPath("desktop-1024-directory.png") });
  await checkEligLink.click();
  await expect(page).toHaveURL(/\/eligibility/);

  // 3) 1280 x 800, /program-details?program=harbor at intermediate scroll — Demo portals in footer
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/program-details?program=harbor");
  const demoPortalsLink = page.locator("footer").getByRole("link", { name: "Product demo" });
  await expect(demoPortalsLink).toBeVisible();
  const supportBox1280 = await page.getByRole("button", { name: "Support", exact: true }).boundingBox();
  const demoBoxInitial = await demoPortalsLink.boundingBox();
  if (supportBox1280 && demoBoxInitial) {
    await page.evaluate((delta) => window.scrollBy(0, delta), demoBoxInitial.y - supportBox1280.y);
  }
  await assertUnobscuredAndClickable(demoPortalsLink, "1280x800 harbor details Demo portals");
  await page.screenshot({ path: testInfo.outputPath("desktop-1280-footer.png") });
  await demoPortalsLink.click();
  await expect(page).toHaveURL(/\/demo-portals/);
});

test("sandbox account onboarding, simulated verification, reload, sign-out revocation, fresh enrolment, stale bindings, context isolation, and draft separation", async ({
  browser,
  page,
}) => {
  test.slow();

  // 1. Direct signed-out access to protected routes requires sign-in
  for (const protectedPath of ["/account", "/verify-email", "/verify-phone", "/sessions"]) {
    await page.goto(protectedPath);
    await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/);
    await expect(page.getByText(/Sign in required/i)).toBeVisible();
  }

  // 2. Keep an anonymous draft session separate in the same browser context
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible();

  // 3. Prepare a second signed-out /sign-in tab BEFORE enrolling to test stale enrolment guard
  const staleEnrollTab = await page.context().newPage();
  await staleEnrollTab.goto("/sign-in");
  await expect(staleEnrollTab.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await staleEnrollTab.getByRole("button", { name: "Continue past demo check" }).click();
  await staleEnrollTab.getByLabel("Synthetic account preset").selectOption("jordan-lee");
  await staleEnrollTab.getByRole("button", { name: "Google · Demo" }).click();

  // 4. Register a new synthetic account and complete simulated email + phone verification
  await page.goto("/register");
  await expect(
    page.getByText(/use a single-use sandbox return key on Sign in.*key loss recovery is deferred/i)
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Create fresh sample account" }).click();

  await expect(page).toHaveURL(/\/verify-email/);
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/\/verify-phone/);
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/\/account/);

  await expect(page.getByRole("heading", { name: "Avery J. Morgan" })).toBeVisible();
  await expect(page.getByText("30% onboarding")).toBeVisible();
  const accountIdText = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(accountIdText).toMatch(/^acct-[0-9a-f-]{36}$/i);

  // Stale enrolment tab must NOT silently replace the active Avery session
  await staleEnrollTab.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(staleEnrollTab).toHaveURL(/\/sign-in\?reason=active-session/);
  await expect(staleEnrollTab.getByText(/Signed in as Avery J\. Morgan/i)).toBeVisible();
  await expect(staleEnrollTab.getByText(accountIdText)).toBeVisible();
  await expect(staleEnrollTab.getByRole("button", { name: "Start fresh sample account" })).toHaveCount(0);
  await staleEnrollTab.close();

  // Verify HttpOnly & SameSite attributes on hb_account_session cookie
  const contextCookies = await page.context().cookies();
  const acctCookie = contextCookies.find((c) => c.name === "hb_account_session");
  const draftCookie = contextCookies.find((c) => c.name === "hb_draft_session");
  expect(acctCookie).toBeDefined();
  expect(acctCookie?.httpOnly).toBe(true);
  expect(acctCookie?.sameSite).toBe("Lax");
  expect(draftCookie).toBeDefined();
  expect(acctCookie?.value).not.toBe(draftCookie?.value);

  // Repeat confirmation on /account is harmless and keeps Verified state
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page.getByText(/already verified/i)).toBeVisible();
  await expect(page.getByText("30% onboarding")).toBeVisible();

  // Reload persistence
  await page.reload();
  await expect(page.getByText(accountIdText)).toBeVisible();
  await expect(page.getByText("30% onboarding")).toBeVisible();

  // 5. Independent browser context using the SAME preset gets its own account ID & isolated state
  const secondContext = await browser.newContext();
  try {
    const secondPage = await secondContext.newPage();
    await secondPage.goto("/account");
    await expect(secondPage).toHaveURL(/\/sign-in\?reason=signin-required/);

    await secondPage.goto("/register");
    await secondPage.getByRole("button", { name: "Continue past demo check" }).click();
    await secondPage.getByLabel("Synthetic account preset").selectOption("avery-morgan");
    await secondPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await secondPage.getByRole("button", { name: "Create fresh sample account" }).click();
    await expect(secondPage).toHaveURL(/\/verify-email/);
    await secondPage.goto("/account");
    await expect(secondPage.getByRole("heading", { name: "Avery J. Morgan" })).toBeVisible();
    await expect(secondPage.locator("dd", { hasText: "Applicant" })).toBeVisible();
    await expect(secondPage.getByText("10% onboarding")).toBeVisible();
    const secondAccountId = (await secondPage.locator("dl code").first().textContent())?.trim() ?? "";
    expect(secondAccountId).toMatch(/^acct-[0-9a-f-]{36}$/i);
    expect(secondAccountId).not.toBe(accountIdText);
  } finally {
    await secondContext.close();
  }

  // 6. Open stale tabs for the current Avery session before signing out & enrolling a fresh account
  const staleAccountTab = await page.context().newPage();
  await staleAccountTab.goto("/account");
  await expect(staleAccountTab.getByText(accountIdText)).toBeVisible();

  const staleVerifyTab = await page.context().newPage();
  await staleVerifyTab.goto("/verify-email");
  await expect(staleVerifyTab.getByText(accountIdText)).toBeVisible();

  const staleSessionsTab = await page.context().newPage();
  await staleSessionsTab.goto("/sessions");
  await expect(staleSessionsTab.getByText(accountIdText)).toBeVisible();

  // 7. Sign out revokes server-side session; reload and direct access require sign-in
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/);
  await expect(page.getByText(/signed out.*revoked/i)).toBeVisible();

  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/);

  // 8. Fresh enrolment after sign-out using the SAME preset starts a brand-new unverified account
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  await expect(page.getByText("10% onboarding")).toBeVisible();
  const freshAccountId = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(freshAccountId).toMatch(/^acct-[0-9a-f-]{36}$/i);
  expect(freshAccountId).not.toBe(accountIdText);
  const freshCookieBeforeStale = (await page.context().cookies()).find(
    (c) => c.name === "hb_account_session"
  )?.value;
  expect(freshCookieBeforeStale).toBeDefined();

  // 9. Submitting stale verify, stale revoke, and stale sign-out tabs must NOT alter or sign out freshAccountId
  await staleVerifyTab.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(staleVerifyTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await staleVerifyTab.close();

  await staleSessionsTab.getByRole("button", { name: /revoke current/i }).click();
  await expect(staleSessionsTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await staleSessionsTab.close();

  await staleAccountTab.getByRole("button", { name: "Sign out" }).click();
  await expect(staleAccountTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await staleAccountTab.close();

  // Fresh session cookie, ID, and unverified status remain completely intact
  await page.reload();
  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByText(freshAccountId)).toBeVisible();
  await expect(page.getByText("10% onboarding")).toBeVisible();
  const freshCookieAfterStale = (await page.context().cookies()).find(
    (c) => c.name === "hb_account_session"
  )?.value;
  expect(freshCookieAfterStale).toBe(freshCookieBeforeStale);

  // 10. Anonymous draft remains intact and separate after all account lifecycle transitions
  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("sandbox return key issuance, single-use return sign-in, revocation, and draft separation", async ({
  page,
}) => {
  test.slow();

  // 1. Keep an anonymous draft session separate in the same browser context
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 2. Enroll Avery and verify sample email + phone to reach 30% onboarding
  await page.goto("/register");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Create fresh sample account" }).click();

  await expect(page).toHaveURL(/\/verify-email/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/\/verify-phone/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await expect(page.getByText("30% onboarding")).toBeVisible();
  const accountIdText = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(accountIdText).toMatch(/^acct-[0-9a-f-]{36}$/i);

  // 3. Issue a single-use return key (displayed once with server expiry, disappears on reload) and replace it
  await expect(page.getByText(/valid for 7 days/i)).toBeVisible();
  await expect(page.getByText("None issued")).toBeVisible();
  const issueBeforeMs = Date.now();
  await page.getByRole("button", { name: "Generate sandbox return key" }).click();
  const keyLocator = page.getByTestId("issued-return-key");
  await expect(keyLocator).toBeVisible();
  const firstReturnKey = (await keyLocator.textContent())?.trim() ?? "";
  expect(firstReturnKey).toMatch(/^HBRK(?:-[A-F0-9]{8}){4}$/);
  expect(page.url()).not.toContain(firstReturnKey);
  const expiryLocator = page.getByTestId("issued-return-key-expiry");
  await expect(expiryLocator).toBeVisible();
  const firstExpiryText = (await expiryLocator.textContent())?.trim() ?? "";
  expect(firstExpiryText).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  const firstExpiryMs = Date.parse(firstExpiryText);
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  expect(firstExpiryMs - issueBeforeMs).toBeGreaterThan(sevenDaysMs - 120_000);
  expect(firstExpiryMs - issueBeforeMs).toBeLessThan(sevenDaysMs + 120_000);
  await expect(page.getByText("Unused key active")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("issued-return-key")).toHaveCount(0);
  await expect(page.getByTestId("issued-return-key-expiry")).toHaveCount(0);
  await expect(page.getByText("Unused key active")).toBeVisible();

  await page.getByRole("button", { name: "Replace sandbox return key" }).click();
  await expect(keyLocator).toBeVisible();
  await expect(expiryLocator).toBeVisible();
  const replacementReturnKey = (await keyLocator.textContent())?.trim() ?? "";
  expect(replacementReturnKey).toMatch(/^HBRK(?:-[A-F0-9]{8}){4}$/);
  expect(replacementReturnKey).not.toBe(firstReturnKey);
  const replacementExpiryText = (await expiryLocator.textContent())?.trim() ?? "";
  expect(Date.parse(replacementExpiryText)).toBeGreaterThanOrEqual(firstExpiryMs);

  // Open stale /account tab for Avery before signing out
  const staleAccountTab = await page.context().newPage();
  await staleAccountTab.goto("/account");
  await expect(staleAccountTab.getByText(accountIdText)).toBeVisible();

  // 4. Sign out, verify revoked prior key & public account ID fail generically,
  // and verify fresh same-preset enrolment creates a separate unverified account without consuming key
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.getByLabel("Sandbox return key").fill(firstReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page.getByText("Invalid or already-used sandbox return key.")).toBeVisible();
  expect(page.url()).not.toContain(firstReturnKey);

  await page.getByLabel("Sandbox return key").fill(accountIdText);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page.getByText("Invalid or already-used sandbox return key.")).toBeVisible();

  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  const freshAccountId = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(freshAccountId).not.toBe(accountIdText);
  await expect(page.getByText("10% onboarding")).toBeVisible();

  // Stale return-key issuance from Avery's signed-out tab must fail cleanly without touching freshAccountId
  await staleAccountTab.getByRole("button", { name: "Replace sandbox return key" }).click();
  await expect(staleAccountTab.getByText(/No sandbox return key was issued/i)).toBeVisible();
  await staleAccountTab.close();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  // 5. Keep a stale signed-out /sign-in tab open before returning via replacement key
  const staleReturnTab = await page.context().newPage();
  await staleReturnTab.goto("/sign-in");
  await expect(staleReturnTab.getByRole("button", { name: "Return with sandbox key" })).toBeVisible();

  await page.getByLabel("Sandbox return key").fill(replacementReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });
  expect(page.url()).not.toContain(replacementReturnKey);
  await expect(
    page.getByText("Returned to your existing sandbox account with a fresh server session.")
  ).toBeVisible();
  await expect(page.getByText(accountIdText)).toBeVisible();
  await expect(page.getByText("30% onboarding")).toBeVisible();
  await expect(page.getByText("None issued")).toBeVisible();

  // 6. Issue a third key and verify the stale /sign-in tab cannot overwrite the active session or consume the key
  await page.getByRole("button", { name: "Generate sandbox return key" }).click();
  const thirdReturnKey = (await page.getByTestId("issued-return-key").textContent())?.trim() ?? "";
  expect(thirdReturnKey).toMatch(/^HBRK(?:-[A-F0-9]{8}){4}$/);

  await staleReturnTab.getByLabel("Sandbox return key").fill(thirdReturnKey);
  await staleReturnTab.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(staleReturnTab).toHaveURL(/\/sign-in\?reason=active-session/, { timeout: 15_000 });
  await expect(staleReturnTab.getByText(/Signed in as Avery J\. Morgan/i)).toBeVisible();
  await expect(staleReturnTab.getByText(accountIdText)).toBeVisible();
  await expect(staleReturnTab.getByRole("button", { name: "Return with sandbox key" })).toHaveCount(0);
  await staleReturnTab.close();

  // Active key wasn't consumed by blocked active-session attempt; reload confirms Unused key active
  await page.reload();
  await expect(page.getByText("Unused key active")).toBeVisible();

  // 7. Sign out, consume thirdReturnKey once, then verify second use fails generically
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByLabel("Sandbox return key").fill(thirdReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });
  await expect(page.getByText(accountIdText)).toBeVisible();
  await expect(page.getByText("30% onboarding")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByLabel("Sandbox return key").fill(thirdReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page.getByText("Invalid or already-used sandbox return key.")).toBeVisible();

  // 8. Privacy disclosure and anonymous draft separation remain intact
  await page.goto("/privacy");
  await expect(page.getByText(/account_return_keys/i)).toBeVisible();
  await expect(page.getByText(/valid for 7 days/i)).toBeVisible();

  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant and landlord workspaces enforce role access, persist reversible tour state per account, and keep demos and drafts separate", async ({
  browser,
  page,
}) => {
  test.slow();

  // 1. Signed-out access to protected workspaces redirects to sign-in
  for (const workspacePath of ["/workspace", "/workspace/applicant", "/workspace/landlord"]) {
    await page.goto(workspacePath);
    await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });
    await expect(page.getByText(/Sign in required/i)).toBeVisible();
  }

  // 2. Keep an anonymous draft session separate and verify public demo portals stay open
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  await page.goto("/applicant");
  await expect(page.getByRole("heading", { name: "Welcome, Avery" })).toBeVisible();
  await page.goto("/landlord");
  await expect(page.getByRole("heading", { name: "Tenant assistance requests" })).toBeVisible();

  // 3. Enroll Avery (Applicant), follow /account workspace link, toggle tour state, and verify wrong-role page denial (403)
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const averyId = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(averyId).toMatch(/^acct-/);
  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Applicant sandbox workspace" })).toBeVisible();
  await expect(page.getByText(averyId).first()).toBeVisible();
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Not completed");

  // Two-tab idempotent save: repeating "Mark workspace tour complete" from another tab keeps Completed
  const repeatCompleteTab = await page.context().newPage();
  await repeatCompleteTab.goto("/workspace/applicant");
  await expect(
    repeatCompleteTab.getByRole("button", { name: "Mark workspace tour complete" })
  ).toBeVisible();

  await page.getByRole("button", { name: "Mark workspace tour complete" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\?notice=tour-completed/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Completed");
  await expect(page.getByTestId("workspace-tour-badge")).toHaveText("Workspace tour complete");
  await expect(page.getByTestId("workspace-tour-updated")).not.toHaveText("Not updated yet");
  const completedTimestamp =
    (await page.getByTestId("workspace-tour-updated").textContent())?.trim() ?? "";

  await repeatCompleteTab.getByRole("button", { name: "Mark workspace tour complete" }).click();
  await expect(repeatCompleteTab).toHaveURL(/\/workspace\/applicant\?notice=tour-completed/, {
    timeout: 15_000,
  });
  await expect(repeatCompleteTab.getByTestId("workspace-tour-status")).toHaveText("Completed");
  await expect(repeatCompleteTab.getByTestId("workspace-tour-updated")).toHaveText(
    completedTimestamp
  );
  await repeatCompleteTab.close();

  await page.reload();
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Completed");

  // Two-tab idempotent reset: repeating "Mark workspace tour incomplete" from another tab keeps Not completed
  const repeatResetTab = await page.context().newPage();
  await repeatResetTab.goto("/workspace/applicant");
  await expect(
    repeatResetTab.getByRole("button", { name: "Mark workspace tour incomplete" })
  ).toBeVisible();

  await page.getByRole("button", { name: "Mark workspace tour incomplete" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\?notice=tour-reset/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Not completed");
  const resetTimestamp =
    (await page.getByTestId("workspace-tour-updated").textContent())?.trim() ?? "";

  await repeatResetTab.getByRole("button", { name: "Mark workspace tour incomplete" }).click();
  await expect(repeatResetTab).toHaveURL(/\/workspace\/applicant\?notice=tour-reset/, {
    timeout: 15_000,
  });
  await expect(repeatResetTab.getByTestId("workspace-tour-status")).toHaveText("Not completed");
  await expect(repeatResetTab.getByTestId("workspace-tour-updated")).toHaveText(resetTimestamp);
  await repeatResetTab.close();

  await page.getByRole("button", { name: "Mark workspace tour complete" }).click();
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Completed");

  // Wrong-role page read: Applicant accessing /workspace/landlord gets 403 Access denied
  const applicantDeniedResponse = await page.goto("/workspace/landlord");
  expect(applicantDeniedResponse?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await expect(page.getByText(/required role for this protected workspace/i)).toBeVisible();

  await page.getByRole("link", { name: "Open your sandbox account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Completed");

  // 4. Isolation between two accounts with the same role (Jordan Lee vs Avery Morgan)
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    const jordanId = (await jordanPage.locator("dl code").first().textContent())?.trim() ?? "";
    expect(jordanId).not.toBe(averyId);

    await jordanPage.getByRole("link", { name: "Open protected applicant workspace" }).click();
    await expect(jordanPage).toHaveURL(/\/workspace\/applicant/, { timeout: 15_000 });
    await expect(jordanPage.getByText(jordanId).first()).toBeVisible();
    await expect(jordanPage.getByTestId("workspace-tour-status")).toHaveText("Not completed");
  } finally {
    await jordanContext.close();
  }

  // Keep a stale applicant workspace tab open before switching the browser to a landlord account
  const staleApplicantTab = await page.context().newPage();
  await staleApplicantTab.goto("/workspace/applicant");
  await expect(staleApplicantTab.getByRole("button", { name: "Mark workspace tour incomplete" })).toBeVisible();

  // 5. Sign out Avery, enroll Taylor (Landlord), test wrong-role action denial & landlord workspace
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const taylorId = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(taylorId).not.toBe(averyId);

  // Wrong-role action denial: submitting stale applicant action while signed in as Landlord returns 403 Access denied
  const actionResponsePromise = staleApplicantTab.waitForResponse(
    (res) => res.request().method() === "POST" && res.url().includes("/workspace/applicant")
  );
  await staleApplicantTab.getByRole("button", { name: "Mark workspace tour incomplete" }).click();
  const actionResponse = await actionResponsePromise;
  expect(actionResponse.status()).toBe(403);
  await expect(staleApplicantTab.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await staleApplicantTab.close();

  // Wrong-role page read: Landlord accessing /workspace/applicant gets 403 Access denied
  const landlordDeniedResponse = await page.goto("/workspace/applicant");
  expect(landlordDeniedResponse?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  // Open Landlord protected workspace via /account link and toggle tour state
  await page.goto("/account");
  await page.getByRole("link", { name: "Open protected landlord workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/landlord/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Landlord sandbox workspace" })).toBeVisible();
  await expect(page.getByText(taylorId).first()).toBeVisible();
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Not completed");

  await page.getByRole("button", { name: "Mark workspace tour complete" }).click();
  await expect(page).toHaveURL(/\/workspace\/landlord\?notice=tour-completed/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Completed");

  await page.getByRole("button", { name: "Mark workspace tour incomplete" }).click();
  await expect(page).toHaveURL(/\/workspace\/landlord\?notice=tour-reset/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-tour-status")).toHaveText("Not completed");

  // 6. Stale same-role form submission after signing out & enrolling a fresh Landlord preserves active workspace state
  const staleLandlordTab = await page.context().newPage();
  await staleLandlordTab.goto("/workspace/landlord");
  await expect(staleLandlordTab.getByRole("button", { name: "Mark workspace tour complete" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await staleLandlordTab.getByRole("button", { name: "Mark workspace tour complete" }).click();
  await expect(staleLandlordTab).toHaveURL(/\/workspace\/landlord\?notice=stale-session/, { timeout: 15_000 });
  await expect(staleLandlordTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await expect(staleLandlordTab.getByTestId("workspace-tour-status")).toHaveText("Not completed");
  await staleLandlordTab.close();

  // 7. Privacy disclosure and anonymous draft separation remain intact
  await page.goto("/privacy");
  await expect(page.getByText(/account_workspace_state/i)).toBeVisible();

  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant profile saves synthetic sections, reaches 60%, denies landlords, isolates applicants, and keeps public demo and drafts separate", async ({
  browser,
  page,
}) => {
  test.slow();

  // 1. Signed-out visitor accessing protected profile redirects to sign-in
  await page.goto("/workspace/applicant/profile");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });
  await expect(page.getByText(/Sign in required/i)).toBeVisible();

  // 2. Public demo profile, preliminary eligibility, and anonymous drafts remain accessible & separate
  await page.goto("/applicant/my-profile");
  await expect(page.getByRole("heading", { name: "Profile completion" })).toBeVisible();
  await expect(page.getByText("60%", { exact: true })).toBeVisible();

  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 3. Enroll Avery (Applicant), navigate from protected applicant workspace, and test partial -> 60% -> revision + reload
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  const averyId = (await page.locator("dl code").first().textContent())?.trim() ?? "";
  expect(averyId).toMatch(/^acct-/);

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-profile-percent")).toHaveText("10% of 100% profile completion");

  await page.getByRole("link", { name: "Edit synthetic applicant profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Applicant synthetic profile" })).toBeVisible();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("10%");
  await expect(page.getByTestId("applicant-profile-revision")).toHaveText("v0");
  await expect(page.getByTestId("step-status-identityDocumentVerification")).toHaveText("Incomplete");
  await expect(page.getByTestId("step-status-identityOwnershipVerification")).toHaveText("Incomplete");

  // Two-tab concurrency guard: open Tab B at v0 before Tab A saves personal information
  const tabB = await page.context().newPage();
  await tabB.goto("/workspace/applicant/profile");
  await expect(tabB.getByTestId("applicant-profile-revision")).toHaveText("v0");

  // Save personal information (+15%) in Tab A -> v1 (25%)
  await page.getByLabel("Synthetic personal information preset (15%)").selectOption("household-avery");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("25%");
  await expect(page.getByTestId("applicant-profile-revision")).toHaveText("v1");

  // Submitting location from older v0 form in Tab B rejects with conflict and preserves Tab A's save
  await tabB.getByLabel("Synthetic residential location preset (10%)").selectOption("wa-harbor");
  await tabB.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(tabB).toHaveURL(/\/workspace\/applicant\/profile\?notice=conflict/, { timeout: 15_000 });
  await expect(tabB.getByText(/updated in another tab/i)).toBeVisible();
  await expect(tabB.getByTestId("applicant-profile-revision")).toHaveText("v1");
  await expect(tabB.getByLabel("Synthetic personal information preset (15%)")).toHaveValue(
    "household-avery"
  );

  // Confirm Tab A's saved personal information survives reload
  await page.reload();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("25%");
  await expect(page.getByLabel("Synthetic personal information preset (15%)")).toHaveValue(
    "household-avery"
  );
  await expect(page.getByLabel("Synthetic residential location preset (10%)")).toHaveValue("");

  // Refresh Tab B cleanly, then save location (+10%) -> preserves BOTH personal information & location at v2 (35%)
  await tabB.goto("/workspace/applicant/profile");
  await expect(tabB.getByTestId("applicant-profile-revision")).toHaveText("v1");
  await expect(tabB.getByLabel("Synthetic personal information preset (15%)")).toHaveValue(
    "household-avery"
  );
  await tabB.getByLabel("Synthetic residential location preset (10%)").selectOption("wa-harbor");
  await tabB.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(tabB).toHaveURL(/\/workspace\/applicant\/profile\?notice=saved/, { timeout: 15_000 });
  await expect(tabB.getByTestId("applicant-profile-percent")).toHaveText("35%");
  await expect(tabB.getByTestId("applicant-profile-revision")).toHaveText("v2");
  await expect(tabB.getByLabel("Synthetic personal information preset (15%)")).toHaveValue(
    "household-avery"
  );
  await expect(tabB.getByLabel("Synthetic residential location preset (10%)")).toHaveValue(
    "wa-harbor"
  );
  await tabB.close();

  // Save setup preset (+5%) in Tab A after reloading to v2 -> 40%
  await page.reload();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("35%");
  await page.getByLabel("Synthetic profile setup preset (5%)").selectOption("en-accessible");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("40%");
  await expect(page.getByTestId("applicant-profile-revision")).toHaveText("v3");
  await expect(page.getByTestId("step-status-personalInformation")).toHaveText("Complete");
  await expect(page.getByTestId("step-status-residentialAddress")).toHaveText("Complete");
  await expect(page.getByTestId("step-status-profileSetup")).toHaveText("Complete");

  // Confirm sample email (+10%) & phone (+10%) on /account -> reaches 60% maximum in Phase 4A
  await page.goto("/account");
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/notice=email-verified/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/notice=phone-verified/, { timeout: 15_000 });

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page.getByTestId("workspace-profile-percent")).toHaveText("60% of 100% profile completion");
  await page.getByRole("link", { name: "Edit synthetic applicant profile" }).click();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("60%");
  await expect(page.getByTestId("step-status-identityDocumentVerification")).toHaveText("Incomplete");

  await page.reload();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("60%");
  await expect(page.getByLabel("Synthetic personal information preset (15%)")).toHaveValue(
    "household-avery"
  );
  await expect(page.getByLabel("Synthetic residential location preset (10%)")).toHaveValue(
    "wa-harbor"
  );
  await expect(page.getByLabel("Synthetic profile setup preset (5%)")).toHaveValue("en-accessible");

  // Revise residential location back to Not completed -> drops accurately to 50%, then restore to 60%
  await page.getByLabel("Synthetic residential location preset (10%)").selectOption("");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("50%");
  await page.getByLabel("Synthetic residential location preset (10%)").selectOption("wa-harbor");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("60%");

  // 4. Isolation between two applicant accounts (Jordan Lee stays at 10% empty)
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    await jordanPage.getByRole("link", { name: "Open protected applicant workspace" }).click();
    await jordanPage.getByRole("link", { name: "Edit synthetic applicant profile" }).click();
    await expect(jordanPage).toHaveURL(/\/workspace\/applicant\/profile/, { timeout: 15_000 });
    await expect(jordanPage.getByTestId("applicant-profile-percent")).toHaveText("10%");
    await expect(jordanPage.getByLabel("Synthetic personal information preset (15%)")).toHaveValue("");
    await expect(jordanPage.getByLabel("Synthetic residential location preset (10%)")).toHaveValue("");
    await expect(jordanPage.getByLabel("Synthetic profile setup preset (5%)")).toHaveValue("");

    await jordanPage
      .getByLabel("Synthetic personal information preset (15%)")
      .selectOption("household-jordan");
    await jordanPage.getByRole("button", { name: "Save synthetic profile" }).click();
    await expect(jordanPage.getByTestId("applicant-profile-percent")).toHaveText("25%");
  } finally {
    await jordanContext.close();
  }

  // Avery remains unaffected at 60%
  await page.reload();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("60%");

  // Keep two stale applicant profile tabs for landlord denial & stale same-role protection
  const staleLandlordActionTab = await page.context().newPage();
  await staleLandlordActionTab.goto("/workspace/applicant/profile");
  await expect(staleLandlordActionTab.getByRole("button", { name: "Save synthetic profile" })).toBeVisible();

  const staleSameRoleTab = await page.context().newPage();
  await staleSameRoleTab.goto("/workspace/applicant/profile");
  await expect(staleSameRoleTab.getByRole("button", { name: "Save synthetic profile" })).toBeVisible();

  // 5. Sign out Avery, enroll Taylor (Landlord), verify 403 Access denied on page & save action
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const deniedProfileResponse = await page.goto("/workspace/applicant/profile");
  expect(deniedProfileResponse?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const deniedActionPromise = staleLandlordActionTab.waitForResponse(
    (res) => res.request().method() === "POST" && res.url().includes("/workspace/applicant/profile")
  );
  await staleLandlordActionTab.getByRole("button", { name: "Save synthetic profile" }).click();
  const deniedActionResponse = await deniedActionPromise;
  expect(deniedActionResponse.status()).toBe(403);
  await expect(staleLandlordActionTab.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await staleLandlordActionTab.close();

  // Sign out Taylor, enroll fresh Avery, and verify stale same-role submission does not overwrite new account
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await staleSameRoleTab.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(staleSameRoleTab).toHaveURL(/\/workspace\/applicant\/profile\?notice=stale-session/, {
    timeout: 15_000,
  });
  await expect(staleSameRoleTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await expect(staleSameRoleTab.getByTestId("applicant-profile-percent")).toHaveText("10%");
  await expect(
    staleSameRoleTab.getByLabel("Synthetic personal information preset (15%)")
  ).toHaveValue("");
  await staleSameRoleTab.close();

  // 6. Verify separate eligibility screener, privacy disclosure, and intact anonymous draft
  await page.goto("/eligibility");
  await expect(page.getByRole("heading", { name: "Preliminary eligibility", exact: true })).toBeVisible();

  await page.goto("/privacy");
  await expect(page.getByText("applicant_profiles", { exact: true })).toBeVisible();

  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant application details save and update the percentage progress bar", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  await page.goto("/workspace/applicant/profile");
  await page.getByLabel("Synthetic first name").fill("Avery");
  await page.getByLabel("Synthetic last name").fill("Morgan");
  await page.getByLabel("Synthetic date of birth").fill("1988-04-12");
  await page.getByLabel("Synthetic phone number").fill("202-555-0100");
  await page.getByLabel("State of residence").selectOption("NE");
  await page.getByLabel("Synthetic residential address").fill("123 Sample Street, Lincoln");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("35%");
  await expect(page.getByTestId("applicant-profile-progress")).toHaveAttribute("aria-valuetext", "35% complete");
  await expect(page.getByTestId("step-status-personalInformation")).toHaveText("Complete");
  await expect(page.getByTestId("step-status-residentialAddress")).toHaveText("Complete");
});

test("protected simulated identity verification persists scenarios across reload, scores 20% only when verified up to 100%, denies landlords, isolates applicants, and keeps public demo and drafts separate", async ({
  browser,
  page,
}) => {
  test.slow();

  // 1. Signed-out visitor visiting protected identity page redirects to sign-in
  await page.goto("/workspace/applicant/identity");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });
  await expect(page.getByText(/Sign in required/i)).toBeVisible();

  // 2. Public identity verification demo & anonymous drafts remain accessible & separate
  await page.goto("/applicant/identity-verification");
  await expect(page.getByLabel("Simulated identity verification result")).toBeVisible();

  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 3. Enroll Avery, reach 60% profile completion, then navigate from profile -> simulated identity verification
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/notice=email-verified/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/notice=phone-verified/, { timeout: 15_000 });

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await page.getByRole("link", { name: "Edit synthetic applicant profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile/, { timeout: 15_000 });

  await page.getByLabel("Synthetic personal information preset (15%)").selectOption("household-avery");
  await page.getByLabel("Synthetic residential location preset (10%)").selectOption("wa-harbor");
  await page.getByLabel("Synthetic profile setup preset (5%)").selectOption("en-email");
  await page.getByRole("button", { name: "Save synthetic profile" }).click();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("60%");

  await page.getByRole("link", { name: "Open simulated identity verification" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/identity/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Simulated identity verification" })).toBeVisible();
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("60%");
  await expect(page.getByTestId("identity-revision")).toHaveText("v0");

  // Pending + Manual review persist after reload and contribute 0% (stays 60%)
  await page
    .getByLabel("Identity document verification scenario (20% when verified)")
    .selectOption("pending");
  await page
    .getByLabel("Identity ownership verification scenario (20% when verified)")
    .selectOption("manual-review");
  await page.getByRole("button", { name: "Save simulated verification scenarios" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/identity\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("60%");
  await expect(page.getByTestId("identity-revision")).toHaveText("v1");
  await expect(page.getByTestId("identity-step-status-identityDocumentVerification")).toHaveText(
    "Pending"
  );
  await expect(page.getByTestId("identity-step-status-identityOwnershipVerification")).toHaveText(
    "Manual review"
  );

  await page.reload();
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("60%");
  await expect(
    page.getByLabel("Identity document verification scenario (20% when verified)")
  ).toHaveValue("pending");
  await expect(
    page.getByLabel("Identity ownership verification scenario (20% when verified)")
  ).toHaveValue("manual-review");

  // One verified + one unsuccessful -> 80% (+20%)
  await page
    .getByLabel("Identity document verification scenario (20% when verified)")
    .selectOption("verified");
  await page
    .getByLabel("Identity ownership verification scenario (20% when verified)")
    .selectOption("unsuccessful");
  await page.getByRole("button", { name: "Save simulated verification scenarios" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/identity\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("80%");
  await expect(page.getByTestId("identity-step-status-identityDocumentVerification")).toHaveText(
    "Verified"
  );
  await expect(page.getByTestId("identity-step-status-identityOwnershipVerification")).toHaveText(
    "Unsuccessful"
  );

  // Verifying both steps -> 100%, persisting across reload and reflected on profile & workspace
  await page
    .getByLabel("Identity ownership verification scenario (20% when verified)")
    .selectOption("verified");
  await page.getByRole("button", { name: "Save simulated verification scenarios" }).click();
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("100%");

  await page.reload();
  await expect(page.getByTestId("identity-profile-percent")).toHaveText("100%");
  await page.getByRole("link", { name: "Back to synthetic applicant profile" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/profile/, { timeout: 15_000 });
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("100%");
  await expect(page.getByTestId("profile-identity-weight")).toHaveText("40% / 40% verified");
  await expect(page.getByTestId("step-status-identityDocumentVerification")).toHaveText("Verified");
  await expect(page.getByTestId("step-status-identityOwnershipVerification")).toHaveText("Verified");

  // 4. Two-context isolation between two applicant accounts (Jordan Lee stays empty / 10%)
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    await jordanPage.goto("/workspace/applicant/identity");
    await expect(jordanPage.getByTestId("identity-profile-percent")).toHaveText("10%");
    await expect(jordanPage.getByTestId("identity-revision")).toHaveText("v0");
    await expect(
      jordanPage.getByLabel("Identity document verification scenario (20% when verified)")
    ).toHaveValue("incomplete");
    await expect(
      jordanPage.getByLabel("Identity ownership verification scenario (20% when verified)")
    ).toHaveValue("incomplete");

    await jordanPage
      .getByLabel("Identity document verification scenario (20% when verified)")
      .selectOption("pending");
    await jordanPage
      .getByLabel("Identity ownership verification scenario (20% when verified)")
      .selectOption("verified");
    await jordanPage.getByRole("button", { name: "Save simulated verification scenarios" }).click();
    await expect(jordanPage.getByTestId("identity-profile-percent")).toHaveText("30%");
  } finally {
    await jordanContext.close();
  }

  // Avery still shows 100%
  await page.reload();
  await expect(page.getByTestId("applicant-profile-percent")).toHaveText("100%");

  // Keep two stale tabs on /workspace/applicant/identity for landlord action denial & stale same-role check
  const staleLandlordActionTab = await page.context().newPage();
  await staleLandlordActionTab.goto("/workspace/applicant/identity");
  await expect(
    staleLandlordActionTab.getByRole("button", { name: "Save simulated verification scenarios" })
  ).toBeVisible();

  const staleSameRoleTab = await page.context().newPage();
  await staleSameRoleTab.goto("/workspace/applicant/identity");
  await expect(
    staleSameRoleTab.getByRole("button", { name: "Save simulated verification scenarios" })
  ).toBeVisible();

  // 5. Sign out Avery, enroll Taylor (Landlord), verify 403 Access denied on page read & POST action
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const deniedIdentityResponse = await page.goto("/workspace/applicant/identity");
  expect(deniedIdentityResponse?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const deniedActionPromise = staleLandlordActionTab.waitForResponse(
    (res) => res.request().method() === "POST" && res.url().includes("/workspace/applicant/identity")
  );
  await staleLandlordActionTab
    .getByRole("button", { name: "Save simulated verification scenarios" })
    .click();
  const deniedActionResponse = await deniedActionPromise;
  expect(deniedActionResponse.status()).toBe(403);
  await expect(staleLandlordActionTab.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await staleLandlordActionTab.close();

  // Stale same-role submission after enrolling fresh Avery does not mutate fresh Avery
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await staleSameRoleTab
    .getByRole("button", { name: "Save simulated verification scenarios" })
    .click();
  await expect(staleSameRoleTab).toHaveURL(/\/workspace\/applicant\/identity\?notice=stale-session/, {
    timeout: 15_000,
  });
  await expect(staleSameRoleTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await expect(staleSameRoleTab.getByTestId("identity-profile-percent")).toHaveText("10%");
  await expect(
    staleSameRoleTab.getByLabel("Identity document verification scenario (20% when verified)")
  ).toHaveValue("incomplete");
  await staleSameRoleTab.close();

  // 6. Verify separate eligibility screener, privacy disclosure, and intact anonymous draft
  await page.goto("/eligibility");
  await expect(
    page.getByRole("heading", { name: "Preliminary eligibility", exact: true })
  ).toBeVisible();

  await page.goto("/privacy");
  await expect(page.getByText("applicant_identity_verifications", { exact: true })).toBeVisible();

  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant draft saves sample details per agency, handles two-tab conflicts, resumes via return key, denies landlords, and isolates accounts and anonymous drafts", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Signed-out visitor visiting protected draft redirects to sign-in
  await page.goto("/workspace/applicant/draft");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });
  await expect(page.getByText(/Sign in required/i)).toBeVisible();

  // 2. Keep an anonymous draft session separate at /applicant/new-application
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 3. Enroll Avery (Applicant), issue a return key for resume test, then open protected draft from workspace
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Generate sandbox return key" }).click();
  const averyReturnKey =
    (await page.getByTestId("issued-return-key").textContent())?.trim() ?? "";
  expect(averyReturnKey).toMatch(/^HBRK-/);

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant/, { timeout: 15_000 });
  await expect(page.getByTestId("workspace-draft-status")).toHaveText("Not started");
  await page.getByRole("link", { name: "Open protected draft workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft/, { timeout: 15_000 });

  // Waitlist/closed programmes (Mesa Verde, Bayview) are excluded; choose Cedar City and start draft
  await expect(
    page.locator('#protected-draft-agency option[value="mesa"]')
  ).toHaveCount(0);
  await expect(
    page.locator('#protected-draft-agency option[value="bayview"]')
  ).toHaveCount(0);
  await page.getByLabel("Supported fictional programme", { exact: true }).selectOption("cedar");
  await page.getByRole("button", { name: "Start protected sample draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/, {
    timeout: 15_000,
  });
  await expect(page.getByTestId("account-draft-agency")).toHaveText("Cedar City");
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v1");
  await expect(page.locator("#acct-draft-months option")).toHaveCount(4); // unset + 1..3
  await expect(page.locator("#acct-draft-reason option")).toHaveCount(2); // unset + lost-income
  const averyDraftId = (await page.getByTestId("account-draft-id").textContent())?.trim() ?? "";
  expect(averyDraftId).toMatch(/^[0-9a-f-]{36}$/i);

  // Two-tab concurrency guard: open Tab B at v1 before Tab A saves
  const tabB = await page.context().newPage();
  await tabB.goto("/workspace/applicant/draft");
  await expect(tabB.getByTestId("account-draft-revision")).toHaveText("v1");

  // Save in Tab A -> v2
  await page.getByLabel("Sample household size").selectOption("2");
  await page.getByLabel("Months of outstanding rent").selectOption("2");
  await page.getByLabel("Reason for requesting help").selectOption("lost-income");
  await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("1800");
  await page.getByRole("button", { name: "Save protected draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v2");

  // Submitting older v1 form from Tab B shows conflict and preserves Tab A's v2 save
  await tabB.getByLabel("Months of outstanding rent").selectOption("3");
  await tabB.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("900");
  await tabB.getByRole("button", { name: "Save protected draft" }).click();
  await expect(tabB).toHaveURL(/\/workspace\/applicant\/draft\?notice=conflict/, {
    timeout: 15_000,
  });
  await expect(tabB.getByText(/changed in another tab/i)).toBeVisible();
  await expect(tabB.getByTestId("account-draft-revision")).toHaveText("v2");
  await expect(tabB.getByLabel("Sample household size")).toHaveValue("2");
  await expect(tabB.getByLabel("Months of outstanding rent")).toHaveValue("2");
  await expect(tabB.getByLabel("Sample past-due rent balance (USD, 0–25,000)")).toHaveValue("1800");

  // Reload Tab A -> confirm v2 data survived
  await page.reload();
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v2");
  await expect(page.getByLabel("Sample household size")).toHaveValue("2");
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("2");
  await expect(page.getByLabel("Sample past-due rent balance (USD, 0–25,000)")).toHaveValue("1800");

  // Refresh Tab B to v2, update income band & arrears -> v3, keeping earlier fields intact
  await tabB.goto("/workspace/applicant/draft");
  await expect(tabB.getByTestId("account-draft-revision")).toHaveText("v2");
  await tabB.getByLabel("Synthetic monthly household income").selectOption("under-2000");
  await tabB.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2100");
  await tabB.getByRole("button", { name: "Save protected draft" }).click();
  await expect(tabB).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });
  await expect(tabB.getByTestId("account-draft-revision")).toHaveText("v3");
  await expect(tabB.getByLabel("Sample household size")).toHaveValue("2");
  await expect(tabB.getByLabel("Months of outstanding rent")).toHaveValue("2");
  await expect(tabB.getByLabel("Synthetic monthly household income")).toHaveValue("under-2000");
  await expect(tabB.getByLabel("Sample past-due rent balance (USD, 0–25,000)")).toHaveValue("2100");
  await tabB.close();

  // 4. Sign out and resume exact Cedar City v3 draft via sandbox return key
  await page.reload();
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v3");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.goto("/workspace/applicant/draft");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });

  await page.getByLabel("Sandbox return key").fill(averyReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page.getByTestId("workspace-draft-status")).toHaveText(/Cedar City · \d+%/);
  await page.getByRole("link", { name: "Open protected draft workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft/, { timeout: 15_000 });
  await expect(page.getByTestId("account-draft-id")).toHaveText(averyDraftId);
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v3");
  await expect(page.getByLabel("Sample household size")).toHaveValue("2");
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("2");
  await expect(page.getByLabel("Synthetic monthly household income")).toHaveValue("under-2000");
  await expect(page.getByLabel("Sample past-due rent balance (USD, 0–25,000)")).toHaveValue("2100");

  // 5. Isolation between two applicant accounts (Jordan Lee starts Oakridge separately)
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    await jordanPage.goto("/workspace/applicant/draft");
    await expect(
      jordanPage.getByRole("heading", { name: "Choose a supported fictional programme" })
    ).toBeVisible();
    await jordanPage
      .getByLabel("Supported fictional programme", { exact: true })
      .selectOption("oakridge");
    await jordanPage.getByRole("button", { name: "Start protected sample draft" }).click();
    await expect(jordanPage.getByTestId("account-draft-agency")).toHaveText("Oakridge County");
    const jordanDraftId =
      (await jordanPage.getByTestId("account-draft-id").textContent())?.trim() ?? "";
    expect(jordanDraftId).not.toBe(averyDraftId);

    await jordanPage.getByLabel("Months of outstanding rent").selectOption("4");
    await jordanPage.getByLabel("Reason for requesting help").selectOption("unexpected-expense");
    await jordanPage.getByRole("button", { name: "Save protected draft" }).click();
    await expect(jordanPage.getByTestId("account-draft-revision")).toHaveText("v2");
  } finally {
    await jordanContext.close();
  }

  // Avery's Cedar City v3 draft remains untouched
  await page.reload();
  await expect(page.getByTestId("account-draft-id")).toHaveText(averyDraftId);
  await expect(page.getByTestId("account-draft-agency")).toHaveText("Cedar City");
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v3");

  // Open stale draft tabs before signing out to Landlord & fresh Avery
  const staleLandlordActionTab = await page.context().newPage();
  await staleLandlordActionTab.goto("/workspace/applicant/draft");
  await expect(staleLandlordActionTab.getByRole("button", { name: "Save protected draft" })).toBeVisible();

  const staleSameRoleTab = await page.context().newPage();
  await staleSameRoleTab.goto("/workspace/applicant/draft");
  await expect(staleSameRoleTab.getByRole("button", { name: "Save protected draft" })).toBeVisible();

  // 6. Enroll Taylor (Landlord), verify 403 Access denied on draft page & POST action
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const deniedDraftResponse = await page.goto("/workspace/applicant/draft");
  expect(deniedDraftResponse?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const deniedActionPromise = staleLandlordActionTab.waitForResponse(
    (res) => res.request().method() === "POST" && res.url().includes("/workspace/applicant/draft")
  );
  await staleLandlordActionTab.getByRole("button", { name: "Save protected draft" }).click();
  const deniedActionResponse = await deniedActionPromise;
  expect(deniedActionResponse.status()).toBe(403);
  await expect(staleLandlordActionTab.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await staleLandlordActionTab.close();

  // Stale same-role submission after enrolling fresh Avery must not start or mutate fresh Avery's draft
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  await staleSameRoleTab.getByRole("button", { name: "Save protected draft" }).click();
  await expect(staleSameRoleTab).toHaveURL(/\/workspace\/applicant\/draft\?notice=stale-session/, {
    timeout: 15_000,
  });
  await expect(staleSameRoleTab.getByText(/earlier or signed-out session/i)).toBeVisible();
  await expect(
    staleSameRoleTab.getByRole("heading", { name: "Choose a supported fictional programme" })
  ).toBeVisible();
  await staleSameRoleTab.close();

  // 7. Verify eligibility screener remains separate, privacy documents account_application_drafts, and anonymous draft stays intact
  await page.goto("/eligibility");
  await expect(
    page.getByRole("heading", { name: "Preliminary eligibility", exact: true })
  ).toBeVisible();

  await page.goto("/privacy");
  await expect(page.getByText("account_application_drafts", { exact: true })).toBeVisible();

  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant draft review enforces incomplete, stale, and duplicate submissions and restricts receipts to the submitting owner", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Signed-out visitors to protected review and receipt redirect to sign-in
  await page.goto("/workspace/applicant/draft/review");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });
  await page.goto("/workspace/applicant/draft/receipt");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });

  // 2. Keep an anonymous draft session separate at /applicant/new-application
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 3. Enroll Avery (Applicant), issue a return key, and start Cedar City draft
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  const reviewAccountId = await verifySampleApplicant(page, "reviewed");

  await page.getByRole("button", { name: "Generate sandbox return key" }).click();
  const averyReturnKey =
    (await page.getByTestId("issued-return-key").textContent())?.trim() ?? "";
  expect(averyReturnKey).toMatch(/^HBRK-/);

  await page.goto("/workspace/applicant/draft");
  await page.getByLabel("Supported fictional programme", { exact: true }).selectOption("cedar");
  await page.getByRole("button", { name: "Start protected sample draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/, {
    timeout: 15_000,
  });
  const averyDraftId = (await page.getByTestId("account-draft-id").textContent())?.trim() ?? "";
  expect(averyDraftId).toMatch(/^[0-9a-f-]{36}$/i);

  // Incomplete draft submission is rejected (missing required fields)
  await page.getByRole("link", { name: "Review & simulated submit" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\/review/, { timeout: 15_000 });
  await expect(page.getByTestId("review-missing-fields")).toBeVisible();
  await expect(page.getByText("Reviewed without approval", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit sample application (Demo)" })).toBeDisabled();
  await setSampleProofbenchStatus(page, reviewAccountId, "approved");
  await page.reload();
  await expect(page.getByRole("button", { name: "Submit sample application (Demo)" })).toBeEnabled();
  await page
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();
  await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\/review\?notice=incomplete/, {
    timeout: 15_000,
  });

  // Fill all 7 draft fields and save (v2)
  await page.getByRole("link", { name: "Edit draft details" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft/, { timeout: 15_000 });
  await page.getByLabel("Months of outstanding rent").selectOption("2");
  await page.getByLabel("Reason for requesting help").selectOption("lost-income");
  await page.getByLabel("Sample household size").selectOption("2");
  await page.getByLabel("Synthetic monthly household income").selectOption("under-2000");
  await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("1800");
  await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
  await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
  await page.getByRole("button", { name: "Save protected draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });

  // Submitting without checking the declaration box is also rejected as incomplete
  await page.getByRole("link", { name: "Review & simulated submit" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\/review/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\/review\?notice=incomplete/, {
    timeout: 15_000,
  });

  // 4. Stale review submission check: open Tab B at v2 while Tab A edits & saves v3
  const staleReviewTab = await page.context().newPage();
  await staleReviewTab.goto("/workspace/applicant/draft/review");
  await expect(staleReviewTab.getByTestId("summary-draft-months")).toHaveText("2");

  await page.goto("/workspace/applicant/draft");
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
  await page.getByRole("button", { name: "Save protected draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v3");

  await staleReviewTab
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();
  await staleReviewTab.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(staleReviewTab).toHaveURL(/\/workspace\/applicant\/draft\/review\?notice=conflict/, {
    timeout: 15_000,
  });
  await expect(staleReviewTab.getByTestId("summary-draft-months")).toHaveText("3");
  await expect(staleReviewTab.getByTestId("summary-draft-rent-arrears")).toHaveText("$2,400");

  // 5. Duplicate submission check + capture stale landlord submit tab at v3 BEFORE submitting
  const duplicateSubmitTab = await page.context().newPage();
  await duplicateSubmitTab.goto("/workspace/applicant/draft/review");
  await expect(duplicateSubmitTab.getByTestId("summary-draft-rent-arrears")).toHaveText("$2,400");

  const staleLandlordSubmitTab = await page.context().newPage();
  await staleLandlordSubmitTab.goto("/workspace/applicant/draft/review");
  await staleLandlordSubmitTab
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();

  await staleReviewTab
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();
  await staleReviewTab.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(staleReviewTab).toHaveURL(
    new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}&notice=submitted`),
    { timeout: 15_000 }
  );
  const confirmationCode =
    (await staleReviewTab.getByTestId("account-receipt-code").textContent())?.trim() ?? "";
  const submittedAt =
    (await staleReviewTab.getByTestId("account-receipt-submitted-at").textContent())?.trim() ?? "";
  expect(confirmationCode).toMatch(/^HB-SIM-[A-F0-9]{8}$/);
  expect(submittedAt.length).toBeGreaterThan(10);
  await staleReviewTab.close();

  // Duplicate submit from second v3 review tab returns same receipt & code without creating a second submission
  await duplicateSubmitTab
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();
  await duplicateSubmitTab.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(duplicateSubmitTab).toHaveURL(
    new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}&notice=already-submitted`),
    { timeout: 15_000 }
  );
  await expect(duplicateSubmitTab.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
  await expect(duplicateSubmitTab.getByTestId("account-receipt-submitted-at")).toHaveText(
    submittedAt
  );
  await duplicateSubmitTab.close();

  // Submitted draft is now read-only at /workspace/applicant/draft
  await page.goto("/workspace/applicant/draft");
  await expect(page.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
  await expect(page.getByRole("button", { name: "Save protected draft" })).toHaveCount(0);

  // 6. Sign out Avery -> confirm receipt requires sign-in -> return via key -> reopen receipt
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.goto(`/workspace/applicant/draft/receipt?id=${averyDraftId}`);
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });

  await page.getByLabel("Sandbox return key").fill(averyReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });

  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page.getByTestId("workspace-draft-status")).toHaveText(
    "Cedar City · Submitted (Demo)"
  );
  await page.getByRole("link", { name: "View submitted receipt" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}`),
    { timeout: 15_000 }
  );
  await expect(page.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
  await expect(page.getByTestId("account-receipt-submitted-at")).toHaveText(submittedAt);
  await expect(page.getByTestId("summary-draft-months")).toHaveText("3");
  await expect(page.getByTestId("summary-draft-rent-arrears")).toHaveText("$2,400");
  await expect(page.getByTestId("summary-draft-declaration")).toHaveText(
    "Confirmed (Synthetic prototype)"
  );

  // 7. Owner-only receipt access: another applicant (Jordan) gets 403 on Avery's receipt URL & sees no receipt on /receipt
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    const crossOwnerReceipt = await jordanPage.goto(
      `/workspace/applicant/draft/receipt?id=${averyDraftId}`
    );
    expect(crossOwnerReceipt?.status()).toBe(403);
    await expect(jordanPage.getByRole("heading", { name: "Access denied" })).toBeVisible();

    await jordanPage.goto("/workspace/applicant/draft/receipt");
    await expect(
      jordanPage.getByRole("heading", { name: "No submitted sample application for this account yet" })
    ).toBeVisible();
  } finally {
    await jordanContext.close();
  }

  // Landlord (Taylor) gets 403 on review GET, receipt GET, and stale submit POST
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
  await page.getByRole("button", { name: "Email and password · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });

  const landlordReviewRes = await page.goto("/workspace/applicant/draft/review");
  expect(landlordReviewRes?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const landlordReceiptRes = await page.goto(
    `/workspace/applicant/draft/receipt?id=${averyDraftId}`
  );
  expect(landlordReceiptRes?.status()).toBe(403);
  await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

  const deniedPostPromise = staleLandlordSubmitTab.waitForResponse(
    (res) =>
      res.request().method() === "POST" && res.url().includes("/workspace/applicant/draft/review")
  );
  await staleLandlordSubmitTab
    .getByRole("button", { name: "Submit sample application (Demo)" })
    .click();
  const deniedPostRes = await deniedPostPromise;
  expect(deniedPostRes.status()).toBe(403);
  await expect(staleLandlordSubmitTab.getByRole("heading", { name: "Access denied" })).toBeVisible();
  await staleLandlordSubmitTab.close();

  // 8. Anonymous draft session at /applicant/new-application stays intact
  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected applicant draft checklist attaches and removes sample documents, enforces stale edits and account isolation, and keeps submitted receipts immutable", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Preserve anonymous draft session separately
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 2. Enroll Avery (Applicant), issue a return key, and start Cedar City draft
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Start fresh sample account" }).click();
  await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
  await verifySampleApplicant(page);

  await page.getByRole("button", { name: "Generate sandbox return key" }).click();
  const averyReturnKey =
    (await page.getByTestId("issued-return-key").textContent())?.trim() ?? "";
  expect(averyReturnKey).toMatch(/^HBRK-/);

  await page.goto("/workspace/applicant/draft");
  await page.getByLabel("Supported fictional programme", { exact: true }).selectOption("cedar");
  await page.getByRole("button", { name: "Start protected sample draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/, {
    timeout: 15_000,
  });
  const averyDraftId = (await page.getByTestId("account-draft-id").textContent())?.trim() ?? "";
  expect(averyDraftId).toMatch(/^[0-9a-f-]{36}$/i);

  // Shows Cedar City's fictional requirements with no real file upload input
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.getByText("Sample lease agreement within Cedar City limits")).toBeVisible();
  await expect(page.getByText("Synthetic income verification or benefit notice")).toBeVisible();
  await expect(page.getByText("Written past-due rent notice (demo)")).toBeVisible();
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("0 / 3 attached");

  // 3. Attach and remove sample documents & verify reload persistence
  await page.getByRole("button", { name: "Attach Sample Cedar Lease" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=doc-attached/, {
    timeout: 15_000,
  });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v2");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("1 / 3 attached");
  await expect(page.getByTestId("draft-doc-status-cedar-sample-lease")).toHaveText(
    "Attached (Sample fixture)"
  );

  await page.getByRole("button", { name: "Attach Sample Past-Due Notice" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=doc-attached/, {
    timeout: 15_000,
  });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v3");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("2 / 3 attached");

  await page.getByRole("button", { name: "Remove Sample Cedar Lease" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=doc-removed/, {
    timeout: 15_000,
  });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v4");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("1 / 3 attached");
  await expect(page.getByTestId("draft-doc-status-cedar-sample-lease")).toHaveText(
    "Optional · Not attached"
  );
  await expect(page.getByTestId("draft-doc-status-cedar-sample-notice")).toHaveText(
    "Attached (Sample fixture)"
  );

  await page.reload();
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v4");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("1 / 3 attached");
  await expect(page.getByTestId("draft-doc-status-cedar-sample-notice")).toHaveText(
    "Attached (Sample fixture)"
  );

  // 4. Stale-edit rejection on two-tab checklist change
  const staleChecklistTab = await page.context().newPage();
  await staleChecklistTab.goto("/workspace/applicant/draft");
  await expect(staleChecklistTab.getByTestId("account-draft-revision")).toHaveText("v4");

  await page.getByRole("button", { name: "Attach Synthetic Income Notice" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=doc-attached/, {
    timeout: 15_000,
  });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v5");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("2 / 3 attached");

  await staleChecklistTab.getByRole("button", { name: "Attach Sample Cedar Lease" }).click();
  await expect(staleChecklistTab).toHaveURL(/\/workspace\/applicant\/draft\?notice=conflict/, {
    timeout: 15_000,
  });
  await expect(staleChecklistTab.getByTestId("account-draft-revision")).toHaveText("v5");
  await expect(staleChecklistTab.getByTestId("account-draft-doc-count")).toHaveText("2 / 3 attached");
  await expect(
    staleChecklistTab.getByTestId("draft-doc-status-cedar-sample-lease")
  ).toHaveText("Optional · Not attached");
  await staleChecklistTab.close();

  // 5. Account isolation: second applicant (Jordan) attaches a Harbor fixture independently
  const jordanContext = await browser.newContext();
  try {
    const jordanPage = await jordanContext.newPage();
    await jordanPage.goto("/sign-in");
    await expect(jordanPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await jordanPage.getByRole("button", { name: "Continue past demo check" }).click();
    await jordanPage.getByLabel("Synthetic account preset").selectOption("jordan-lee");
    await jordanPage.getByRole("button", { name: "Login.gov · Demo" }).click();
    await jordanPage.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(jordanPage).toHaveURL(/\/account/, { timeout: 15_000 });

    await jordanPage.goto("/workspace/applicant/draft");
    await jordanPage.getByLabel("Supported fictional programme", { exact: true }).selectOption("harbor");
    await jordanPage.getByRole("button", { name: "Start protected sample draft" }).click();
    await expect(
      jordanPage.getByText("Sample residential lease or tenancy confirmation")
    ).toBeVisible();
    await jordanPage.getByRole("button", { name: "Attach Sample Lease Agreement" }).click();
    await expect(jordanPage.getByTestId("account-draft-doc-count")).toHaveText("1 / 3 attached");
    await expect(jordanPage.getByTestId("draft-doc-status-harbor-sample-lease")).toHaveText(
      "Attached (Sample fixture)"
    );
  } finally {
    await jordanContext.close();
  }

  // Avery's Cedar City checklist stays isolated at 2 / 3 attached (v5)
  await page.reload();
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v5");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("2 / 3 attached");

  // 6. Save fields (v6), inspect documents on review, capture stale pre-submit checklist tab, and submit
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByLabel("Reason for requesting help").selectOption("lost-income");
  await page.getByLabel("Sample household size").selectOption("2");
  await page.getByLabel("Synthetic monthly household income").selectOption("under-2000");
  await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
  await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
  await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
  await page.getByRole("button", { name: "Save protected draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });
  await expect(page.getByTestId("account-draft-revision")).toHaveText("v6");
  await expect(page.getByTestId("account-draft-doc-count")).toHaveText("2 / 3 attached");

  const stalePostSubmitDocTab = await page.context().newPage();
  await stalePostSubmitDocTab.goto("/workspace/applicant/draft");
  await expect(stalePostSubmitDocTab.getByTestId("account-draft-revision")).toHaveText("v6");

  await page.getByRole("link", { name: "Review & simulated submit" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\/review/, { timeout: 15_000 });
  await expect(page.getByTestId("summary-draft-document-cedar-sample-income")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-notice")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-lease")).toHaveCount(0);

  await page
    .getByLabel(
      "I understand this is a synthetic prototype draft and not a real assistance application."
    )
    .check();
  await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}&notice=submitted`),
    { timeout: 15_000 }
  );
  const confirmationCode =
    (await page.getByTestId("account-receipt-code").textContent())?.trim() ?? "";
  expect(confirmationCode).toMatch(/^HB-SIM-[A-F0-9]{8}$/);
  await expect(page.getByTestId("summary-draft-document-cedar-sample-income")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-notice")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-lease")).toHaveCount(0);

  // Stale tab attempting to attach a document after submission is rejected & receipt document list stays unchanged
  await stalePostSubmitDocTab.getByRole("button", { name: "Attach Sample Cedar Lease" }).click();
  await expect(stalePostSubmitDocTab).toHaveURL(/\/workspace\/applicant\/draft\?notice=conflict/, {
    timeout: 15_000,
  });
  await expect(
    stalePostSubmitDocTab.getByTestId("summary-draft-document-cedar-sample-income")
  ).toBeVisible();
  await expect(
    stalePostSubmitDocTab.getByTestId("summary-draft-document-cedar-sample-notice")
  ).toBeVisible();
  await expect(
    stalePostSubmitDocTab.getByTestId("summary-draft-document-cedar-sample-lease")
  ).toHaveCount(0);
  await stalePostSubmitDocTab.close();

  // Sign out and return with return key -> receipt still displays exact same 2 attached fixtures
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
  await page.getByLabel("Sandbox return key").fill(averyReturnKey);
  await page.getByRole("button", { name: "Return with sandbox key" }).click();
  await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });

  await page.goto(`/workspace/applicant/draft/receipt?id=${averyDraftId}`);
  await expect(page.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
  await expect(page.getByTestId("summary-draft-document-cedar-sample-income")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-notice")).toBeVisible();
  await expect(page.getByTestId("summary-draft-document-cedar-sample-lease")).toHaveCount(0);

  // 7. Anonymous draft at /applicant/new-application stays intact
  await page.goto("/applicant/new-application");
  await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
});

test("protected sandbox landlord requests share submitted lease and arrears details, enforce owner and landlord isolation, reject duplicate shares and stale responses, and keep receipts immutable", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Signed-out visitor to landlord requests redirects to sign-in; keep anonymous draft separate
  await page.goto("/workspace/landlord/requests");
  await expect(page).toHaveURL(/\/sign-in\?reason=signin-required/, { timeout: 15_000 });

  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  // 2. Enroll Landlord 1 and capture server-generated landlord account ID
  const landlord1Context = await browser.newContext();
  const landlord2Context = await browser.newContext();
  try {
    const landlord1Page = await landlord1Context.newPage();
    await landlord1Page.goto("/sign-in");
    await expect(landlord1Page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await landlord1Page.getByRole("button", { name: "Continue past demo check" }).click();
    await landlord1Page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
    await landlord1Page.getByRole("button", { name: "Email and password · Demo" }).click();
    await landlord1Page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(landlord1Page).toHaveURL(/\/account/, { timeout: 15_000 });

    await landlord1Page.getByRole("link", { name: "Open protected landlord workspace" }).click();
    await expect(landlord1Page).toHaveURL(/\/workspace\/landlord/, { timeout: 15_000 });
    const landlord1Id =
      (await landlord1Page.getByTestId("landlord-account-id").textContent())?.trim() ?? "";
    expect(landlord1Id.length).toBeGreaterThan(10);
    await expect(landlord1Page.getByTestId("workspace-landlord-request-count")).toHaveText(
      "0 linked request(s)"
    );

    // 3. Enroll a second independent Landlord account (Landlord 2)
    const landlord2Page = await landlord2Context.newPage();
    await landlord2Page.goto("/sign-in");
    await expect(landlord2Page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await landlord2Page.getByRole("button", { name: "Continue past demo check" }).click();
    await landlord2Page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
    await landlord2Page.getByRole("button", { name: "Google · Demo" }).click();
    await landlord2Page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(landlord2Page).toHaveURL(/\/account/, { timeout: 15_000 });

    // 4. Enroll Avery (Applicant), attach lease + income fixtures, submit, and share explicitly with Landlord 1
    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await page.getByRole("button", { name: "Continue past demo check" }).click();
    await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
    await page.getByRole("button", { name: "Google · Demo" }).click();
    await page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
    await verifySampleApplicant(page);

    await page.getByRole("button", { name: "Generate sandbox return key" }).click();
    const averyReturnKey =
      (await page.getByTestId("issued-return-key").textContent())?.trim() ?? "";
    expect(averyReturnKey).toMatch(/^HBRK-/);

    await page.goto("/workspace/applicant/draft");
    await page.getByLabel("Supported fictional programme", { exact: true }).selectOption("cedar");
    await page.getByRole("button", { name: "Start protected sample draft" }).click();
    await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/, {
      timeout: 15_000,
    });
    const averyDraftId = (await page.getByTestId("account-draft-id").textContent())?.trim() ?? "";

    await page.getByRole("button", { name: "Attach Sample Cedar Lease" }).click();
    await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=doc-attached/, {
      timeout: 15_000,
    });
    await expect(page.getByTestId("account-draft-revision")).toHaveText("v2");
    await page.getByRole("button", { name: "Attach Synthetic Income Notice" }).click();
    await expect(page.getByTestId("account-draft-revision")).toHaveText("v3", { timeout: 15_000 });

    await page.getByLabel("Months of outstanding rent").selectOption("3");
    await page.getByLabel("Reason for requesting help").selectOption("lost-income");
    await page.getByLabel("Sample household size").selectOption("2");
    await page.getByLabel("Synthetic monthly household income").selectOption("under-2000");
    await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
    await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
    await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
    await page.getByRole("button", { name: "Save protected draft" }).click();
    await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });

    await page.getByRole("link", { name: "Review & simulated submit" }).click();
    await page
      .getByLabel(
        "I understand this is a synthetic prototype draft and not a real assistance application."
      )
      .check();
    await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}&notice=submitted`),
      { timeout: 15_000 }
    );
    const confirmationCode =
      (await page.getByTestId("account-receipt-code").textContent())?.trim() ?? "";
    expect(confirmationCode).toMatch(/^HB-SIM-[A-F0-9]{8}$/);

    // Invalid landlord ID is rejected cleanly
    await page.getByLabel("Target sandbox landlord account ID").fill("not-a-valid-landlord-id");
    await page.getByRole("button", { name: "Share with sandbox landlord" }).click();
    await expect(page).toHaveURL(/notice=invalid-landlord/, { timeout: 15_000 });

    // Capture a second tab on the share form to test duplicate share rejection
    const duplicateShareTab = await page.context().newPage();
    await duplicateShareTab.goto(`/workspace/applicant/draft/receipt?id=${averyDraftId}`);

    await page.getByLabel("Target sandbox landlord account ID").fill(landlord1Id);
    await page.getByRole("button", { name: "Share with sandbox landlord" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/workspace/applicant/draft/receipt\\?id=${averyDraftId}&notice=shared`),
      { timeout: 15_000 }
    );
    await expect(page.getByTestId("applicant-landlord-request-status")).toHaveText(
      "Pending landlord review"
    );
    const requestId =
      (await page.getByTestId("applicant-landlord-request-id").textContent())?.trim() ?? "";
    expect(requestId).toMatch(/^[0-9a-f-]{36}$/i);

    // Duplicate share attempt from stale tab returns already-shared & keeps single request
    await duplicateShareTab.getByLabel("Target sandbox landlord account ID").fill(landlord1Id);
    await duplicateShareTab.getByRole("button", { name: "Share with sandbox landlord" }).click();
    await expect(duplicateShareTab).toHaveURL(/notice=already-shared/, { timeout: 15_000 });
    await expect(duplicateShareTab.getByTestId("applicant-landlord-request-id")).toHaveText(
      requestId
    );
    await duplicateShareTab.close();

    // 5. Linked Landlord 1 reviews minimal lease & arrears details, confirms, & rejects stale response
    await landlord1Page.reload();
    await expect(landlord1Page.getByTestId("workspace-landlord-request-count")).toHaveText(
      "1 linked request(s)"
    );
    await landlord1Page.getByRole("link", { name: "Open landlord verification requests" }).click();
    await expect(landlord1Page).toHaveURL(/\/workspace\/landlord\/requests/, { timeout: 15_000 });
    await expect(landlord1Page.getByTestId(`landlord-request-row-${requestId}`)).toBeVisible();

    await landlord1Page.getByRole("link", { name: "Review request" }).click();
    await expect(landlord1Page).toHaveURL(
      new RegExp(`/workspace/landlord/requests/${requestId}`),
      { timeout: 15_000 }
    );
    await expect(landlord1Page.getByTestId("landlord-detail-agency")).toHaveText("Cedar City");
    await expect(landlord1Page.getByTestId("landlord-detail-property")).toHaveText(
      "Cedar Commons LLC (Demo Landlord)"
    );
    await expect(landlord1Page.getByTestId("landlord-detail-months")).toHaveText("3");
    await expect(landlord1Page.getByTestId("landlord-detail-arrears")).toHaveText("$2,400");
    await expect(landlord1Page.getByTestId("landlord-detail-lease")).toHaveText(
      "Sample Lease Agreement — Cedar Commons Unit 2A"
    );
    // Applicant-private fields are never shown to the landlord
    await expect(landlord1Page.getByText("Under $2,000 / month")).toHaveCount(0);
    await expect(landlord1Page.getByText("Loss of income")).toHaveCount(0);
    await expect(landlord1Page.getByText("Synthetic Income & Benefit Notice")).toHaveCount(0);

    // Open stale landlord response tab at v1 before confirming
    const staleLandlordTab = await landlord1Context.newPage();
    await staleLandlordTab.goto(`/workspace/landlord/requests/${requestId}`);
    await expect(staleLandlordTab.getByTestId("landlord-detail-revision")).toHaveText("v1");

    // Verify compatible note options per decision & reset behavior
    await landlord1Page.getByLabel("Confirm lease & arrears details").check();
    await expect(
      landlord1Page.locator('#landlord-response-note option[value="discrepancy-arrears"]')
    ).toHaveCount(0);
    await landlord1Page
      .getByLabel("Synthetic response note")
      .selectOption("confirmed-ledger-match");
    await landlord1Page.getByRole("button", { name: "Save verification decision" }).click();
    await expect(landlord1Page).toHaveURL(
      new RegExp(`/workspace/landlord/requests/${requestId}\\?notice=confirmed`),
      { timeout: 15_000 }
    );
    await expect(landlord1Page.getByTestId("landlord-detail-status")).toHaveText("Confirmed");
    await expect(landlord1Page.getByTestId("landlord-detail-revision")).toHaveText("v2");

    // Stale tab submitting discrepancy at v1 is rejected & preserves confirmed v2 decision
    await staleLandlordTab.getByLabel("Flag discrepancy").check();
    await expect(staleLandlordTab.getByLabel("Synthetic response note")).toHaveValue("none");
    await staleLandlordTab
      .getByLabel("Synthetic response note")
      .selectOption("discrepancy-arrears");
    await staleLandlordTab.getByRole("button", { name: "Save verification decision" }).click();
    await expect(staleLandlordTab).toHaveURL(
      new RegExp(`/workspace/landlord/requests/${requestId}\\?notice=conflict`),
      { timeout: 15_000 }
    );
    await expect(staleLandlordTab.getByTestId("landlord-detail-status")).toHaveText("Confirmed");
    await expect(staleLandlordTab.getByTestId("landlord-detail-revision")).toHaveText("v2");
    await staleLandlordTab.close();

    // Switching from confirmed (confirmed-ledger-match) to Flag discrepancy resets note to "none"
    await expect(landlord1Page.getByLabel("Synthetic response note")).toHaveValue(
      "confirmed-ledger-match"
    );
    await landlord1Page.getByLabel("Flag discrepancy").check();
    await expect(landlord1Page.getByLabel("Synthetic response note")).toHaveValue("none");
    await expect(
      landlord1Page.locator('#landlord-response-note option[value="confirmed-ledger-match"]')
    ).toHaveCount(0);

    // Save discrepancy with "No additional synthetic note" ("none") -> v3, then switch back to confirmed
    await landlord1Page.getByRole("button", { name: "Save verification decision" }).click();
    await expect(landlord1Page).toHaveURL(
      new RegExp(`/workspace/landlord/requests/${requestId}\\?notice=discrepancy`),
      { timeout: 15_000 }
    );
    await expect(landlord1Page.getByTestId("landlord-detail-status")).toHaveText(
      "Discrepancy flagged"
    );
    await expect(landlord1Page.getByTestId("landlord-detail-note")).toHaveText(
      "No additional synthetic note"
    );
    await expect(landlord1Page.getByTestId("landlord-detail-revision")).toHaveText("v3");

    // Save discrepancy with compatible discrepancy-arrears note -> v4
    await landlord1Page.getByLabel("Flag discrepancy").check();
    await landlord1Page
      .getByLabel("Synthetic response note")
      .selectOption("discrepancy-arrears");
    await landlord1Page.getByRole("button", { name: "Save verification decision" }).click();
    await expect(landlord1Page.getByTestId("landlord-detail-revision")).toHaveText("v4");

    // Switch back to Confirm lease & arrears details -> incompatible discrepancy note resets to "none" -> save confirmed-ledger-match (v5)
    await landlord1Page.getByLabel("Confirm lease & arrears details").check();
    await expect(landlord1Page.getByLabel("Synthetic response note")).toHaveValue("none");
    await landlord1Page
      .getByLabel("Synthetic response note")
      .selectOption("confirmed-ledger-match");
    await landlord1Page.getByRole("button", { name: "Save verification decision" }).click();
    await expect(landlord1Page.getByTestId("landlord-detail-status")).toHaveText("Confirmed");
    await expect(landlord1Page.getByTestId("landlord-detail-revision")).toHaveText("v5");

    // 6. Second Landlord (Landlord 2) cannot see or respond to the request
    await landlord2Page.goto("/workspace/landlord/requests");
    await expect(landlord2Page.getByTestId("landlord-requests-total")).toHaveText("0 total");
    await expect(landlord2Page.getByTestId("landlord-requests-empty")).toBeVisible();

    const deniedOtherLandlord = await landlord2Page.goto(
      `/workspace/landlord/requests/${requestId}`
    );
    expect(deniedOtherLandlord?.status()).toBe(403);
    await expect(landlord2Page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    // 7. Applicant cannot open landlord routes (403), signs out/returns, sees landlord confirmation, & receipt stays immutable
    const deniedApplicantOnLandlord = await page.goto(`/workspace/landlord/requests/${requestId}`);
    expect(deniedApplicantOnLandlord?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();

    await page.goto("/account");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/sign-in\?reason=signed-out/, { timeout: 15_000 });
    await page.getByLabel("Sandbox return key").fill(averyReturnKey);
    await page.getByRole("button", { name: "Return with sandbox key" }).click();
    await expect(page).toHaveURL(/\/account\?notice=returned/, { timeout: 15_000 });

    await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
    await expect(page.getByTestId("workspace-landlord-request-status")).toHaveText(
      "Confirmed by landlord"
    );
    await page.getByRole("link", { name: "View submitted receipt" }).click();
    await expect(page.getByTestId("applicant-landlord-request-status")).toHaveText(
      "Confirmed by landlord"
    );
    await expect(page.getByTestId("applicant-landlord-request-note")).toHaveText(
      "Past-due rent balance and unit lease details match landlord sample ledger"
    );
    // Original receipt & income document remain completely unchanged
    await expect(page.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
    await expect(page.getByTestId("summary-draft-income-band")).toHaveText("Under $2,000 / month");
    await expect(page.getByTestId("summary-draft-document-cedar-sample-lease")).toBeVisible();
    await expect(page.getByTestId("summary-draft-document-cedar-sample-income")).toBeVisible();

    // 8. Anonymous draft session stays intact & /privacy lists landlord_verification_requests
    await page.goto("/privacy");
    await expect(
      page.getByText("landlord_verification_requests", { exact: true })
    ).toBeVisible();

    await page.goto("/applicant/new-application");
    await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
    await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
  } finally {
    await landlord1Context.close();
    await landlord2Context.close();
  }
});

test("protected sandbox landlord requests support pending withdrawal, deny previous landlord access, enforce first-write-wins races, and resend with a new request ID", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Preserve anonymous draft separately
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("harbor");
  await page.getByRole("button", { name: "Start a demo draft" }).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft saved.", { exact: true })).toBeVisible({ timeout: 15_000 });

  const landlord1Context = await browser.newContext();
  const landlord2Context = await browser.newContext();
  try {
    // 2. Enroll two independent sandbox landlord accounts
    const landlord1Page = await landlord1Context.newPage();
    await landlord1Page.goto("/sign-in");
    await expect(landlord1Page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await landlord1Page.getByRole("button", { name: "Continue past demo check" }).click();
    await landlord1Page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
    await landlord1Page.getByRole("button", { name: "Email and password · Demo" }).click();
    await landlord1Page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(landlord1Page).toHaveURL(/\/account/, { timeout: 15_000 });
    await landlord1Page.getByRole("link", { name: "Open protected landlord workspace" }).click();
    const landlord1Id =
      (await landlord1Page.getByTestId("landlord-account-id").textContent())?.trim() ?? "";

    const landlord2Page = await landlord2Context.newPage();
    await landlord2Page.goto("/sign-in");
    await expect(landlord2Page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await landlord2Page.getByRole("button", { name: "Continue past demo check" }).click();
    await landlord2Page.getByLabel("Synthetic account preset").selectOption("taylor-chen");
    await landlord2Page.getByRole("button", { name: "Google · Demo" }).click();
    await landlord2Page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(landlord2Page).toHaveURL(/\/account/, { timeout: 15_000 });
    await landlord2Page.getByRole("link", { name: "Open protected landlord workspace" }).click();
    const landlord2Id =
      (await landlord2Page.getByTestId("landlord-account-id").textContent())?.trim() ?? "";
    expect(landlord2Id).not.toBe(landlord1Id);

    // 3. Enroll Avery, attach sample lease, submit draft, and share with Landlord 1 (req1)
    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await page.getByRole("button", { name: "Continue past demo check" }).click();
    await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
    await page.getByRole("button", { name: "Google · Demo" }).click();
    await page.getByRole("button", { name: "Start fresh sample account" }).click();
    await expect(page).toHaveURL(/\/account/, { timeout: 15_000 });
    await verifySampleApplicant(page);

    await page.goto("/workspace/applicant/draft");
    await page.getByLabel("Supported fictional programme", { exact: true }).selectOption("cedar");
    await page.getByRole("button", { name: "Start protected sample draft" }).click();
    await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/, {
      timeout: 15_000,
    });
    const draftId = (await page.getByTestId("account-draft-id").textContent())?.trim() ?? "";

    await page.getByRole("button", { name: "Attach Sample Cedar Lease" }).click();
    await expect(page.getByTestId("account-draft-revision")).toHaveText("v2", { timeout: 15_000 });

    await page.getByLabel("Months of outstanding rent").selectOption("3");
    await page.getByLabel("Reason for requesting help").selectOption("lost-income");
    await page.getByLabel("Sample household size").selectOption("2");
    await page.getByLabel("Synthetic monthly household income").selectOption("under-2000");
    await page.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
    await page.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
    await page.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
    await page.getByRole("button", { name: "Save protected draft" }).click();
    await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=saved/, { timeout: 15_000 });

    await page.getByRole("link", { name: "Review & simulated submit" }).click();
    await page
      .getByLabel(
        "I understand this is a synthetic prototype draft and not a real assistance application."
      )
      .check();
    await page.getByRole("button", { name: "Submit sample application (Demo)" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/workspace/applicant/draft/receipt\\?id=${draftId}&notice=submitted`),
      { timeout: 15_000 }
    );
    const confirmationCode =
      (await page.getByTestId("account-receipt-code").textContent())?.trim() ?? "";

    // Capture the original initial share form (empty history) before sharing req1
    const staleInitialShareTab = await page.context().newPage();
    await staleInitialShareTab.goto(`/workspace/applicant/draft/receipt?id=${draftId}`);
    await expect(
      staleInitialShareTab.getByRole("button", { name: "Share with sandbox landlord" })
    ).toBeVisible();

    await page.getByLabel("Target sandbox landlord account ID").fill(landlord1Id);
    await page.getByRole("button", { name: "Share with sandbox landlord" }).click();
    await expect(page).toHaveURL(/notice=shared/, { timeout: 15_000 });
    const req1Id =
      (await page.getByTestId("applicant-landlord-request-id").textContent())?.trim() ?? "";
    expect(req1Id).toMatch(/^[0-9a-f-]{36}$/i);

    // Capture Landlord 1's detail page while pending to test withdrawal-wins race order
    const staleLandlord1Tab = await landlord1Context.newPage();
    await staleLandlord1Tab.goto(`/workspace/landlord/requests/${req1Id}`);
    await expect(staleLandlord1Tab.getByTestId("landlord-detail-status")).toHaveText("Pending review");

    // 4. Order 1: Applicant withdraws first -> history preserved, Landlord 1 denied, late response fails
    await page.getByRole("button", { name: "Withdraw pending request" }).click();
    await expect(page).toHaveURL(/notice=withdrawn/, { timeout: 15_000 });
    await expect(page.getByTestId("applicant-landlord-history-count")).toHaveText("1 request(s)");
    await expect(page.getByTestId(`applicant-history-status-${req1Id}`)).toHaveText(
      "Withdrawn by applicant"
    );

    const lateResponsePromise = staleLandlord1Tab.waitForResponse(
      (res) =>
        res.request().method() === "POST" &&
        res.url().includes(`/workspace/landlord/requests/${req1Id}`)
    );
    await staleLandlord1Tab.getByRole("button", { name: "Save verification decision" }).click();
    const lateResponseRes = await lateResponsePromise;
    expect(lateResponseRes.status()).toBe(403);
    await expect(staleLandlord1Tab.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await staleLandlord1Tab.close();

    // Regression 1: submitting the original initial share form after req1 withdrawal is rejected
    await staleInitialShareTab.getByLabel("Target sandbox landlord account ID").fill(landlord2Id);
    await staleInitialShareTab.getByRole("button", { name: "Share with sandbox landlord" }).click();
    await expect(staleInitialShareTab).toHaveURL(/notice=share-conflict/, { timeout: 15_000 });
    await expect(
      staleInitialShareTab.getByTestId("applicant-landlord-history-count")
    ).toHaveText("1 request(s)");
    await expect(
      staleInitialShareTab.getByTestId(`applicant-history-status-${req1Id}`)
    ).toHaveText("Withdrawn by applicant");
    await expect(
      staleInitialShareTab.getByTestId("applicant-landlord-request-status")
    ).toHaveCount(0);
    await staleInitialShareTab.close();

    // Both landlords still see no active requests; Landlord 1 detail remains 403
    await landlord1Page.goto("/workspace/landlord/requests");
    await expect(landlord1Page.getByTestId("landlord-requests-total")).toHaveText("0 total");
    const deniedOldDetail = await landlord1Page.goto(`/workspace/landlord/requests/${req1Id}`);
    expect(deniedOldDetail?.status()).toBe(403);
    await expect(landlord1Page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await landlord2Page.goto("/workspace/landlord/requests");
    await expect(landlord2Page.getByTestId("landlord-requests-total")).toHaveText("0 total");

    // Applicant workspace reflects withdrawn state
    await page.goto("/workspace/applicant");
    await expect(page.getByTestId("workspace-landlord-request-status")).toHaveText(
      "Withdrawn (ready to resend)"
    );
    await page.getByRole("link", { name: "View submitted receipt" }).click();

    // 5. Resend explicitly to Landlord 2 -> gets new request ID, enforces 1 active request, keeps req1 history
    const duplicateResendTab = await page.context().newPage();
    await duplicateResendTab.goto(`/workspace/applicant/draft/receipt?id=${draftId}`);
    const staleResendTab = await page.context().newPage();
    await staleResendTab.goto(`/workspace/applicant/draft/receipt?id=${draftId}`);
    await expect(
      staleResendTab.getByRole("button", { name: "Resend to sandbox landlord" })
    ).toBeVisible();

    await page.getByLabel("Target sandbox landlord account ID").fill(landlord2Id);
    await page.getByRole("button", { name: "Resend to sandbox landlord" }).click();
    await expect(page).toHaveURL(/notice=resent/, { timeout: 15_000 });
    const req2Id =
      (await page.getByTestId("applicant-landlord-request-id").textContent())?.trim() ?? "";
    expect(req2Id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(req2Id).not.toBe(req1Id);
    await expect(page.getByTestId("applicant-landlord-history-count")).toHaveText("2 request(s)");
    await expect(page.getByTestId(`applicant-history-status-${req2Id}`)).toHaveText(
      "Pending landlord review"
    );
    await expect(page.getByTestId(`applicant-history-status-${req1Id}`)).toHaveText(
      "Withdrawn by applicant"
    );

    // Duplicate resend tab while req2 is active rejected cleanly without creating another request
    await duplicateResendTab.getByLabel("Target sandbox landlord account ID").fill(landlord1Id);
    await duplicateResendTab.getByRole("button", { name: "Resend to sandbox landlord" }).click();
    await expect(duplicateResendTab).toHaveURL(/notice=already-shared/, { timeout: 15_000 });
    await expect(duplicateResendTab.getByTestId("applicant-landlord-history-count")).toHaveText(
      "2 request(s)"
    );
    await duplicateResendTab.close();

    // Regression 2: withdraw req2, then submit older resend form (bound to req1 v2) -> rejected
    await page.getByRole("button", { name: "Withdraw pending request" }).click();
    await expect(page).toHaveURL(/notice=withdrawn/, { timeout: 15_000 });
    await expect(page.getByTestId(`applicant-history-status-${req2Id}`)).toHaveText(
      "Withdrawn by applicant"
    );

    await staleResendTab.getByLabel("Target sandbox landlord account ID").fill(landlord1Id);
    await staleResendTab.getByRole("button", { name: "Resend to sandbox landlord" }).click();
    await expect(staleResendTab).toHaveURL(/notice=share-conflict/, { timeout: 15_000 });
    await expect(staleResendTab.getByTestId("applicant-landlord-history-count")).toHaveText(
      "2 request(s)"
    );
    await expect(
      staleResendTab.getByTestId(`applicant-history-status-${req2Id}`)
    ).toHaveText("Withdrawn by applicant");
    await expect(
      staleResendTab.getByTestId(`applicant-history-status-${req1Id}`)
    ).toHaveText("Withdrawn by applicant");
    await expect(
      staleResendTab.getByTestId("applicant-landlord-request-status")
    ).toHaveCount(0);
    await staleResendTab.close();

    // Neither landlord received access from the rejected stale resend
    await landlord1Page.goto("/workspace/landlord/requests");
    await expect(landlord1Page.getByTestId("landlord-requests-total")).toHaveText("0 total");
    await landlord2Page.goto("/workspace/landlord/requests");
    await expect(landlord2Page.getByTestId("landlord-requests-total")).toHaveText("0 total");

    // Valid resend bound to latest withdrawn req2 -> req3
    await page.getByLabel("Target sandbox landlord account ID").fill(landlord2Id);
    await page.getByRole("button", { name: "Resend to sandbox landlord" }).click();
    await expect(page).toHaveURL(/notice=resent/, { timeout: 15_000 });
    const req3Id =
      (await page.getByTestId("applicant-landlord-request-id").textContent())?.trim() ?? "";
    expect(req3Id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(req3Id).not.toBe(req2Id);
    expect(req3Id).not.toBe(req1Id);
    await expect(page.getByTestId("applicant-landlord-history-count")).toHaveText("3 request(s)");

    // 6. Order 2: Landlord 2 confirms req3 BEFORE stale applicant withdrawal arrives
    const staleWithdrawTab = await page.context().newPage();
    await staleWithdrawTab.goto(`/workspace/applicant/draft/receipt?id=${draftId}`);
    await expect(staleWithdrawTab.getByTestId("applicant-landlord-request-id")).toHaveText(req3Id);

    await landlord2Page.goto("/workspace/landlord/requests");
    await expect(landlord2Page.getByTestId("landlord-requests-total")).toHaveText("1 total");
    await landlord2Page.getByRole("link", { name: "Review request" }).click();
    await landlord2Page
      .getByLabel("Synthetic response note")
      .selectOption("confirmed-ledger-match");
    await landlord2Page.getByRole("button", { name: "Save verification decision" }).click();
    await expect(landlord2Page).toHaveURL(/notice=confirmed/, { timeout: 15_000 });
    await expect(landlord2Page.getByTestId("landlord-detail-status")).toHaveText("Confirmed");

    // Stale applicant withdrawal loses & preserves Landlord 2's confirmed decision
    await staleWithdrawTab.getByRole("button", { name: "Withdraw pending request" }).click();
    await expect(staleWithdrawTab).toHaveURL(/notice=withdraw-conflict/, { timeout: 15_000 });
    await expect(staleWithdrawTab.getByTestId("applicant-landlord-request-status")).toHaveText(
      "Confirmed by landlord"
    );
    await expect(staleWithdrawTab.getByTestId(`applicant-history-status-${req3Id}`)).toHaveText(
      "Confirmed by landlord"
    );
    await expect(staleWithdrawTab.getByTestId(`applicant-history-status-${req2Id}`)).toHaveText(
      "Withdrawn by applicant"
    );
    await expect(staleWithdrawTab.getByTestId(`applicant-history-status-${req1Id}`)).toHaveText(
      "Withdrawn by applicant"
    );
    // Receipt remains completely immutable; Landlord 1 still sees 0 requests
    await expect(staleWithdrawTab.getByTestId("account-receipt-code")).toHaveText(confirmationCode);
    await expect(
      staleWithdrawTab.getByTestId("summary-draft-document-cedar-sample-lease")
    ).toBeVisible();
    await staleWithdrawTab.close();

    await landlord1Page.goto("/workspace/landlord/requests");
    await expect(landlord1Page.getByTestId("landlord-requests-total")).toHaveText("0 total");

    // 7. Anonymous Harbor draft stays intact
    await page.goto("/applicant/new-application");
    await expect(page.getByText("Sample agency Harbor County")).toBeVisible();
    await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
  } finally {
    await landlord1Context.close();
    await landlord2Context.close();
  }
});

test("first-time user journey works cleanly across mobile (390x844) and desktop (1280x800) with clear next steps, no overflow, and accessible targets", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const landlordCtx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const appPage = await context.newPage();
    const llPage = await landlordCtx.newPage();

    try {
      // 1. FAQ touch target >= 44px & no horizontal overflow
      await appPage.goto("/faq");
      expect(
        await appPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      ).toBe(true);
      const summaryBox = await appPage
        .locator("summary", { hasText: "Do I need an account to browse?" })
        .boundingBox();
      expect(summaryBox?.height ?? 0).toBeGreaterThanOrEqual(44);

      // 2. Product demo -> Demo directory -> Programme details -> Eligibility -> Account creation CTA
      await appPage.getByRole("link", { name: "Product demo" }).click();
      await appPage.getByRole("link", { name: "Browse all sample programmes" }).click();
      await expect(appPage).toHaveURL(/\/demo-programmes/);
      await appPage
        .locator("article")
        .filter({ has: appPage.getByRole("heading", { name: "Cedar City Housing Relief Fund" }) })
        .getByRole("link", { name: "Programme details" })
        .click();
      await expect(appPage).toHaveURL(/\/program-details\?program=cedar/);
      await appPage.getByRole("link", { name: /Check preliminary eligibility/i }).click();
      await expect(appPage).toHaveURL(/\/eligibility\?program=cedar/);

      await appPage.getByLabel("Sample monthly gross income (USD)").fill("2400");
      await appPage.getByRole("button", { name: "Check sample eligibility" }).click();
      await expect(
        appPage.getByRole("heading", { name: /Preliminary demonstration match/ })
      ).toBeVisible();
      await expect(appPage).toHaveURL(/\/eligibility\?program=cedar/);
      await appPage.getByRole("link", { name: "Create sample account to apply" }).click();
      await expect(appPage).toHaveURL(/\/register/);

      // 3. Account enrolment -> verify email -> verify phone -> /account prominent workspace next step
      await expect(appPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
      await appPage.getByRole("button", { name: "Continue past demo check" }).click();
      await appPage.getByLabel("Synthetic account preset").selectOption("avery-morgan");
      await appPage.getByRole("button", { name: "Google · Demo" }).click();
      await appPage.getByRole("button", { name: "Create fresh sample account" }).click();
      await expect(appPage).toHaveURL(/\/verify-email/);
      await setSampleProofbenchStatus(appPage, (await appPage.locator("main code").innerText()).trim(), "approved");
      await appPage.getByRole("button", { name: "Confirm sample email" }).click();
      await expect(appPage).toHaveURL(/\/verify-phone/);
      await appPage.getByRole("button", { name: "Confirm sample phone" }).click();
      await expect(appPage).toHaveURL(/\/account/);
      await expect(
        appPage.getByRole("heading", { name: "Next step: Open your protected workspace" })
      ).toBeVisible();
      await appPage.getByRole("link", { name: "Open protected applicant workspace" }).first().click();
      await expect(appPage).toHaveURL(/\/workspace\/applicant/);

      // 4. Draft -> Save -> Review -> Submit
      await appPage.getByRole("link", { name: "Open protected draft workspace" }).click();
      await expect(appPage.getByLabel("Supported fictional programme", { exact: true })).toHaveValue("cedar");
      await appPage.getByRole("button", { name: "Start protected sample draft" }).click();
      await expect(appPage).toHaveURL(/notice=started/);
      await expect(appPage.getByText(/Submission and document uploads are outside this phase/)).toHaveCount(0);

      await appPage.getByLabel("Months of outstanding rent").selectOption("2");
      await appPage.getByLabel("Reason for requesting help").selectOption("lost-income");
      await appPage.getByLabel("Sample household size").selectOption("2");
      await appPage.getByLabel("Synthetic monthly household income").selectOption("2000-3500");
      await appPage.getByLabel("Sample past-due rent balance (USD, 0–25,000)").fill("2400");
      await appPage.getByLabel("Synthetic applicant profile preset").selectOption("avery-morgan");
      await appPage.getByLabel("Synthetic landlord / property preset").selectOption("cedar-commons");
      await appPage.getByRole("button", { name: "Save protected draft" }).click();
      await expect(appPage).toHaveURL(/notice=saved/);

      await appPage.getByRole("link", { name: "Review & simulated submit" }).click();
      await appPage
        .getByLabel("I understand this is a synthetic prototype draft and not a real assistance application.")
        .check();
      await appPage.getByRole("button", { name: "Submit sample application (Demo)" }).click();
      await expect(appPage).toHaveURL(/\/workspace\/applicant\/draft\/receipt/, { timeout: 15_000 });
      const receiptDisclosure = appPage.getByRole("note").filter({ hasText: "Simulated submission only" });
      await expect(receiptDisclosure).toContainText("no real rental assistance application was transmitted");
      await expect(receiptDisclosure).toContainText("no benefit or payment decision was issued");
      await expect(receiptDisclosure).toContainText("who can confirm them or flag a discrepancy");

      // 5. Enrol landlord -> Copy landlord ID control present -> Share -> Landlord respond
      await llPage.goto("/register");
      await expect(llPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
      await llPage.getByRole("button", { name: "Continue past demo check" }).click();
      await llPage.getByLabel("Synthetic account preset").selectOption("taylor-chen");
      await llPage.getByRole("button", { name: "Email and password · Demo" }).click();
      await llPage.getByRole("button", { name: "Create fresh sample account" }).click();
      await expect(llPage).toHaveURL(/\/verify-email/);
      await llPage.getByRole("button", { name: "Confirm sample email" }).click();
      await expect(llPage).toHaveURL(/\/verify-phone/);
      await llPage.getByRole("button", { name: "Confirm sample phone" }).click();
      await expect(llPage).toHaveURL(/\/account/);
      await llPage.getByRole("link", { name: "Open protected landlord workspace" }).first().click();
      await expect(llPage.getByRole("button", { name: "Copy landlord ID" })).toBeVisible();
      const landlordId = (await llPage.getByTestId("landlord-account-id").textContent())?.trim() ?? "";

      // Verify Copy landlord ID writes to clipboard when granted, and shows manual fallback when blocked
      await llPage.getByRole("button", { name: "Copy landlord ID" }).click();
      await expect(llPage.getByRole("button", { name: "Copied ID" })).toBeVisible();
      expect(await llPage.evaluate(() => navigator.clipboard.readText())).toBe(landlordId);

      const blockedCopyPage = await landlordCtx.newPage();
      await blockedCopyPage.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", { get: () => undefined });
        document.execCommand = () => false;
      });
      await blockedCopyPage.goto("/workspace/landlord");
      await blockedCopyPage.getByRole("button", { name: "Copy landlord ID" }).click();
      const fallbackInput = blockedCopyPage.getByLabel(
        "Selected landlord account ID for manual copy"
      );
      await expect(fallbackInput).toBeVisible();
      await expect(fallbackInput).toHaveValue(landlordId);
      await expect(
        blockedCopyPage.getByText(/Automatic clipboard copy is unavailable here/i)
      ).toBeVisible();
      await blockedCopyPage.close();

      await appPage.getByLabel("Target sandbox landlord account ID").fill(landlordId);
      await appPage.getByRole("button", { name: "Share with sandbox landlord" }).click();
      await expect(appPage).toHaveURL(/notice=shared/);

      await llPage.goto("/workspace/landlord/requests");
      await expect(llPage.getByRole("link", { name: "Back to landlord workspace" })).toBeVisible();
      await llPage.getByRole("link", { name: "Review request" }).first().click();
      await expect(llPage.getByRole("link", { name: "Back to request list" }).first()).toBeVisible();
      await llPage.getByLabel("Synthetic response note").selectOption("confirmed-ledger-match");
      await llPage.getByRole("button", { name: "Save verification decision" }).click();
      await expect(llPage).toHaveURL(/notice=confirmed/);

      // 6. Applicant easily finds the landlord response across account, workspace, draft, review, and receipt
      await appPage.goto("/account");
      await expect(appPage.getByTestId("account-landlord-request-status")).toHaveText(
        "Confirmed by landlord"
      );
      await expect(
        appPage.getByRole("link", { name: "View landlord response & receipt" })
      ).toBeVisible();

      await appPage.getByRole("link", { name: "View landlord response & receipt" }).click();
      await expect(appPage).toHaveURL(/\/workspace\/applicant\/draft\/receipt/);
      await appPage.getByRole("link", { name: "Back to protected applicant workspace" }).click();
      await expect(appPage.getByTestId("workspace-landlord-response-banner")).toContainText(
        "Confirmed by landlord"
      );
      await expect(appPage.getByTestId("workspace-landlord-request-status")).toHaveText(
        "Confirmed by landlord"
      );
      await expect(
        appPage.getByText(/Past-due rent balance and unit lease details match landlord sample ledger/).first()
      ).toBeVisible();

      await appPage.getByTestId("workspace-landlord-response-banner")
        .getByRole("link", { name: "View landlord response & receipt" }).click();
      await expect(appPage.getByTestId("applicant-landlord-request-status")).toHaveText("Confirmed by landlord");

      await appPage.goto("/workspace/applicant/draft");
      await expect(appPage.getByTestId("submitted-draft-landlord-request-status")).toHaveText(
        "Confirmed by landlord"
      );
      await appPage.goto("/workspace/applicant/draft/review");
      await expect(appPage.getByTestId("submitted-review-landlord-request-status")).toHaveText(
        "Confirmed by landlord"
      );
      expect(
        await appPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      ).toBe(true);
    } finally {
      await context.close();
      await landlordCtx.close();
    }
  }
  void page;
});

test("programme handoff from Cedar City details and eligibility preselects protected draft without touching the dropdown, preserves existing drafts, and keeps harbor default", async ({
  browser,
  page,
}) => {
  test.setTimeout(180_000);

  // 1. Check /eligibility?program=cedar emits ?program=cedar link to /register
  await page.goto("/eligibility?program=cedar");
  await page.getByLabel("Sample monthly gross income (USD)").fill("2400");
  await page.getByRole("button", { name: "Check sample eligibility" }).click();
  await expect(page.getByRole("link", { name: "Create sample account to apply" })).toHaveAttribute(
    "href",
    "/register?program=cedar"
  );

  // 2. Start from Cedar City on programme details -> registration -> verification -> account -> workspace -> draft
  await page.goto("/program-details?program=cedar");
  await page.getByRole("link", { name: "Create sample account to apply" }).click();
  await expect(page).toHaveURL(/\/register\?program=cedar/);
  await expect(page.getByText(/Cedar City Housing Relief Fund/)).toBeVisible();

  await expect(page.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
  await page.getByRole("button", { name: "Continue past demo check" }).click();
  await page.getByLabel("Synthetic account preset").selectOption("avery-morgan");
  await page.getByRole("button", { name: "Google · Demo" }).click();
  await page.getByRole("button", { name: "Create fresh sample account" }).click();

  await expect(page).toHaveURL(/\/verify-email\?notice=enrolled&program=cedar/);
  await page.getByRole("button", { name: "Confirm sample email" }).click();
  await expect(page).toHaveURL(/\/verify-phone\?notice=email-verified&program=cedar/);
  await page.getByRole("button", { name: "Confirm sample phone" }).click();
  await expect(page).toHaveURL(/\/account\?notice=phone-verified&program=cedar/);

  await page.getByRole("link", { name: "Open protected applicant workspace" }).first().click();
  await expect(page).toHaveURL(/\/workspace\/applicant\?program=cedar/);
  await page.getByRole("link", { name: "Open protected draft workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?agency=cedar/);

  // Selected programme must already be Cedar City BEFORE touching the dropdown
  const agencySelect = page.getByLabel("Supported fictional programme", { exact: true });
  await expect(agencySelect).toHaveValue("cedar");
  await page.getByRole("button", { name: "Start protected sample draft" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft\?notice=started/);
  await expect(page.getByTestId("account-draft-agency")).toHaveText("Cedar City");

  // 3. Existing draft is preserved even if visiting another programme handoff while signed in
  await page.goto("/program-details?program=oakridge");
  await page.getByRole("link", { name: "Create sample account to apply" }).click();
  await expect(page).toHaveURL(/\/register\?program=oakridge/);
  await page.getByRole("link", { name: "Open protected applicant workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\?program=oakridge/);
  await page.getByRole("link", { name: "Open protected draft workspace" }).click();
  await expect(page).toHaveURL(/\/workspace\/applicant\/draft$/);
  await expect(page.getByTestId("account-draft-agency")).toHaveText("Cedar City");

  await page.goto("/workspace/applicant/draft?agency=oakridge");
  await expect(page.getByTestId("account-draft-agency")).toHaveText("Cedar City");

  // 4. Direct visit or unsupported programme keeps the normal Harbor default
  const directCtx = await browser.newContext();
  const directPage = await directCtx.newPage();
  try {
    await directPage.goto("/register?program=mesa");
    await expect(directPage).toHaveURL(/\/register\?program=mesa/);
    await expect(directPage.getByText(/Selected sample programme:/)).toHaveCount(0);
    await expect(directPage.getByRole("button", { name: "Continue past demo check" })).toBeEnabled();
    await directPage.getByRole("button", { name: "Continue past demo check" }).click();
    await directPage.getByLabel("Synthetic account preset").selectOption("avery-morgan");
    await directPage.getByRole("button", { name: "Google · Demo" }).click();
    await directPage.getByRole("button", { name: "Create fresh sample account" }).click();
    await expect(directPage).toHaveURL(/\/verify-email\?notice=enrolled$/);
    await directPage.getByRole("button", { name: "Confirm sample email" }).click();
    await expect(directPage).toHaveURL(/\/verify-phone\?notice=email-verified$/);
    await directPage.getByRole("button", { name: "Confirm sample phone" }).click();
    await expect(directPage).toHaveURL(/\/account\?notice=phone-verified$/);
    await directPage.getByRole("link", { name: "Open protected applicant workspace" }).first().click();
    await expect(directPage).toHaveURL(/\/workspace\/applicant$/);
    await directPage.getByRole("link", { name: "Open protected draft workspace" }).click();
    await expect(directPage).toHaveURL(/\/workspace\/applicant\/draft$/);
    await expect(
      directPage.getByLabel("Supported fictional programme", { exact: true })
    ).toHaveValue("harbor");
  } finally {
    await directCtx.close();
  }
});
