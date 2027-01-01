import { test, expect } from "@playwright/test";
test("Cookie has a standalone still portrait without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/threejs-experiments/cookie/");
  await expect(page.locator("h1")).toContainText("Cookie");
  await expect(page.locator("nav")).toBeHidden();
  await expect(page.locator("body")).toHaveCSS("background-image", /data:image\/jpeg;base64,/);
  await page.close();
});
