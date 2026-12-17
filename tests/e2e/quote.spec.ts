import { expect, test, waitLikeAPerson } from "./fixtures";

/** The quote form on the front page is how every customer reaches us. Its email service is faked here. */
const SUBMIT = "https://api.web3forms.com/submit";

test.describe("quote request on the front page", () => {
  test("two taps and a contact send a readable quote request", async ({ page }) => {
    let sent: Record<string, string> | undefined;
    await page.route(SUBMIT, async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: { success: true } });
    });

    await page.goto("/");
    const form = page.locator("#quote");
    await form.scrollIntoViewIfNeeded();
    await expect(form.getByText("Step 1 of 3")).toBeVisible();
    await expect(form.getByRole("heading", { name: "What are you selling?" })).toBeVisible();
    await form.getByRole("button", { name: "An apartment" }).click();

    await expect(form.getByText("Step 2 of 3")).toBeVisible();
    await form.getByRole("button", { name: /^3.5\b/ }).click();

    await expect(form.getByText("Step 3 of 3")).toBeVisible();
    await waitLikeAPerson(page);
    await form.getByRole("textbox").fill("buyer@example.com");
    await form.getByRole("button", { name: "Send", exact: true }).click();

    await expect(form.getByRole("status")).toContainText("Your quote is on its way");
    expect(sent).toMatchObject({ from_name: "Shap3D quote request", email: "buyer@example.com" });
    // The site writes the range with its own dash character; any single character between the numbers is fine here.
    expect(sent?.subject).toMatch(/^Shap3D quote request \(real-estate\): An apartment, 3.5$/);
    expect(sent?.message).toContain("Contact: buyer@example.com");
  });

  test("a phone number is sent as a phone, not an email", async ({ page }) => {
    let sent: Record<string, string> | undefined;
    await page.route(SUBMIT, async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: { success: true } });
    });
    await page.goto("/");
    const form = page.locator("#quote");
    await form.getByRole("button", { name: "A house" }).click();
    await form.getByRole("button", { name: "6+" }).click();
    await waitLikeAPerson(page);
    await form.getByRole("textbox").fill("+372 5555 1234");
    await form.getByRole("textbox").press("Enter");
    await expect(form.getByRole("status")).toBeVisible();
    expect(sent?.phone).toBe("+372 5555 1234");
    expect(sent?.email).toBeUndefined();
  });

  test("a wrong contact is refused before anything is sent", async ({ page }) => {
    let calls = 0;
    await page.route(SUBMIT, (route) => {
      calls++;
      return route.fulfill({ json: { success: true } });
    });
    await page.goto("/");
    const form = page.locator("#quote");
    await form.getByRole("button", { name: "A house" }).click();
    await form.getByRole("button", { name: /^1.2\b/ }).click();
    await waitLikeAPerson(page);
    await form.getByRole("textbox").fill("not an email");
    await form.getByRole("button", { name: "Send", exact: true }).click();
    await expect(form.getByRole("alert")).toHaveText("Enter an email address or a phone number.");
    expect(calls).toBe(0);
  });

  test("when the email service fails, the visitor is told and can go back", async ({ page }) => {
    await page.route(SUBMIT, (route) => route.fulfill({ status: 500, json: { success: false } }));
    await page.goto("/");
    const form = page.locator("#quote");
    await form.getByRole("button", { name: "A new development" }).click();
    await form.getByRole("button", { name: "6+" }).click();
    await waitLikeAPerson(page);
    await form.getByRole("textbox").fill("buyer@example.com");
    await form.getByRole("button", { name: "Send", exact: true }).click();
    await expect(form.getByRole("alert")).toBeVisible();
    await expect(form.getByRole("status")).toHaveCount(0);
    await form.getByRole("button", { name: "Back" }).click();
    await expect(form.getByText("Step 2 of 3")).toBeVisible();
  });
});
