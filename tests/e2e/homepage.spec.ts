import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  test(`homepage resource search at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const home = page.locator(".housing-home");
    await expect(home.getByRole("heading", { level: 1 })).toHaveText(/Help with rent/);
    await expect(home.locator(".housing-steps").getByRole("listitem")).toHaveCount(3);
    await expect(home.locator("canvas")).toHaveCount(0);
    await expect(home).not.toHaveAttribute("data-home-motion");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

    await home.getByLabel("Choose your state").selectOption("NE");
    await expect(page).toHaveURL(/\/pilot\/sign-up\?state=NE&topic=rent$/);
  });
}

test("homepage help links route to account entry and customer care", async ({ page }) => {
  await page.goto("/");
  const topics = page.getByRole("region", { name: "How can we help?" });
  await expect(topics.getByRole("link", { name: /Help paying rent/ })).toHaveAttribute("href", "/pilot/sign-up?topic=rent");
  await expect(topics.getByRole("link", { name: /Find emergency shelter/ })).toHaveAttribute("href", "/pilot/sign-up?topic=shelter");
  await expect(topics.getByRole("link", { name: /Find affordable housing/ })).toHaveAttribute("href", "/pilot/sign-up?topic=affordable");
  for (const name of [/Speak to a housing counselor/, /Find disaster assistance/, /Get help using HousingBridge/]) {
    await expect(topics.getByRole("link", { name })).toHaveAttribute("href", /^(\/contact#housingbridge-support|https:\/\/go\.crisp\.chat\/chat\/embed\/\?website_id=[a-f\d-]+)$/i);
  }
  await expect(page.locator(".housing-urgent").getByRole("link", { name: /Find emergency shelter/ }))
    .toHaveAttribute("href", "/pilot/sign-up?topic=shelter");
});
