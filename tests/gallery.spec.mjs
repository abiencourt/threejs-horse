import { test, expect } from "@playwright/test";
test("gallery presents both experiences with equal actions and responsive images", async ({
  page,
}) => {
  await page.goto("/threejs-experiments/");
  await expect(page.getByRole("heading", { name: "Three.js experiments." })).toBeVisible();
  const links = page.getByRole("link", { name: "Open experience" });
  await expect(links).toHaveCount(2);
  for (const img of await page.locator(".experiment img").all()) {
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(page.viewportSize().width);
  await links.first().click();
  await expect(page.locator("#horse-viewport")).toBeVisible();
  await page.getByRole("link", { name: "All experiments" }).click();
  await links.last().click();
  await expect(page.getByRole("heading", { name: /Cookie/ })).toBeVisible();
  await page.getByRole("link", { name: "All experiments" }).click();
  await expect(links).toHaveCount(2);
});
