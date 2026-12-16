import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import rooms from "../content/rooms.json" with { type: "json" };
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
  const mobile = viewport?.width === 390;
  const zones = [
    [0, 58],
    [42, 80],
    [45, 95],
    [0, 48],
    [0, 60],
  ];
  let index = 0;
  const state = async (name: string) => {
    await expect(page.locator("main[aria-busy=false]")).toHaveAttribute(
      "data-scene",
      name,
      { timeout: 10000 },
    );
    expect(await header()).toEqual(initial);
    await expect(page.locator("header")).toHaveCSS(
      "height",
      mobile ? "56px" : "72px",
    );
    if (existsSync("public/" + assets.logo)) {
      const logo = page.getByRole("img", { name: "SPOT LAB" });
      await expect(logo).toHaveCSS("height", mobile ? "32px" : "40px");
      await expect(logo).toHaveJSProperty("naturalWidth", 291);
    }
    if (name === "room" && !mobile) {
      const panel = page.locator(".room .panel");
      await expect(panel).toHaveCSS("background-image", /panel-frame/);
      const rect = (await panel.boundingBox())!;
      expect(rect.height).toBeCloseTo((rect.width * 1348) / 928, 0);
      const world = (await page.locator(".room .world").boundingBox())!;
      const [start, end] = zones[index];
      const room = rooms.rooms[index++];
      const cover = Math.max(world.width, world.height * 1.6);
      const x = world.x + ((world.width - cover) * room.focusX) / 100;
      if (room.panelSide === "left")
        expect(rect.x + rect.width).toBeLessThan(x + (start * cover) / 100);
      else expect(rect.x).toBeGreaterThan(x + (end * cover) / 100);
    } else if (name !== "mid") {
      await expect(
        page.locator(".panel,.overlay").filter({ visible: true }).last(),
      ).toHaveCSS("border-image-source", /panel-paper/);
    }
    if (name === "tree") {
      const world = (await page.locator(".tree .world").boundingBox())!;
      expect(world.x + world.width / 2).toBeCloseTo(
        viewport!.width * (mobile ? 0.5 : 0.68),
        0,
      );
      expect(world.y).toBeLessThanOrEqual(0);
      expect(world.y + world.height).toBeGreaterThanOrEqual(
        viewport!.height * (mobile ? 0.5 : 1) - 1,
      );
    }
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
  await expect(page.locator(".wide .glass").first()).toHaveCSS("opacity", "1");
  await page.getByText(site.hero.button).click();
  await state("mid");
  await expect(page.locator(".hotspot")).toHaveCount(6);
  if (viewport?.width === 390) {
    for (const b of await page.locator(".choice").all())
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  const glass = page.locator(".mid .glass").first();
  const first = page.locator(".hotspot").first();
  await expect(glass).toHaveCSS("opacity", "1");
  if (mobile) await first.tap();
  else {
    await first.hover();
    await expect(glass).toHaveCSS("opacity", "0");
    await page.mouse.move(1, 1);
    await expect(glass).toHaveCSS("opacity", "1");
    await first.press("Enter");
  }
  await expect(page.locator("main")).toHaveAttribute("data-scene", "window");
  await state("room");
  if (viewport?.width === 390) {
    const picture = await page.locator(".room .world").boundingBox();
    expect(picture?.y).toBe(0);
    expect(picture!.height).toBeCloseTo(viewport.height * 0.46, 0);
  }
  await expect(page.locator("article a")).toHaveAttribute(
    "href",
    "https://starikam.org",
  );
  await page.getByText(site.ui.back).click();
  await state("mid");
  await page.mouse.move(1, 1);
  await expect(glass).toHaveCSS("opacity", "0");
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
  await expect(page.locator("nav button")).toHaveCount(4);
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
  const navigate = async (label: string) => {
    if (await page.locator(".menu").isVisible())
      await page.locator(".menu").click();
    await page.locator("nav").getByText(label).click();
  };
  await navigate(site.nav.team);
  await expect(page.locator(".group")).toBeVisible();
  await navigate(site.nav.wide);
  await expect(page.locator(".enter")).toBeVisible();
  await navigate(site.nav.house);
  await expect(page.getByText(site.house.hint)).toBeVisible();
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
  await navigate(site.nav.tree);
  await page.getByText(site.ui.back).click();
  await expect(
    page.getByRole("heading", { name: site.final.title }),
  ).toBeVisible();
});

test("reversible approach", async ({ page, viewport }) => {
  await page.goto("./");
  await page.evaluate(() => document.fonts.ready);
  const mid = page.locator(".mid");
  const opacity = () =>
    mid.evaluate((el) => Number(getComputedStyle(el).opacity));
  const progress = () =>
    page
      .locator("main")
      .evaluate((el) =>
        Number(getComputedStyle(el).getPropertyValue("--progress")),
      );
  const swipe = async (start: number, end: number) => {
    const stage = page.locator("main");
    await stage.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: 100, clientY: start }],
    });
    await stage.dispatchEvent("touchend", {
      changedTouches: [{ identifier: 1, clientX: 100, clientY: end }],
    });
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
      const wide = document
        .querySelector(".wide .world")!
        .getBoundingClientRect();
      const mid = document
        .querySelector(".mid .world")!
        .getBoundingClientRect();
      return Math.max(
        Math.abs(mid.x - wide.x - (wide.width * x) / 100),
        Math.abs(mid.y - wide.y - (wide.height * y) / 100),
        Math.abs(mid.width - (wide.width * w) / 100),
        Math.abs(mid.height - (wide.height * h) / 100),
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
