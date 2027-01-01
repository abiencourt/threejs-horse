import { test, expect } from "@playwright/test";

test("procedural horse accepts movement, lighting and camera controls", async ({
  page,
}, testInfo) => {
  test.setTimeout(80000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/threejs-experiments/horse/");
  await page.getByRole("button", { name: "Launch 3D experiment" }).click();
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-state", "ready", {
    timeout: 35000,
  });
  await expect(page.locator("#horse-canvas canvas")).toBeVisible();
  await expect(page.locator("#horse-controls")).toBeVisible();
  for (const name of ["Walk", "Trot", "Idle"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("#horse-viewport")).toHaveAttribute("data-gait", name.toLowerCase());
  }
  await page.getByRole("button", { name: "Dusk" }).click();
  await expect(page.getByRole("button", { name: "Dusk" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-light", "dusk");
  await page.getByRole("button", { name: "Rotate left" }).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Day" }).click();
  await expect
    .poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth, innerWidth)))
    .toBeLessThanOrEqual(page.viewportSize().width);
  expect(errors).toEqual([]);
  await page
    .locator("#horse-viewport")
    .screenshot({ path: testInfo.outputPath("horse.png"), timeout: 30000 });
});

test("horse retains the static preview if the 3D bundle fails", async ({ page }) => {
  await page.route("**/horse.bundle.js", (route) => route.abort());
  await page.goto("/threejs-experiments/horse/");
  await page.getByRole("button", { name: "Launch 3D experiment" }).click();
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-state", "fallback");
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-error", "bundle");
  await expect(page.getByRole("status")).toContainText("The 3D demo file could not be loaded");
  await expect(page.getByRole("status")).toContainText("npm run build");
  await expect(page.locator(".horse-poster")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload page" })).toBeEnabled();
});

test("horse reports an unavailable WebGL 2 context separately", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl2") return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto("/threejs-experiments/horse/");
  await page.getByRole("button", { name: "Launch 3D experiment" }).click();
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-error", "webgl");
  await expect(page.getByRole("status")).toContainText("WebGL 2 is unavailable");
  await expect(page.locator(".horse-poster")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload page" })).toBeEnabled();
});

test("horse distinguishes scene initialization errors from missing files and WebGL", async ({
  page,
}) => {
  await page.route("**/horse.bundle.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'export function startHorse() { throw new Error("Scene initialization failed") }',
    }),
  );
  await page.goto("/threejs-experiments/horse/");
  await page.getByRole("button", { name: "Launch 3D experiment" }).click();
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-error", "initialization");
  await expect(page.getByRole("status")).toContainText("The 3D scene could not start");
  await expect(page.locator(".horse-poster")).toBeVisible();
});

test("horse falls back to a context without antialiasing", async ({ page }) => {
  test.setTimeout(80000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl2" && args[0]?.antialias) return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto("/threejs-experiments/horse/");
  await page.getByRole("button", { name: "Launch 3D experiment" }).click();
  await expect(page.locator("#horse-viewport")).toHaveAttribute("data-state", "ready", {
    timeout: 35000,
  });
  await expect(page.locator("#horse-canvas canvas")).toBeVisible();
});
