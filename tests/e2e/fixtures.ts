import { expect, test as base, type Page } from "@playwright/test";

/** Pages that are only ours. Anything else is the internet, which tests never reach. */
const LOCAL = new Set(["localhost", "127.0.0.1"]);

/**
 * The 3D tours run in their own frames and stream splat files from a CDN. With the internet blocked they cannot load,
 * and headless CI has no real GPU, so their errors are not the page's errors. Everything else must be clean.
 */
const VIEWER = /\/(hero-viewer|stage)\b|stock-boot\.js|splat-controls\.js/;

/**
 * Bring-your-own media: the public repository ships no scans, photos or films (see README, "Bring your own scene"),
 * so a missing file under these folders is expected and is not the page's error.
 */
const OWN_MEDIA = /^\/(sample|scenes)\//;

type Fixtures = { pageErrors: string[] };

export const test = base.extend<Fixtures>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];

      // Outside pages (the live tour, fonts, CDNs) get a blank stub; other outside files are refused.
      await page.route(
        (url) => !LOCAL.has(url.hostname),
        (route) =>
          route.request().resourceType() === "document"
            ? route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>stub</title>" })
            : route.abort("blockedbyclient"),
      );

      page.on("console", (message) => {
        if (message.type() !== "error") return;
        const where = message.location().url ?? "";
        const external = where !== "" && !LOCAL.has(new URL(where, "http://localhost").hostname);
        if (external || VIEWER.test(where)) return;
        if (where && /status of 404/.test(message.text()) && OWN_MEDIA.test(new URL(where, "http://localhost").pathname)) return;
        errors.push(`console: ${message.text()} @ ${where}`);
      });
      page.on("pageerror", (error) => {
        if (VIEWER.test(error.stack ?? "")) return;
        errors.push(`pageerror: ${error.message}`);
      });

      await use(errors);
      expect(errors, "the page logged errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** The quote form refuses sends in the first 3 s after a page opens (spam guard); a person is never that quick. */
export async function waitLikeAPerson(page: Page) {
  await page.waitForFunction(() => performance.now() > 3200);
}
