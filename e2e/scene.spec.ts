import { test, expect } from "@playwright/test";
import data from "../content/windows.json" with { type: "json" };
import site from "../content/site.json" with { type: "json" };
test("house, rooms and partners on Pages", async ({
  page,
  browserName,
  viewport,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  const shot = async (name: string) => {
    if (process.env.SHOTS && browserName === "chromium") {
      await page.waitForTimeout(500);
      await page.screenshot({
        path: "docs/screens/" + viewport?.width + "-" + name + ".png",
      });
    }
  };
  await expect(page.locator("h1")).toHaveText(site.hero.h1);
  await expect(page.locator("video")).toHaveCount(0);
  await expect(page.locator("#funds a[target=_blank]")).toHaveCount(5);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await shot("start");
  await page.locator(".paper a").click();
  await page.waitForTimeout(850);
  await shot("house");
  const dialog = page.getByRole("dialog");
  for (const [i, w] of data.windows.entries()) {
    const pane = page.locator(".window").nth(i);
    await pane.click();
    await expect(dialog).toHaveClass("outside");
    if (i !== 0) await dialog.locator(".next").click();
    await expect(dialog).toHaveClass("inside");
    await expect(dialog.locator(".charity a")).toHaveCount(w.fundIds.length);
    if (w.id === "kids") await shot("room");
    if (w.id === "team") {
      await expect(dialog.locator("figure")).toHaveCount(5);
      await shot("team");
    }
    if (i % 2) await dialog.locator(".back").click();
    else await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(pane).toBeFocused();
  }
  await page.locator(".tree").click();
  await page.waitForTimeout(900);
  await expect(page.locator(".fir i")).toHaveCount(11);
  const first = page.locator(".names li button").first();
  if (viewport?.width === 390) await first.tap();
  else await first.hover();
  await expect(page.locator(".fir i").first()).toHaveClass("glow");
  await shot("partners");
  await page.locator(".night").evaluate((el) => el.scrollIntoView());
  await page.waitForTimeout(900);
  await shot("final");
  expect(errors).toEqual([]);
});

test("keyboard and reduced motion preserve the exterior view", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#help");
  const opener = page.locator(".window").first();
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveClass("outside");
  await expect(dialog.locator(".zoomArt")).toBeHidden();
  await expect(dialog.locator(".back")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.locator(".next")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveClass("inside");
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});
