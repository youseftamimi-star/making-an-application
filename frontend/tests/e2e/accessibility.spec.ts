/** Accessibility menu: fixed button on every page, settings apply to <html> and survive a reload. */
import { expect, test } from "@playwright/test";

const html = (page: import("@playwright/test").Page) => page.locator("html");

test("accessibility menu: text size, contrast, toggles, keyboard, reset, persists", async ({ page }) => {
  await page.goto("/login"); // works before logging in too
  const fab = page.getByRole("button", { name: "תפריט נגישות" });
  await expect(fab).toHaveAttribute("aria-expanded", "false");
  await fab.click();
  const menu = page.getByRole("dialog", { name: "תפריט נגישות" });
  await expect(menu).toBeVisible();
  await expect(fab).toHaveAttribute("aria-expanded", "true");

  await menu.getByRole("button", { name: "הגדלת טקסט" }).click();
  await menu.getByRole("button", { name: "הגדלת טקסט" }).click();
  await expect(menu.locator("output")).toHaveText("125%");
  await expect(html(page)).toHaveAttribute("style", /font-size: 125%/);

  await menu.getByRole("button", { name: "ניגודיות גבוהה" }).click();
  await expect(menu.getByRole("button", { name: "ניגודיות גבוהה" })).toHaveAttribute("aria-pressed", "true");
  await expect(html(page)).toHaveClass(/a11y-contrast-high/);
  await menu.getByRole("button", { name: "גווני אפור" }).click();
  await expect(html(page)).toHaveClass(/a11y-contrast-gray/);
  await expect(html(page)).not.toHaveClass(/a11y-contrast-high/);

  await menu.getByRole("button", { name: "הדגשת קישורים וכפתורים" }).click();
  await expect(html(page)).toHaveClass(/a11y-links/);

  // Escape closes and returns focus to the button (keyboard users don't get lost)
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(fab).toBeFocused();

  // saved on this device: applies again after a reload, before the menu is opened
  await page.reload();
  await expect(html(page)).toHaveClass(/a11y-contrast-gray/);
  await expect(html(page)).toHaveClass(/a11y-links/);
  await expect(html(page)).toHaveAttribute("style", /font-size: 125%/);

  // keyboard only: Enter opens it, reset clears everything
  await fab.focus();
  await page.keyboard.press("Enter");
  await menu.getByRole("button", { name: "איפוס הגדרות" }).click();
  await expect(html(page)).not.toHaveClass(/a11y-/);
  await expect(menu.locator("output")).toHaveText("100%");
});

test("accessibility statement is public and linked from the menu", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "הצהרת נגישות" }).click();
  await expect(page).toHaveURL("/accessibility");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("הצהרת נגישות");
  await expect(page.getByRole("main")).toContainText("5568");
});
