/** Login screen: pick an account (owner / cashier), then sign in with a 4-digit code or a password. Demo logins are in backend/scripts/seed.ts. */
import { expect, test, type Page } from "@playwright/test";

async function tapCode(page: Page, digits: string) {
  for (const d of digits) await page.getByRole("button", { name: d, exact: true }).click();
}

async function signIn(page: Page, username: string, password: string) {
  const toPassword = page.getByRole("button", { name: /כניסה עם סיסמה/ });
  if (await toPassword.isVisible()) await toPassword.click();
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

test("4-digit code: the 4th digit signs in, and a code only opens its own account", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /עובד\/ת קופה/ }).click();
  await expect(page.getByLabel("שם משתמש")).toHaveCount(0);
  await tapCode(page, "1111"); // the owner's code
  await expect(page.getByRole("main").getByRole("alert")).toContainText("קוד שגוי");
  expect((await page.request.get("/api/me")).status()).toBe(401);
  await tapCode(page, "2222");
  await expect(page).toHaveURL("/");
  await expect(page.getByPlaceholder(/חיפוש לקוח/)).toBeVisible();
  await expect(page.getByRole("link", { name: "ניהול" })).toHaveCount(0);
});

test("owner sets a login code for an employee; a taken code is refused", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /בעל המכולת/ }).click();
  await tapCode(page, "1111");
  await expect(page).toHaveURL("/");
  const res = await page.request.post("/api/staff", {
    data: { name: "רמי", username: "rami", password: "rami12345", role: "employee" },
  });
  expect(res.ok()).toBeTruthy();
  expect(await (await page.request.get("/api/staff")).text()).not.toMatch(/argon2|Hash"/);

  await page.goto("/admin");
  await page.getByRole("button", { name: "עובדים" }).click();
  await page.getByRole("button", { name: "קוד כניסה: רמי" }).click();
  const field = page.getByLabel("קוד כניסה חדש לרמי");
  await field.fill("2222");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("הקוד תפוס");
  await field.fill("3333");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(field).toHaveCount(0);

  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: /עובד\/ת קופה/ }).click();
  await tapCode(page, "3333");
  await expect(page).toHaveURL("/");
  expect(((await (await page.request.get("/api/me")).json()) as { username: string }).username).toBe("rami");
});

test("every menu link is fully visible on narrow and wide screens, without scrolling sideways", async ({ page }) => {
  // one login for all widths: logins are rate limited per user
  const res = await page.request.post("/api/auth/login", { data: { username: "owner", password: "owner1234" } });
  expect(res.ok()).toBeTruthy();
  await page.goto("/");
  const nav = page.getByRole("navigation");
  for (const width of [360, 600, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of ["קופה", "עסקאות אחרונות", "עזרה בסתר", "ניהול"]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeInViewport({ ratio: 1 });
    }
    expect(await nav.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  }
});
