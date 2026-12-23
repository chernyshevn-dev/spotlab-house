import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import windowsData from "../content/windows.json" with { type: "json" };
import team from "../content/team.json" with { type: "json" };
import rooms from "../content/rooms.json" with { type: "json" };
import assets from "../content/assets.json" with { type: "json" };
import site from "../content/site.json" with { type: "json" };

async function openScene(page: Page) {
  const suffix = page.viewportSize()!.width < 768 ? "-mobile" : "";
  const ready = page.waitForResponse(`**/guestbook-bg-v1${suffix}.webp`);
  await page.goto("./");
  await ready;
}

async function checkVideo(page: Page, selector: string, label: string) {
  const button = page.locator(selector);
  await expect(button).toHaveAccessibleName(label);
  await expect(button).toHaveCSS("background-color", "rgb(138, 34, 50)");
  await button.click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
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
    "og:description": site.description,
    "og:locale": "ru_RU",
    "og:type": "website",
    "og:image":
      "https://chernyshevn-dev.github.io/spotlab-house/" + assets.facade.wide,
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
  const { width, height } = viewport!;
  const mobile = width <= 768;
  const header = await page.locator("header").boundingBox();
  const scene = page.locator("main[aria-busy=false]");
  const panel = page.locator(".frame:not([inert]) .paper");
  async function settleHeader() {
    await page.locator("header").evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
  }
  let index = 0;
  async function check(kind: string) {
    await expect(scene).toHaveAttribute("data-scene", kind);
    await expect(panel).toBeInViewport({ ratio: 0.999 });
    expect(await page.locator("header").boundingBox()).toEqual(header);
    await expect(panel.locator(".paper-decor")).toHaveCount(
      kind === "mid" ? 0 : 1,
    );
    await settleHeader();
    expect(
      await page
        .locator("header")
        .evaluate((el) => getComputedStyle(el, "::before").backgroundImage),
    ).toContain("linear-gradient");
    const issues = await panel.evaluate((el) => {
      const errors: string[] = [];
      if (el.closest(".room") && el.querySelector(".eyebrow"))
        errors.push("room eyebrow");
      for (const button of document.querySelectorAll("button,a")) {
        if (
          /[←→↗]/.test(
            button.textContent! + getComputedStyle(button, "::after").content,
          )
        )
          errors.push("unicode arrow");
      }
      for (const button of el.querySelectorAll(".actions button")) {
        const svg = button
          .querySelector("svg[aria-hidden=true]")!
          .getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(
          Array.from(button.childNodes).find(
            (n) => n.nodeType === Node.TEXT_NODE,
          )!,
        );
        const label = range.getBoundingClientRect();
        const gap = Math.max(svg.left - label.right, label.left - svg.right);
        if (
          gap < 8 ||
          gap > 12 ||
          Math.abs(button.getBoundingClientRect().height - 44) > 0.5
        )
          errors.push("action geometry " + gap);
      }
      const rect = el.getBoundingClientRect();
      const heading = el.querySelector("h2");
      if (
        heading &&
        el.matches(".panel") &&
        heading.getBoundingClientRect().top < rect.top + 16
      )
        errors.push("insufficient heading inset");
      if (el.querySelector(".scroll")?.scrollTop)
        errors.push("scroll position not reset");
      if (
        document.documentElement.scrollHeight > innerHeight ||
        document.documentElement.scrollWidth > innerWidth
      )
        errors.push("page overflow");
      for (const node of [
        el,
        ...el.querySelectorAll(".scroll,.paper-content,.grid,.choice"),
      ]) {
        if (
          (!(innerWidth <= 768 && node.matches(".scroll")) &&
            node.scrollHeight >
              node.clientHeight + (node.matches(".scroll") ? 0 : 1)) ||
          node.scrollWidth > node.clientWidth + 1
        )
          errors.push(
            node.className +
              " overflow " +
              [
                node.scrollHeight - node.clientHeight,
                node.scrollWidth - node.clientWidth,
              ],
          );
      }
      for (const node of el.querySelectorAll("h1,h2,h3,button,a")) {
        const r = node.getBoundingClientRect();
        if (!r.width) continue;
        if (
          r.top < rect.top + 7.9 ||
          (r.bottom > innerHeight + 0.1 &&
            !(innerWidth <= 768 && node.closest(".scroll"))) ||
          r.right > innerWidth
        )
          errors.push(node.textContent!);
        if (node.matches("a.pill") && r.height !== 36)
          errors.push("fund height");
        if (innerWidth < 768 && node.matches("button") && r.height < 44)
          errors.push("small target");
      }
      return errors;
    });
    expect.soft(issues, kind + " " + index).toEqual([]);
    const r = (await panel.boundingBox())!;
    if (
      kind === "room" &&
      width >= 768 &&
      (await page.locator(".room.split:not([inert])").count())
    ) {
      const photo = page.locator(".room.split .world");
      const art = (await photo.boundingBox())!;
      const bar = await photo.evaluate((el) =>
        parseFloat(getComputedStyle(el).getPropertyValue("--bar")),
      );
      const bottom = r.width > width / 2 ? r.y : height;
      expect(art.x).toBe(0);
      expect(art.y + art.height).toBeCloseTo(bottom, 0);
      const expectedWidth = Math.min(width * 0.72, (bottom - bar) * 1.6);
      expect(art.width).toBeCloseTo(expectedWidth, 0);
      expect(art.height).toBeCloseTo(art.width / 1.6, 0);
      await expect(photo).toHaveCSS("background-size", "contain");
    } else if (kind === "room" && mobile) {
      const art = (await page.locator(".room .world").boundingBox())!;
      expect(art.y).toBe(0);
      expect(art.height).toBeGreaterThanOrEqual(height * 0.45);
      expect(art.width).toBe(width);
    }
    if (mobile) {
      expect(r.x).toBeCloseTo(14);
      expect(r.width).toBeCloseTo(width - 28);
      expect(r.y + r.height).toBeCloseTo(height - 14, 0);
      expect(r.height / height).toBeLessThanOrEqual(
        kind === "mid"
          ? 0.36
          : kind === "wide"
            ? 0.41
            : kind === "night"
              ? 0.44
              : 0.52,
      );
      await expect(panel).toHaveCSS("border-radius", "36px");
      await expect(panel.locator(".sheet-spruce")).toBeHidden();
      const scroller = panel.locator(".scroll");
      if (await scroller.count()) {
        const actions = panel.locator(".actions");
        const fixed = await actions.boundingBox();
        await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight));
        const end = scroller.locator("a,button,strong").last();
        await expect(end).toBeInViewport({ ratio: 0.99 });
        expect(await actions.boundingBox()).toEqual(fixed);
        expect(fixed!.y + fixed!.height).toBeLessThan(r.y + r.height);
        await scroller.evaluate((el) => (el.scrollTop = 0));
      }
    }
    if (!mobile) {
      expect(r.y).toBeGreaterThanOrEqual(header!.height + 16);
      expect(r.y + r.height).toBeLessThanOrEqual(height - 16);
      if (kind === "night") {
        const world = (await page.locator(".night .world").boundingBox())!;
        for (const { id, midFrame } of [
          ...windowsData.windows,
          { id: "door and lanterns", midFrame: [540, 560, 360, 340] },
        ]) {
          const [x, y, w, h] = midFrame;
          const left = world.x + (x * world.width) / 1440;
          const top = world.y + (y * world.height) / 900;
          expect
            .soft(
              r.x + r.width <= left ||
                r.y + r.height <= top ||
                r.x >= left + (w * world.width) / 1440 ||
                r.y >= top + (h * world.height) / 900,
              "night plate overlaps " + id,
            )
            .toBeTruthy();
        }
      }
      if (kind === "wide" || kind === "mid") {
        for (const target of await page
          .locator(kind === "wide" ? ".preview" : ".window-light .hotspot")
          .all()) {
          const t = (await target.boundingBox())!;
          expect(r.x + r.width <= t.x || r.y >= t.y + t.height).toBeTruthy();
        }
      }
    } else if (["wide", "mid", "night"].includes(kind)) {
      const world = (await page
        .locator(".frame:not([inert]) .world")
        .boundingBox())!;
      expect(world.width).toBeGreaterThan(width * 1.15);
      expect(world.y / height).toBeGreaterThanOrEqual(0.1);
      expect(world.y / height).toBeLessThanOrEqual(0.13);
      expect(r.y - world.y - world.height).toBeLessThan(height * 0.05);
      expect(world.y).toBeGreaterThanOrEqual(header!.height);
      expect(world.y + world.height).toBeLessThanOrEqual(r.y + 1);
      const targets = page.locator(
        ".frame:not([inert]) .window-light :is(.preview,.hotspot)",
      );
      if (kind !== "night") {
        for (const [i, pane] of windowsData.windows.entries()) {
          const t = (await targets.nth(i).boundingBox())!;
          const [x, y, w, h] = pane.midFrame;
          expect(
            Math.abs(
              t.x + t.width / 2 - world.x - (world.width * (x + w / 2)) / 1440,
            ),
          ).toBeLessThan(6);
          expect(
            Math.abs(
              t.y + t.height / 2 - world.y - (world.height * (y + h / 2)) / 900,
            ),
          ).toBeLessThan(6);
        }
      }
    }
    if (process.env.SHOTS && test.info().project.name.startsWith("chromium"))
      await page.screenshot({
        path: process.env.SHOTS + "/" + width + "-" + index + ".png",
      });
    index++;
  }
  await check("wide");
  await expect(page.locator(".wide .dark")).toHaveCount(0);
  if (!mobile) {
    for (const [i, preview] of (
      await page.locator(".preview").all()
    ).entries()) {
      await preview.hover();
      await expect(page.locator(".wide .light").nth(i)).toHaveCSS(
        "opacity",
        "1",
      );
    }
  }
  await page.locator(".intro .pill").click();
  await check("mid");
  const rail = page.locator(".choice");
  await expect(rail.locator("span")).toHaveText([
    "Пожилые люди",
    "Дети и молодые взрослые",
    "Дети с ОВЗ",
    "Животные",
    "Команда",
  ]);
  await expect(page.locator(".house-sheet")).not.toContainText(/партнёр/i);
  await expect(page.locator(".progress")).toHaveText("Зажжено 0 из 4");
  const mid = (await page.locator(".mid .world").boundingBox())!;
  const x = Math.ceil(mid.x + (mid.width * 1060) / 1440);
  const treePixels = async (night = false, style = "") => {
    // Let the compositor present the resting dolly/hover frame before capture.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    const clip = {
      x,
      y: Math.max(0, Math.ceil(mid.y)),
      width: width - x,
      height: Math.floor(
        Math.min(height - (mobile || night ? 0 : 132), mid.height),
      ),
    };
    return sharp(
      await page.screenshot({
        style: style + ".snow { visibility:hidden }",
        clip,
      }),
    )
      .removeAlpha()
      .raw()
      .toBuffer();
  };
  const before = await treePixels();
  async function unchanged(night = false) {
    const reference = night
      ? await treePixels(
          true,
          `.night .world { background-image: url("${new URL(assets.final.image, page.url())}") !important }
          .night .world > *, .night .lighting, .night .all-lit { visibility: hidden !important }`,
        )
      : before;
    const after = await treePixels(night);
    expect(after.length).toBe(reference.length);
    let count = 0;
    for (let i = 0; i < reference.length; i += 3)
      if (
        Math.max(
          ...[0, 1, 2].map((j) => Math.abs(reference[i + j] - after[i + j])),
        ) > 8
      )
        count++;
    expect((count * 3) / reference.length).toBeLessThanOrEqual(0.01);
  }
  if (!mobile) {
    for (let i = 0; i < 5; i++) {
      await rail.nth(i).hover();
      await expect(page.locator(".mid .light").nth(i)).toHaveCSS(
        "opacity",
        "1",
      );
      await unchanged();
    }
  }
  await page.locator('.hotspot[aria-label="Команда"]').click();
  for (const i of [4, 0, 1, 2, 3]) {
    const room = rooms.rooms[i];
    await check("room");
    await expect(panel.locator("h2")).toHaveText(room.slogan);
    await expect(page.locator(".room .world")).toHaveCSS(
      "background-image",
      new RegExp(assets.rooms[room.id as keyof typeof assets.rooms]),
    );
    await expect(panel.locator("article a")).toHaveCount([1, 1, 1, 2, 0][i]);
    for (const logo of await panel.locator(".logo").all()) {
      expect(await logo.boundingBox()).toMatchObject({ width: 44, height: 44 });
      await expect(logo).toHaveCSS("object-fit", "contain");
    }
    if (room.id === "team") {
      const photo = panel.getByAltText(team.group.alt);
      await expect(photo).toBeVisible();
      if (mobile) {
        const scroll = panel.locator(".scroll");
        expect(await scroll.evaluate((el) => el.scrollTop)).toBe(0);
        expect((await photo.boundingBox())!.height).toBeGreaterThan(
          height * 0.18,
        );
        await scroll.evaluate((el) => (el.scrollTop = el.scrollHeight));
      }
      await expect(photo).toBeInViewport({ ratio: 0.99 });
      await expect(photo).toHaveAttribute(
        "src",
        new RegExp(team.group.photo + "$"),
      );
      await expect
        .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
      await expect(panel.locator(".people,figure")).toHaveCount(0);
      const signature = (await panel.locator("strong").boundingBox())!;
      const group = (await photo.boundingBox())!;
      expect(group.y).toBeGreaterThan(signature.y + signature.height);
      await checkVideo(page, ".split .watch", "Смотреть новогодний ролик");
      await panel.locator(".actions .pill").click();
      await expect(scene).toHaveAttribute("data-scene", "tree");
      await page.locator(".book-home").click();
      await expect(scene).toHaveAttribute("data-scene", "mid");
      await expect(page.locator(".progress")).toHaveText("Зажжено 0 из 4");
      await rail.first().click();
    } else if (i === 3) {
      await panel.locator(".actions .secondary").click();
    } else {
      await panel.locator(".actions .pill").click();
    }
  }
  await check("night");
  await expect(page.locator(".night .world")).toHaveCSS(
    "background-image",
    /night-r25\.webp/,
  );
  // Compare the rendered night with its bare artwork in the same browser.
  await unchanged(true);
  await expect(panel.locator(".invitation")).toContainText(site.final.invitation);
  await checkVideo(page, ".final-actions .watch", "Смотреть ролик");
  await panel.getByRole("button", { name: "Закрыть приглашение" }).click();
  await expect(panel.locator(".invitation")).toHaveCount(0);
  await panel.locator(".pill").click();
  await expect(scene).toHaveAttribute("data-scene", "mid");
  await expect(page.locator(".mid .all-lit")).toBeAttached();
  await expect(page.locator(".progress")).toHaveText("Зажжено 4 из 4");
  await settleHeader();
  await page.mouse.move(0, 0);
  await unchanged();
  expect(errors).toEqual([]);
});

test("reduced motion, rail focus, video and return", async ({
  page,
  viewport,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScene(page);
  await expect(page.locator(".snow")).toHaveJSProperty("width", 0);
  if (viewport!.width <= 768) {
    const watch = (await page.locator("header > .watch").boundingBox())!;
    expect(watch.x + watch.width).toBeLessThanOrEqual(
      (await page.locator(".menu").boundingBox())!.x,
    );
    await expect(page.locator(".menu svg")).toBeVisible();
    await expect(page.locator(".menu span")).toBeHidden();
  }
  await checkVideo(page, ".intro .watch", "Смотреть ролик");
  await expect(page.locator(".mid .world")).toBeHidden();
  await expect(page.locator(".house-sheet")).toHaveCSS("opacity", "0");
  if (viewport!.width <= 768) await page.locator(".menu").click();
  await page.getByText(site.nav.house, { exact: true }).click();
  await expect(page.locator(".choice").first()).toBeFocused();
  await page.locator(".hotspot").nth(3).click();
  await expect(page.locator(".room:not([inert]) article")).toHaveCount(2);
  await checkVideo(
    page,
    "header > .watch",
    viewport!.width <= 768 ? "Ролик" : "Смотреть ролик",
  );
  await page.locator(".actions button").first().click();
  await expect(page.locator(".hotspot").nth(3)).toHaveAttribute(
    "data-visited",
    "true",
  );
  await expect(page.locator(".progress")).toHaveText("Зажжено 1 из 4");
  await page.keyboard.press("Escape");
  await expect(page.locator(".enter")).toBeAttached();
});

test("optical zoom and dissolve keep continuous exposure", async ({
  page,
  viewport,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium" || ![1280, 390].includes(viewport!.width),
  );
  await openScene(page);
  await page.locator(".intro .pill").click();
  await page.locator(".choice").first().waitFor();
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      animation.pause();
      return animation;
    };
  });
  for (const [selector, ms] of [
    [".choice", 1000],
    [".actions .pill", 680],
    [".actions button", 950],
  ] as const) {
    await page.locator(selector).first().click();
    await page.waitForFunction(() =>
      document.getAnimations().some((a) => a.playState === "paused"),
    );
    const levels: number[] = [];
    for (const time of [0, 0.25, 0.5, 0.75, 1]) {
      await page.evaluate((t) => {
        for (const a of document.getAnimations())
          if (a.playState === "paused") a.currentTime = t;
      }, time * ms);
      const data = await sharp(await page.screenshot())
        .resize(100, 100)
        .removeAlpha()
        .raw()
        .toBuffer();
      levels.push(data.reduce((sum, n) => sum + n, 0) / data.length);
    }
    for (let i = 1; i < levels.length; i++)
      expect
        .soft(Math.abs(levels[i] / levels[i - 1] - 1), selector + " " + levels)
        .toBeLessThanOrEqual(0.25);
    await page.evaluate(() =>
      document.getAnimations().forEach((a) => a.finish()),
    );
    await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  }
});

test.describe(() => {
  // Allow precise wheel stops at portrait sizes as well as desktop.
  test.use({ hasTouch: false });

  test("only one facade is visible at each scroll stop", async ({
    page,
    viewport,
  }) => {
    test.skip(![1440, 390].includes(viewport!.width));
    await openScene(page);
    const stage = page.locator("main");
    let previous = 0;
    for (const stop of [550, 810, 935, 990, 1000, 990, 935, 0]) {
      await stage.dispatchEvent("wheel", { deltaY: stop - previous });
      previous = stop;
      await expect
        .poll(() =>
          stage.evaluate((el) =>
            Number(getComputedStyle(el).getPropertyValue("--progress")),
          ),
        )
        .toBeCloseTo(stop / 1000, 6);
      const mid = stop === 1000;
      await expect(page.locator(".mid .world")).toBeVisible({ visible: mid });
      await expect(page.locator(".wide .world")).toBeVisible({ visible: !mid });
      const sheet = page.locator(".house-sheet");
      await expect(sheet).toHaveCSS("opacity", mid ? "1" : "0");
      await expect(sheet).toHaveCSS("visibility", mid ? "visible" : "hidden");
      await expect(sheet).toHaveCSS("pointer-events", mid ? "auto" : "none");
      await expect(page.locator(".mid")).toHaveCSS("opacity", mid ? "1" : "0");
      await expect(page.locator(".mid")).toHaveCSS("mask-image", "none");
      await expect(page.locator(".mid .world")).toHaveCSS(
        "background-blend-mode",
        "normal",
      );
      await expect(stage).toHaveAttribute("data-scene", mid ? "mid" : "wide");
    }
  });
});

test("desktop wide crop coincides with the mid world at handoff", async ({
  page,
  viewport,
}) => {
  test.skip(viewport!.width <= 768);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScene(page);
  await page.locator(".wide .pill").first().click();
  await expect(page.locator("main")).toHaveAttribute("data-at-mid", "");
  const bounds = await page.evaluate(() => {
    const rect = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect().toJSON();
    return { wide: rect(".wide .world"), mid: rect(".mid .world") };
  });
  const { wide, mid } = bounds;
  expect(wide.x + wide.width * 0.24).toBeCloseTo(mid.x, 1);
  expect(wide.y + wide.height * 0.2).toBeCloseTo(mid.y, 1);
  expect(wide.width * 0.6).toBeCloseTo(mid.width, 1);
  expect(wide.height * 0.6).toBeCloseTo(mid.height, 1);
});

test("four charity visits alone unlock the night invitation", async ({
  page,
  viewport,
}) => {
  test.skip(![1440, 390].includes(viewport!.width));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScene(page);
  await page.locator(".intro .pill").click();
  for (let i = 0; i < 4; i++) {
    await expect(page.locator(".progress")).toHaveText(`Зажжено ${i} из 4`);
    await page.locator(".choice").nth(i).click();
    await page.locator(".actions .secondary").click();
  }
  await expect(page.locator(".night .invitation")).toBeVisible();
  await page.locator(".thanks .pill").click();
  await expect(page.locator(".progress")).toHaveText("Зажжено 4 из 4");
  await page.locator(".choice").last().click();
  await expect(page.locator(".split .watch")).toBeVisible();
});

test("guestbook fits the paper on every spread", async ({ page, viewport }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openScene(page);
  if (viewport!.width <= 768) await page.locator(".menu").click();
  await page.locator("nav").getByText(site.nav.tree).click();
  await expect(page.locator("main[aria-busy=false]")).toHaveAttribute("data-scene", "tree");
  const book = page.locator(".guestbook");
  const mobile = viewport!.width < 768;
  await expect.poll(() => book.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.evaluate(() => document.fonts.ready);
  await expect(book.locator("button,a").filter({hasText: /[←→↗]/})).toHaveCount(0);
  const pager = book.locator(".book-pager span");
  const next = book.getByText("Вперёд");
  const input = book.locator("input");
  async function checkPaper() {
    const bounds = (await book.boundingBox())!;
    const rects = mobile ? [[11.03,13.51,70.64,69.19]] :
      [[16.25,15,31.25,76.44],[52.5,15,31.25,76.44]];
    const pages = book.locator(".book-page");
    await expect(pages).toHaveCount(rects.length);
    for (const [i, [x,y,w,h]] of rects.entries()) {
      const box = (await pages.nth(i).boundingBox())!;
      expect(box.x).toBeCloseTo(bounds.x + bounds.width*x/100, 0);
      expect(box.y).toBeCloseTo(bounds.y + bounds.height*y/100, 0);
      expect(box.y).toBeGreaterThan((await page.locator("header").boundingBox())!.height);
      expect(box.width).toBeCloseTo(bounds.width*w/100, 0);
      expect(box.height).toBeCloseTo(bounds.height*h/100, 0);
    }
  }
  async function traverse() {
    if (!mobile) {
      const index = book.locator(".book-letters");
      expect(await index.evaluate(el =>
        el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth
      )).toBe(true);
      const letters = (await index.boundingBox())!;
      const footer = (await book.locator("footer").boundingBox())!;
      const paper = (await book.locator(".book-page").first().boundingBox())!;
      expect(letters.y + letters.height).toBeLessThan(footer.y);
      expect(footer.y + footer.height).toBeLessThanOrEqual(paper.y + paper.height);
    }
    await expect(pager).toHaveText(/^Стр\. 1 из /);
    const total = Number((await pager.innerText()).split(" ").at(-1));
    expect(total).toBeGreaterThan(0);
    for (let i = 1; i <= total; i++) {
      await expect(pager).toHaveText(`Стр. ${i} из ${total}`);
      expect(await book.locator(".book-page").evaluateAll(nodes =>
        nodes.every(el => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth)
      )).toBe(true);
      if (i < total) await next.click();
    }
    await expect(next).toBeDisabled();
  }
  for (const height of viewport!.width === 1280 ? [720,800] : [viewport!.height]) {
    await page.setViewportSize({width: viewport!.width, height});
    await checkPaper();
    for (const tab of ["Все (225)", "Бренды (141)", "Агентства (84)"]) {
      await book.getByText(tab, {exact:true}).click();
      await traverse();
    }
    await book.getByText("Все (225)").click();
    await input.fill("а");
    await traverse();
    await input.fill("ВкУсНо —");
    await expect(book.locator("mark")).toHaveText("Вкусно — и точка");
    await input.fill("xyz987654");
    await expect(book.getByText("Такого имени в книге нет")).toBeVisible();
    await book.getByLabel("Очистить поиск").click();
    await expect(input).toHaveValue("");
  }
  await page.keyboard.press("ArrowRight");
  await expect(pager).toHaveText(/^Стр\. 2 из /);
  await book.getByText("Назад").click();
  if (mobile) {
    const results = book.locator(".book-results");
    await results.dispatchEvent("touchstart", {
      touches: [{identifier: 1, clientX: 240, clientY: 300}],
    });
    await results.dispatchEvent("touchend", {
      changedTouches: [{identifier: 1, clientX: 100, clientY: 350}],
    });
    await expect(pager).toHaveText(/^Стр\. 2 из /);
  }
  const letter = book.locator(".book-letters").getByText("Я", { exact: true });
  await letter.click();
  await expect(letter).toHaveAttribute("aria-pressed", "true");
  await expect(book.locator("h3").filter({hasText: /^Я$/})).toBeVisible();
  await page.getByRole("button", {name: "Дом", exact:true}).click();
  await expect(page.locator(".mid .choice").first()).toBeVisible();
});
