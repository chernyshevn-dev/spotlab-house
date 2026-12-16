import { test, expect } from "@playwright/test";
import assets from "../content/assets.json" with { type: "json" };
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
  await expect(page.locator("nav button")).toHaveCount(3);
  await expect(page.locator(".progress")).toHaveText("2 из 6");
  await expect(page.locator('.hotspot[data-visited="true"]')).toHaveCount(2);
  await page.locator(".hotspot").nth(1).click();
  await state("room");
  for (let i = 0; i < 3; i++) {
    await page.getByText(site.ui.next).click();
    await state("room");
  }
  await expect(page.locator(".group")).toBeVisible();
  await page.getByText(site.ui.back).click();
  await state("night");
  await page.getByText(site.ui.return).click();
  await state("mid");
  await expect(page.locator(".progress")).toHaveText("6 из 6");
  expect(errors).toEqual([]);
});

test("reduced motion, navigation and remaining rooms", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.keyboard.press("Enter");
  await expect(page.locator(".hotspot").first()).toBeVisible();
  await page.locator(".back").click();
  await expect(page.locator(".enter")).toBeVisible();
  await page.getByText(site.cta.label, { exact: true }).click();
  await expect(page.getByText(site.house.help)).toBeVisible();
  await page.locator(".hotspot").nth(1).click();
  for (const count of [1, 1, 2, 0]) {
    await expect(page.locator(".panel")).toBeVisible();
    await expect(page.locator("article a")).toHaveCount(count);
    if (count) await page.getByText(site.ui.next).click();
  }
  await expect(page.locator(".group")).toBeVisible();
  await page.getByText(site.ui.next).click();
  await expect(page.locator("article a")).toHaveCount(1);
  await page.getByText(site.ui.back).click();
  await expect(page.locator(".progress")).toHaveText("5 из 6");
  await expect(page.locator(".night")).toHaveCount(0);
  await page.locator("nav").getByText(site.nav.tree).click();
  await page.getByText(site.ui.back).click();
  await expect(
    page.getByRole("heading", { name: site.final.title }),
  ).toBeVisible();
});

test("reversible approach", async ({ page, viewport }) => {
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  const mid = page.locator(".mid");
  const opacity = () => mid.evaluate(el => Number(getComputedStyle(el).opacity));
  const progress = () => page.locator("main").evaluate(el =>
    Number(getComputedStyle(el).getPropertyValue("--progress")),
  );
  const swipe = async (start: number, end: number) => {
    const stage = page.locator("main");
    await stage.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: 100, clientY: start }] });
    await stage.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 100, clientY: end }] });
  };
  if (viewport?.width === 390) {
    await swipe(400, 350);
    await expect(page.locator(".back")).toBeVisible();
    await swipe(350, 400);
  } else {
    await page.mouse.wheel(0, 500);
    await expect.poll(progress).toBeCloseTo(0.5, 2);
    await expect.poll(opacity).toBe(0);
    await expect(page.locator(".hotspot")).toHaveCount(0);
    await page.mouse.wheel(0, -250);
    await expect.poll(progress).toBeCloseTo(0.25, 2);
    await expect.poll(opacity).toBe(0);
    await page.mouse.wheel(0, 600);
    await expect.poll(progress).toBeCloseTo(0.85, 2);
    await expect.poll(opacity).toBeCloseTo(20 / 27, 2);
    const error = await page.evaluate(({ x, y, w, h }) => {
      const wide = document.querySelector(".wide .world")!.getBoundingClientRect();
      const mid = document.querySelector(".mid .world")!.getBoundingClientRect();
      return Math.max(
        Math.abs(mid.x - wide.x - wide.width * x / 100),
        Math.abs(mid.y - wide.y - wide.height * y / 100),
        Math.abs(mid.width - wide.width * w / 100),
        Math.abs(mid.height - wide.height * h / 100),
      );
    }, assets.facade.midInWide);
    expect(error).toBeLessThan(0.1);
    await page.mouse.wheel(0, 150);
    await expect(page.locator(".back")).toBeVisible();
    await expect.poll(opacity).toBe(1);
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -8);
    await expect.poll(progress).toBeCloseTo(0.96, 2);
    await expect.poll(opacity).toBe(1);
    await expect(page.locator(".hotspot")).toHaveCount(0);
    await page.mouse.wheel(0, -360);
    await expect.poll(progress).toBeCloseTo(0.6, 2);
    await expect.poll(opacity).toBe(0);
    await page.mouse.wheel(0, -600);
  }
  await expect.poll(progress).toBe(0);
  await expect.poll(opacity).toBe(0);
  await expect(page.locator(".enter")).toBeVisible();
});
