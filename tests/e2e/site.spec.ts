import { expect, test } from "./fixtures";

test.describe("front page", () => {
  test("the live tour opens on one click and closes again", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("#demo");
    await demo.getByRole("button", { name: "Walk through this home" }).click();
    const tour = demo.locator("iframe");
    await expect(tour).toHaveAttribute("src", /\/hero-viewer/);
    await demo.getByRole("button", { name: "Close tour" }).click();
    await expect(tour).toHaveCount(0);
    await expect(demo.getByRole("button", { name: "Walk through this home" })).toBeVisible();
  });

  test("the contact email is in the footer", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("footer a[href^='mailto:']").first()).toHaveAttribute("href", "mailto:hello@example.com");
  });
});

test.describe("cookie consent", () => {
  test("the banner shows once, and the choice is remembered", async ({ page, context }) => {
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Cookie consent" });
    await expect(banner).toBeVisible();
    await banner.getByRole("button", { name: "Necessary only" }).click();
    await expect(banner).toHaveCount(0);
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "shap3d-consent")?.value).toBe("necessary");
    await page.reload();
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(banner).toHaveCount(0);
  });
});

test.describe("old links keep working", () => {
  for (const [from, to] of [
    ["/new4", "/"],
    ["/asia", "/"],
  ]) {
    test(`${from} lands on ${to}`, async ({ page }) => {
      await page.goto(from);
      await expect(page).toHaveURL((url) => url.pathname === to);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("an unknown page shows the 404 page", async ({ page, pageErrors }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1").first()).toHaveText(/isn.t in the tour/);
    // The browser itself logs the 404 status of the document; that one is expected here.
    pageErrors.splice(0, pageErrors.length, ...pageErrors.filter((e) => !/status of 404/.test(e)));
  });
});

test.describe("brand by domain", () => {
  test("the same page is Tenzo on tenzo.ee", async ({ browser }) => {
    const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-host": "tenzo.ee" } });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveTitle(/Tenzo/);
    await expect(page).not.toHaveTitle(/Shap3D/);
    await context.close();
  });
});

test.describe("search engines", () => {
  test("robots.txt and sitemap.xml are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap: https://www.shap3d.io/sitemap.xml");
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<loc>https://www.shap3d.io</loc>");
  });
});
