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
    await home.getByRole("button", { name: "Find rental help" }).click();
    await expect(page).toHaveURL(/\/find-assistance\?state=NE$/);
  });
}
