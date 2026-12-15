import { test, expect } from "@playwright/test";
import { windows } from "../src/content/windows";
import { funds } from "../src/content/funds";
test("three windows", async ({ page }) => {
  await page.goto("http://127.0.0.1:4174/e2e/three.html");
  await expect(page.getByText("0 из 3 окон горят")).toBeVisible();
});
test("house", async ({ page, browserName, viewport }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const panes = page.locator(".pane");
  const dialog = page.getByRole("dialog");
  const shot = async (name: string) => {
    if (process.env.SHOTS && browserName === "chromium") {
      await page.waitForTimeout(900);
      await page.screenshot({
        path: "docs/screens/" + viewport?.width + "-" + name + ".png",
      });
    }
  };
  await expect(
    page.getByText("0 из " + windows.length + " окон горят"),
  ).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await expect(page.locator(".play")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /поддержать|пожертвовать/i }),
  ).toHaveCount(0);
  await expect(page.locator(".external")).toHaveCount(funds.length);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await shot("start");
  await page.getByRole("button", { name: /Зажечь окна/ }).click();
  await expect(panes.first()).toBeFocused();
  for (let i = 0; i < windows.length; i++) {
    const pane = panes.nth(i);
    await pane.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(":focus")).toHaveCount(1);
    for (const link of await page.locator(".external").all()) {
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      await expect(link).toHaveAttribute("href", /^https:\/\//);
    }
    if (i === 0) {
      await shot("room");
      await page.keyboard.press("Escape");
    } else await dialog.getByRole("button", { name: /К дому/ }).click();
    await expect(pane).toBeFocused();
    await expect(pane).toHaveAttribute("aria-pressed", "true");
    if (i === 1) await shot("two");
  }
  await expect(page.locator("h1")).toHaveText("С Новым годом!");
  expect(errors).toEqual([]);
});
