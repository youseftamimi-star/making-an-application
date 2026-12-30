/** After a payment the register offers a ready WhatsApp message. WhatsApp itself is never opened here. */
import { expect, test, type Page } from "@playwright/test";

async function pay(page: Page, button: string, amount: string) {
  await page.goto("/");
  await page.getByPlaceholder(/חיפוש לקוח/).fill("דנ");
  await expect(page.locator("main ul li a")).toHaveCount(1);
  await page.locator("main ul li a").click();
  await page.getByPlaceholder("0").fill(amount);
  await page.getByRole("button", { name: button }).click();
  for (const d of "1234") await page.getByRole("dialog").getByRole("button", { name: d, exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("payment offers a WhatsApp message with the paid amount and what is left; a debt doesn't", async ({ page }) => {
  const login = await page.request.post("/api/auth/login", { data: { username: "employee", password: "employee1234" } });
  expect(login.ok()).toBeTruthy();
  const link = page.getByRole("link", { name: /שליחה בוואטסאפ/ });
  const rows = await (await page.request.get("/api/customers?q=" + encodeURIComponent("דנה"))).json();
  const left = (rows[0].balance - 200) / 100;

  await pay(page, "רישום תשלום", "2");
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.origin + url.pathname).toBe("https://wa.me/972501234567");
  const text = url.searchParams.get("text")!;
  expect(text).toContain("שילמת 2 ₪, נשאר " + left.toFixed(left % 1 ? 2 : 0) + " ₪.");
  expect(text).toContain("שלום דנה כהן");
  await page.getByRole("button", { name: "סגירה" }).click();
  await expect(link).toHaveCount(0);

  await pay(page, "רישום חוב", "2");
  await expect(page.getByPlaceholder(/חיפוש לקוח/)).toBeVisible();
  await expect(link).toHaveCount(0);
});
