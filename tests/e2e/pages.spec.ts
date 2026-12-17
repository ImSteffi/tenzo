import { expect, test } from "./fixtures";

/** The pages a visitor reaches, and the heading each one must show. */
const PAGES: [path: string, heading: RegExp][] = [
  ["/", /Phone photos\s*Walkable home/],
];

for (const [path, heading] of PAGES) {
  test(`${path} loads with its heading and no errors`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Shap3D/);
    await expect(page.locator("h1").first()).toHaveText(heading);
    await expect(page.locator("h1").first()).toBeVisible();
    // Let client code (scroll story, cookie banner, lazy parts) run before the error check.
    await page.waitForLoadState("networkidle");
  });
}

test("/scan shows the scan animation without errors", async ({ page }) => {
  const response = await page.goto("/scan");
  expect(response?.status()).toBe(200);
  await page.waitForLoadState("networkidle");
});
