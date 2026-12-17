import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import rooms from "../content/rooms.json" with { type: "json" };
import assets from "../content/assets.json" with { type: "json" };
import site from "../content/site.json" with { type: "json" };

async function openScene(page: Page) {
  // Stage starts this preload when it installs the keyboard and wheel handlers.
  const ready = page.waitForResponse("**/" + assets.tree.close);
  await page.goto("./");
  await ready;
}

test("one fixed scene on Pages", async ({ page, viewport }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openScene(page);
  await page.evaluate(() => document.fonts.ready);
  const title = "Дом, в котором есть место добру — SPOT LAB";
  await expect(page).toHaveTitle(title);
  for (const [property, value] of Object.entries({
    "og:title": title,
    "og:description": site.hero.lead[0],
    "og:locale": "ru_RU",
    "og:type": "website",
    "og:image":
      "https://chernyshevn-dev.github.io/spotlab-house/assets/r15/wide-day.webp",
  })) {
    await expect(page.locator(`meta[property="${property}"]`)).toHaveAttribute(
      "content",
      value,
    );
  }
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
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
  ];
  const checkPanel = async (selector: string, wide: boolean) => {
    const panel = page.locator(selector);
    const rect = (await panel.boundingBox())!;
    const decorated = mobile && (await panel.locator(".sheet-spruce").count()) > 0;
    await expect(panel).toHaveCSS(
      "border-radius",
      decorated ? "24px 24px 0px 0px" : "24px",
    );
    await expect(panel).toHaveCSS("backdrop-filter", /blur/);
    await expect(panel).toHaveCSS("background-image", "none");
    if (mobile && wide) {
      expect(rect.height).toBeLessThanOrEqual(viewport!.height * 0.72);
      expect(rect.width).toBe(viewport!.width);
      expect(rect.y + rect.height).toBeCloseTo(viewport!.height, 0);
      await expect(panel).toHaveCSS("overflow", decorated ? "clip" : "hidden");
      const scroll = panel.locator(".scroll");
      await expect(scroll).toHaveJSProperty("scrollTop", 0);
      const area = (await scroll.boundingBox())!;
      const actions = panel.locator(
        ".actions button, .fund-links a, .paper-content > button",
      );
      expect(await actions.count()).toBeGreaterThan(0);
      for (const action of await actions.all()) {
        await expect(action).toBeInViewport({ ratio: 1 });
        expect((await action.boundingBox())!.y).toBeGreaterThanOrEqual(
          area.y + area.height - 0.1,
        );
      }
    } else {
      await expect(panel).toBeInViewport({ ratio: 1 });
      if (viewport?.width === 1440 && wide) {
        expect(rect.x).toBeCloseTo(57.6, 0);
        expect(rect.width).toBeCloseTo(680, 0);
        expect(rect.y + rect.height).toBeCloseTo(
          selector.includes("night") ? 882 : 846,
          0,
        );
      }
    }
    return rect;
  };
  let index = 0;
  let shot = 0;
  const state = async (name: string) => {
    await expect(page.locator("main[aria-busy=false]")).toHaveAttribute(
      "data-scene",
      name,
      { timeout: 10000 },
    );
    const spruce = page.locator(".frame:not([inert]) .sheet-spruce:visible");
    if (mobile && ["wide", "mid", "night"].includes(name)) {
      await expect(spruce).toHaveCount(1);
      const variant = name === "night" ? "night" : "day";
      await expect(spruce).toHaveCSS(
        "background-image",
        new RegExp(assets.sheetSpruce[variant]),
      );
      const rect = (await spruce.boundingBox())!;
      expect(rect.width).toBeCloseTo(viewport!.width, 1);
      expect(rect.y + rect.height).toBeCloseTo(viewport!.height, 1);
      const bottom = await spruce.evaluate((el) => {
        const items = el.parentElement!.querySelectorAll(
          "button, .progress, .picker, .scroll, small",
        );
        return Math.max(
          ...Array.from(items, (item) => item.getBoundingClientRect().bottom),
        );
      });
      expect(bottom).toBeLessThanOrEqual(rect.y);
    } else {
      await expect(spruce).toHaveCount(0);
    }
    expect(await header()).toEqual(initial);
    await expect(page.locator("header")).toHaveCSS(
      "height",
      mobile ? "56px" : "72px",
    );
    if (existsSync("public/" + assets.logo)) {
      const logo = page.getByRole("img", { name: site.brand, exact: true });
      await expect(logo).toHaveCSS("height", mobile ? "32px" : "40px");
      await expect(logo).toHaveJSProperty("naturalWidth", 291);
    }
    const current = page.locator("nav [aria-current]");
    if (name === "night") await expect(current).toHaveCount(0);
    else
      await expect(current).toHaveText(
        name === "wide"
          ? site.nav.wide
          : name === "tree"
            ? site.nav.tree
            : name === "room" && (await page.locator(".group").count())
              ? site.nav.team
              : site.nav.house,
      );
    if (name === "wide") {
      await expect(page.locator(".intro small")).toBeInViewport({ ratio: 1 });
      await expect(page.locator(".intro small")).toHaveJSProperty(
        "innerText",
        mobile ? site.hero.swipe : site.hero.gesture,
      );
    }
    if (name === "wide" || name === "night")
      await expect(page.locator(".overlay button")).toBeInViewport({
        ratio: 1,
      });
    if (name === "wide" && mobile) {
      await page.locator(".menu").click();
      await checkPanel("nav", false);
      await page.locator(".menu").click();
    }
    for (const area of await page
      .locator(".panel, .overlay")
      .locator(".paper-content, .scroll")
      .all()) {
      expect(
        await area.evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBeLessThanOrEqual(0);
    }
    if (name !== "mid") {
      const panel = page.locator(".panel, .overlay");
      await expect(panel.locator("h1,h2")).toHaveCSS("font-family", /Lora/);
      await expect(panel.locator(".garland")).toHaveCount(
        Number(!!assets.panelGarland),
      );
      await expect(panel.locator(".corner")).toHaveCount(
        Number(!!assets.panelCorner),
      );
      if (name !== "tree") {
        const primary = panel.locator("button.pill");
        await expect(primary).toHaveCSS(
          "background-color",
          /rgb\(63, 68, 48\)|rgb\(48, 53, 34\)/,
        );
        const row = (await panel.locator(".group").count())
          ? panel.locator(".actions")
          : primary;
        expect((await row.boundingBox())!.width).toBeCloseTo(
          await panel.locator(".paper-content").evaluate((el) => {
            const style = getComputedStyle(el);
            return (
              el.getBoundingClientRect().width -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight)
            );
          }),
          0,
        );
      }
    }
    if (name !== "mid" || mobile) {
      const frame = page.locator("." + name);
      const decor = frame.locator(".garland");
      await expect(decor).toHaveCSS(
        "background-image",
        new RegExp(mobile ? assets.panelGarlandMobile : assets.panelGarland),
      );
      const band = (await decor.boundingBox())!;
      expect(band.height).toBeCloseTo((band.width * 336) / 1440, 0);
      const blocks = frame.locator(
        ".copy, .eyebrow, h1, h2, h3, p, img, .logo, .pill, .actions, .grid, .partners, .people, small",
      );
      for (const rect of await blocks.evaluateAll((nodes) =>
        nodes.flatMap((node) =>
          Array.from(node.getClientRects(), (r) => r.top),
        ),
      ))
        expect(rect).toBeGreaterThanOrEqual(band.y + band.height - 0.1);
    }
    if (mobile) {
      const frame = page.locator("." + name);
      const sheet = frame.locator(".panel, .overlay, .house-sheet");
      const bounds = (await sheet.boundingBox())!;
      expect(bounds.height).toBeLessThanOrEqual(viewport!.height * 0.72);
      if (name === "room") {
        const art = (await frame.locator(".world").boundingBox())!;
        expect(art.y + art.height).toBeCloseTo(bounds.y, 0);
      }
      const copy = (await sheet.locator(".copy,.grid").boundingBox())!;
      const buttons = await sheet
        .locator(
          ".actions, .fund-links:visible, .paper-content > button, .back",
        )
        .all();
      const first = (await buttons[0].boundingBox())!;
      expect(first.y - copy.y - copy.height).toBeLessThan(30);
      for (const target of await frame
        .locator("button:visible, a:visible")
        .all()) {
        const rect = (await target.boundingBox())!;
        if (Math.min(rect.width, rect.height) < 44) {
          expect(
            await target.evaluate((el) => {
              const style = getComputedStyle(el, "::before");
              return Math.min(
                parseFloat(style.width),
                parseFloat(style.height),
              );
            }),
          ).toBeGreaterThanOrEqual(44);
        }
      }
    }
    if (name === "room") {
      const links = page.locator(".room a:visible");
      await expect(links).toHaveCount(await page.locator("article").count());
      for (const link of await links.all()) {
        await expect(link).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
    }
    const split = await page.locator(".split").count();
    if (split) {
      await expect(page.locator("figcaption")).toHaveText([
        "Максим Лутчак",
        "Саша Бударин",
        "Пал Сергеич",
        "Татьяна Жемчужникова",
        "Любовь Генриховна",
      ]);
      const group = (await page.locator(".group").boundingBox())!;
      const text = (await page.locator(".split p").first().boundingBox())!;
      expect(text.y).toBeGreaterThanOrEqual(group.y + group.height - 0.1);
      const art = (await page.locator(".split .world").boundingBox())!;
      const photos = (await page.locator(".split .panel").boundingBox())!;
      if (mobile) expect(art.y + art.height).toBeCloseTo(photos.y, 0);
      else expect(art.x + art.width).toBeCloseTo(photos.x, 0);
      for (const photo of await page.locator(".split img").all())
        await expect(photo).toBeInViewport({ ratio: 1 });
    }
    if (name !== "mid" && !split)
      await checkPanel(
        "." + name + " :is(.panel,.overlay)",
        mobile || name === "wide" || name === "night",
      );
    if (mobile) {
      const scene = (await page.locator("." + name + " .world").boundingBox())!;
      const panel = (await page
        .locator("." + name + " :is(.panel,.overlay,.house-sheet)")
        .boundingBox())!;
      const gap = panel.y - scene.y - scene.height;
      if (["wide", "mid", "night"].includes(name)) {
        const ratio = scene.width / scene.height;
        if (process.env.SHOTS) console.log(name, { ratio, gap });
        expect(Math.abs(ratio - 1.6)).toBeLessThanOrEqual(0.01);
        expect(panel.y + panel.height).toBeCloseTo(viewport!.height, 1);
      }
      expect(gap).toBeLessThanOrEqual(0);
    }
    if (name === "room" && !mobile && !split) {
      const rect = (await page.locator(".room .panel").boundingBox())!;

      const world = (await page.locator(".room .world").boundingBox())!;
      const [start, end] = zones[index];
      const room = rooms.rooms[index++];
      const cover = Math.max(world.width, world.height * 1.6);
      const x = world.x + ((world.width - cover) * room.focusX) / 100;
      if (room.panelSide === "left")
        expect(rect.x + rect.width).toBeLessThan(x + (start * cover) / 100);
      else expect(rect.x).toBeGreaterThan(x + (end * cover) / 100);
    }
    if (name === "tree") {
      const world = (await page.locator(".tree .world").boundingBox())!;
      const panel = (await page.locator(".tree .panel").boundingBox())!;
      const bar = (await page.locator("header").boundingBox())!;
      const { width, height } = viewport!;
      const { x, y, w, h } = assets.tree.treeBox;
      const left = world.x + (world.width * x) / 100;
      const top = world.y + (world.height * y) / 100;
      const right = left + (world.width * w) / 100;
      const bottom = top + (world.height * h) / 100;
      const start = mobile ? 0 : panel.x + panel.width;
      const upper = bar.y + bar.height + height * 0.02;
      const lower = mobile ? panel.y - 8 : height * 0.97;
      expect(left).toBeGreaterThanOrEqual(start - 0.1);
      expect(right).toBeLessThanOrEqual(width + 0.1);
      expect(top).toBeGreaterThanOrEqual(upper - 0.1);
      expect(bottom).toBeLessThanOrEqual(lower + 0.1);
      if (mobile) {
        expect((left + right) / 2).toBeCloseTo(width / 2, 0);
        for (const partner of (
          await page.locator(".partners button").all()
        ).slice(0, 2)) {
          await expect(partner).toBeInViewport({ ratio: 1 });
          expect((await partner.boundingBox())!.height).toBeGreaterThanOrEqual(
            44,
          );
        }
      } else {
        const gap = left - start;
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThanOrEqual(48);
        // Also check the first high-contrast needles (x=491 in the v14 source).
        // Faint tips at the treeBox boundary can disappear when downscaled.
        const visibleGap = world.x + world.width * (491 / 1440) - start;
        expect(visibleGap).toBeGreaterThanOrEqual(0);
        expect(visibleGap).toBeLessThanOrEqual(48);
        if (process.env.SHOTS)
          console.log(width, "visible tree gap", visibleGap);
        const partners = page.locator(".partners button");
        await expect(partners).toHaveCount(18);
        for (const partner of await partners.all())
          await expect(partner).toBeInViewport({ ratio: 1 });
      }
      expect((top + bottom) / 2).toBeCloseTo((upper + lower) / 2, 0);
      expect(Math.min(left - start, top - upper)).toBeCloseTo(0, 0);
      if (!mobile) {
        expect(panel.y).toBeCloseTo(upper, 0);
        expect(panel.height).toBeCloseTo(lower - upper, 0);
      }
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
        path:
          "/tmp/scene-" + viewport?.width + "-" + ++shot + "-" + name + ".png",
      });
    }
    if (name === "room") {
      const logo = page.locator("article .logo");
      if (await logo.count()) {
        await expect(logo.locator("img")).toHaveCSS("object-fit", "contain");
        await expect(logo.locator("img")).toHaveCSS(
          "filter",
          /brightness\(0\)/,
        );
        await expect(logo).toHaveCSS("background-color", "rgb(241, 238, 228)");
        if (process.env.SHOTS) {
          await logo.scrollIntoViewIfNeeded();
          await logo.screenshot({
            path: "/tmp/logo-" + viewport!.width + "-" + shot + ".png",
          });
        }
      }
    }
  };
  await state("wide");
  await expect(page.locator(".wide .dark")).toHaveCSS(
    "background-image",
    new RegExp(assets.windowLight.dark),
  );
  const wideLight = page.locator(".wide .light").first();
  await expect(wideLight).toHaveCSS("opacity", "0");
  if (!mobile) {
    await page.locator(".preview").first().focus();
    await expect(wideLight).toHaveCSS("opacity", "1");
  }
  await page.getByText(site.hero.button).click();
  await state("mid");
  await expect(page.locator(".hotspot")).toHaveCount(6);
  if (viewport?.width === 390) {
    for (const b of await page.locator(".choice").all())
      expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  const midBox = (await page.locator(".mid .world").boundingBox())!;
  const checkFraming = async (selector: string) => {
    const rect = (await page.locator(selector).boundingBox())!;
    for (const key of ["x", "y", "width", "height"] as const)
      expect(Math.abs(rect[key] - midBox[key])).toBeLessThan(0.01);
  };
  const light = page.locator(".mid .light").first();
  const first = page.locator(".hotspot").first();
  await expect(light).toHaveCSS("opacity", "0");
  await first.hover();
  await expect(light).toHaveCSS("opacity", "1");
  if (process.env.SHOTS)
    await page.screenshot({ path: `/tmp/scene-${viewport!.width}-hover.png` });
  await page.mouse.move(1, 1);
  await expect(light).toHaveCSS("opacity", "0");
  if (mobile) await first.tap();
  else await first.press("Enter");
  await expect(page.locator("main")).toHaveAttribute("data-scene", "window");
  if (process.env.SHOTS)
    await page.screenshot({ path: `/tmp/scene-${viewport!.width}-window.png` });
  await state("room");
  await expect(page.locator("article a")).toHaveAttribute(
    "href",
    "https://starikam.org",
  );
  await page.getByText(site.ui.back).click();
  await state("mid");
  await page.mouse.move(1, 1);
  await expect(light).toHaveCSS("opacity", "1");
  await expect(page.locator(".wide .light").first()).toHaveCSS("opacity", "1");
  await page.locator(".hotspot").last().click();
  await state("tree");
  const names = page.locator(".partners button");
  const balls = page.locator(".ball");
  await expect(balls).toHaveCount(11);
  const lit = page.locator('.ball[data-lit="true"]');
  for (let i = 0; i < (await names.count()); i++) {
    const name = names.nth(i);
    if (mobile) await name.tap();
    else await name.hover();
    await expect(name).toHaveAttribute("data-lit", "true");
    if (i < 11) {
      await expect(lit).toHaveCount(1);
      await expect(balls.nth(i)).toHaveAttribute("data-lit", "true");
      await expect(lit).toHaveAccessibleName(await name.innerText());
      if (process.env.SHOTS && (i === 0 || i === 10)) {
        await page.waitForTimeout(300);
        await page.screenshot({
          path: `/tmp/scene-${viewport!.width}-ball-${i + 1}.png`,
        });
      }
    } else {
      await expect(lit).toHaveCount(0);
      expect(
        await name.evaluate((el) => getComputedStyle(el, "::after").boxShadow),
      ).not.toBe("none");
    }
  }
  await names.nth(3).focus();
  await expect(balls.nth(3)).toHaveAttribute("data-lit", "true");
  await names.nth(14).focus();
  await expect(lit).toHaveCount(0);
  await balls.nth(1).hover();
  await expect(names.nth(1)).toHaveAttribute("data-lit", "true");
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
  await expect(
    page.getByText(site.ui.nextHouse, { exact: true }),
  ).toBeVisible();
  await page.getByText(site.ui.back).click();
  const night = page.locator(".night");
  await night.waitFor({ timeout: 10000 });
  await checkFraming(".night .world");
  await expect(page.locator(".mid .all-lit")).toHaveCSS(
    "background-image",
    new RegExp(assets.windowLight.allLit),
  );
  if (process.env.SHOTS) {
    await night.evaluate((el) => {
      const fade = el.getAnimations()[0];
      fade.pause();
      fade.currentTime = 900;
    });
    await page.screenshot({ path: `/tmp/scene-${viewport!.width}-fade.png` });
    await night.evaluate((el) => el.getAnimations()[0].play());
  }
  await state("night");
  await expect(night.locator(".world")).toHaveCSS(
    "background-image",
    new RegExp(assets.final.image),
  );
  await page.getByText(site.ui.return).click();
  await state("mid");
  await checkFraming(".mid .world");
  await expect(page.locator(".mid .all-lit")).toHaveCount(1);
  await expect(page.locator(".progress")).toHaveText("6 из 6");
  expect(errors).toEqual([]);
});

test("reduced motion, navigation and remaining rooms", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScene(page);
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
    await expect(page.locator(".frame:not([inert]) .panel")).toBeVisible();
    await expect(page.locator("article a")).toHaveCount(count);
    if (count) await page.getByText(site.ui.next).click();
  }
  await expect(page.locator(".group")).toBeVisible();
  await page.getByText(site.ui.nextTree).click();
  await expect(page.locator(".tree .panel")).toBeVisible();
  await page.getByText(site.ui.back).click();
  await expect(page.locator(".progress")).toHaveText("5 из 6");
  await expect(page.locator(".night")).toHaveCount(0);
  await page.locator(".hotspot").first().click();
  await expect(page.locator(".room:not([inert]) .panel")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: site.final.title }),
  ).toBeVisible();
});

test("reversible approach", async ({ page, viewport }) => {
  await openScene(page);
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
    await expect(page.locator(".mid:not([inert]) .back")).toBeVisible();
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

test("video in every scene and continuous route to night", async ({
  page,
  viewport,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openScene(page);
  const watch = page.getByRole("button", { name: "Смотреть ролик" });
  const scene = page.locator("main");
  async function checkVideo(kind: string) {
    await expect(scene).toHaveAttribute("data-scene", kind);
    await expect(watch).toBeInViewport({ ratio: 1 });
    await watch.click();
    const modal = page.getByRole("dialog");
    await expect(modal).toHaveText(/Ролик скоро/);
    await expect(modal.locator("video,iframe")).toHaveCount(0);
    await page.keyboard.press("Tab");
    await expect(modal.getByRole("button")).toBeFocused();
    if (kind === "wide") {
      await page.mouse.wheel(0, 1300);
      await page.keyboard.press("ArrowDown");
      await expect(modal).toBeVisible();
      await page.waitForTimeout(500);
      await expect(scene).toHaveAttribute("aria-busy", "false");
      await expect(scene).toHaveAttribute("data-scene", kind);
      await page.mouse.click(5, 5);
    } else if (kind === "tree") await modal.getByRole("button").click();
    else await page.keyboard.press("Escape");
    await expect(watch).toBeFocused();
    await expect(modal).toBeHidden();
  }
  await checkVideo("wide");
  await page.locator(".intro button").click();
  await checkVideo("mid");
  await page.locator(".hotspot").first().click();
  await checkVideo("window");
  for (const room of rooms.rooms) {
    await expect(scene).toHaveAttribute("aria-busy", "false", {
      timeout: 10000,
    });
    await expect(page.locator(".room:not([inert]) .panel")).toBeVisible();
    await expect(page.locator(".room .world")).toHaveCSS(
      "background-image",
      new RegExp(room.id + ".webp"),
    );
    await checkVideo("room");
    await page
      .getByText(room.id === "team" ? site.ui.nextTree : site.ui.next)
      .click();
  }
  await expect(page.locator(".tree .panel")).toBeVisible();
  await expect(scene).toHaveAttribute("aria-busy", "false");
  await checkVideo("tree");
  const back = page.getByText(site.ui.back);
  await back.evaluate((el) =>
    el.addEventListener(
      "click",
      () => {
        performance.mark("close-tree");
      },
      { once: true },
    ),
  );
  await back.click();
  const elapsed = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const sample = () => {
          const facade = document.querySelector(".mid:has(.all-lit)");
          if (facade && Number(getComputedStyle(facade).opacity) > 0) {
            resolve(performance.measure("lighting", "close-tree").duration);
          } else requestAnimationFrame(sample);
        };
        sample();
      }),
  );
  console.log(viewport!.width, "lighting ms", Math.round(elapsed));
  expect(elapsed).toBeLessThan(300);
  await expect(page.getByText(site.final.hint)).toBeVisible();
  await expect(page.locator(".thanks")).toBeVisible();
  await expect(page.getByText(site.final.hint)).toHaveCount(0);
  await checkVideo("night");
  expect(errors).toEqual([]);
});
