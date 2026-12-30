/** Login screen: pick an account (owner / cashier), then sign in. Demo logins are in backend/scripts/seed.ts. */
import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, username: string, password: string) {
  await page.getByLabel("שם משתמש").fill(username);
  await page.getByLabel("סיסמה").fill(password);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
}

test("owner account opens the register with the owner screens", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /עובד\/ת קופה/ })).toBeVisible();
  await page.getByRole("button", { name: /בעל המכולת/ }).click();
  await signIn(page, "owner", "wrong-password");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("שם משתמש או סיסמה שגויים");
  await signIn(page, "owner", "owner1234");
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "ניהול" })).toBeVisible();
});

test("cashier account refuses an owner's login, and opens without the owner screens", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /עובד\/ת קופה/ }).click();
  await signIn(page, "owner", "owner1234");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("בחרו את החשבון השני");
  expect((await page.request.get("/api/me")).status()).toBe(401); // no session was opened

  await page.getByRole("button", { name: "החלפה" }).click();
  await page.getByRole("button", { name: /עובד\/ת קופה/ }).click();
  await signIn(page, "employee", "employee1234");
  await expect(page).toHaveURL("/");
  await expect(page.getByPlaceholder(/חיפוש לקוח/)).toBeVisible();
  await expect(page.getByRole("link", { name: "ניהול" })).toHaveCount(0);
});
