import { test, expect } from "@playwright/test";
import site from "../content/site.json" with { type: "json" };

test("one fixed scene on Pages", async ({ page, viewport }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  const header = () =>
    page
      .locator("header")
      .evaluate((el) => [el.className, el.getBoundingClientRect().toJSON()]);
  const initial = await header();
  const state = async (name: string) => {
    await expect(page.locator("main[aria-busy=false]")).toHaveAttribute(
      "data-scene",
      name,
      { timeout: 10000 },
    );
    expect(await header()).toEqual(initial);
    expect(
      await page.evaluate(() => [
        document.scrollingElement!.scrollHeight - innerHeight,
        document.scrollingElement!.scrollWidth - innerWidth,
        location.hash,
      ]),
    ).toEqual([0, 0, ""]);
    if (process.env.SHOTS) {
      await page.waitForTimeout(650);
      await page.screenshot({
        path: "/tmp/scene-" + viewport?.width + "-" + name + ".png",
      });
    }
  };
  await state("wide");
  await page.getByText(site.hero.button).click();
  await state("mid");
  await expect(page.locator(".hotspot")).toHaveCount(6);
  if (viewport?.width === 390) {
    for (const b of await page.locator(".choice").all())
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator(".hotspot").first().press("Enter");
  await expect(page.locator("main")).toHaveAttribute("data-scene", "window");
  await state("room");
  if (viewport?.width === 390) {
    const picture = await page.locator(".room .world").boundingBox();
    expect(picture?.y).toBe(56);
    expect(picture!.height).toBeCloseTo(viewport.height * 0.45, 0);
  }
  await expect(page.locator("article a")).toHaveAttribute(
    "href",
    "https://starikam.org",
  );
  await page.getByText(site.ui.back).click();
  await state("mid");
  await page.locator(".hotspot").last().click();
  await state("tree");
  const names = page.locator(".partners button");
  const balls = page.locator(".ball");
  await expect(balls).toHaveCount(11);
  await names.nth(11).hover();
  await expect(balls.first()).toHaveAttribute("data-lit", "true");
  await balls.nth(1).hover();
  await expect(names.nth(12)).toHaveAttribute("data-lit", "true");
  await page.keyboard.press("Escape");
  await state("mid");
  await page.getByText(site.nav.night, { exact: true }).click();
  await state("night");
  await page.getByText(site.ui.return).click();
  await state("mid");
  expect(errors).toEqual([]);
});

test("reduced motion, navigation and remaining rooms", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.keyboard.press("Enter");
  await expect(page.locator(".hotspot").first()).toBeVisible();
  await page.mouse.wheel(0, -120);
  await expect(page.locator(".intro")).toBeVisible();
  await page.getByText(site.cta.label, { exact: true }).click();
  await expect(page.getByText(site.house.help)).toBeVisible();
  await page.locator(".hotspot").nth(1).click();
  for (const count of [1, 1, 2, 0]) {
    await expect(page.locator(".panel")).toBeVisible();
    await expect(page.locator("article a")).toHaveCount(count);
    if (count === 2) await expect(page.getByText(site.ui.final)).toBeVisible();
    if (count) await page.getByText(site.ui.next).click();
  }
  await expect(page.locator(".group")).toBeVisible();
  await page.getByText(site.ui.final).click();
  await expect(
    page.getByRole("heading", { name: site.final.title }),
  ).toBeVisible();
});
