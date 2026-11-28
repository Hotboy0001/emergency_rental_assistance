import { expect, test } from "@playwright/test";

test("public information and the sandbox account flow are reachable", async ({page}) => {
  await page.goto("/");
  await page.getByRole("link",{name:"Find assistance",exact:true}).first().click();
  await expect(page.getByRole("heading",{name:"No live programs listed"})).toBeVisible();
  await page.getByRole("link",{name:"Sign in",exact:true}).click();
  await page.getByRole("button",{name:"Continue past demo check"}).click();
  await page.getByRole("button",{name:"Google · Demo"}).click();
  await page.getByRole("link",{name:"Continue with sample account"}).click();
  await expect(page.getByRole("heading",{name:"Welcome, Avery"})).toBeVisible();
});

test("verification progress and support work with sample data", async ({page}) => {
  await page.goto("/applicant/identity-verification");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value","60");
  await page.getByLabel("Simulated identity verification result").selectOption("Complete");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value","100");
  await page.getByRole("button",{name:"Support",exact:true}).click();
  await page.getByRole("button",{name:"Speak to an agent"}).click();
  await page.getByRole("button",{name:"Send sample offline request"}).click();
  await expect(page.getByRole("log")).toContainText("Sample offline request recorded");
});
test("all listed portal sections load and unknown routes return 404", async ({page}) => {
  await page.goto("/demo-portals");
  const portals = await page.locator("main ul a").evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
  expect(portals).toHaveLength(5);
  for (const portal of portals) {
    await page.goto(portal);
    const links = await page.locator(".sidebar nav a").evaluateAll(items => items.map(item => (item as HTMLAnchorElement).href));
    for (const link of links) {
      expect((await page.goto(link))?.status()).toBe(200);
      await expect(page.getByRole("heading", {level:1})).toBeVisible();
    }
  }
  await page.goto("/agency/unknown-section");
  await expect(page.getByRole("heading",{name:"Page unavailable"})).toBeVisible();
});

test("a sandbox draft survives reload and stays private to its browser session", async ({browser, page}) => {
  await page.goto("/applicant/new-application");
  await page.getByLabel("Sample agency").selectOption("cedar");
  await page.getByRole("button",{name:"Start a demo draft"}).click();
  await page.getByLabel("Months of outstanding rent").selectOption("3");
  await page.getByRole("button",{name:"Save draft"}).click();
  await expect(page.getByText("Draft saved.",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Months of outstanding rent")).toHaveValue("3");
  await page.getByRole("link",{name:"Español"}).click();
  await expect(page.getByLabel("Meses de alquiler pendiente")).toHaveValue("3");
  const other = await browser.newContext();
  try {
    const guest = await other.newPage();
    await guest.goto(page.url());
    await expect(guest.getByRole("button",{name:"Iniciar un borrador de demostración"})).toBeVisible();
    await expect(guest.getByText("Referencia del borrador")).toHaveCount(0);
  } finally {
    await other.close();
  }
});