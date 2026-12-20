import { expect, test } from "@playwright/test";

test("homepage smoothing respects motion preferences and stops on navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const home = page.locator(".housing-public");
  await expect(home).toHaveAttribute("data-home-motion", "active", { timeout: 15_000 });
  await expect(page.locator(".home-scene-slot canvas")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(home).not.toHaveAttribute("data-home-motion", "active");
  await expect(page.locator(".housing-hero-art")).toHaveCSS("transform", "none");
  await expect(page.locator(".home-scene-slot canvas")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(home).toHaveAttribute("data-home-motion", "active");
  await page.getByRole("link", { name: "Get support", exact: true }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
  await expect(page.locator(".home-scene-slot")).toHaveCount(0);
});

test("touch devices keep native scrolling and skip the 3D canvas", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.goto("/");
    await page.locator("#start-here").scrollIntoViewIfNeeded();
    await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
    await expect(page.locator(".home-scene-slot canvas")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Read the renter’s guide" })).toBeVisible();
  } finally {
    await page.close();
  }
});
