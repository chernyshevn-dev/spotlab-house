import assets from "../../content/assets.json";
import windowsData from "../../content/windows.json";
import { asset, type Pane } from "./manifest";

const { tree } = windowsData;

export type Shot =
  | { kind: "wide" | "mid" | "tree" | "night" }
  | { kind: "window" | "room"; pane: Pane };
export const mid: Shot = { kind: "mid" };
export const wide: Shot = { kind: "wide" };

export function source(shot: Shot) {
  switch (shot.kind) {
    case "wide":
      return assets.facade.wide;
    case "mid":
      return assets.facade.mid;
    case "tree":
      return assets.tree.close;
    case "night":
      return assets.final.image;
    case "window":
      return shot.pane.outside;
    case "room":
      return shot.pane.inside;
  }
}

export function route(from: Shot, to: Shot): Shot[] {
  if (source(from) === source(to)) return [];
  if (from.kind === "room" && to.kind === "room") return [to];
  const steps: Shot[] = [];
  if (from.kind === "room") steps.push({ kind: "window", pane: from.pane });
  if (from.kind !== "mid") steps.push(mid);
  if (to.kind === "room") steps.push({ kind: "window", pane: to.pane });
  if (to.kind !== "mid") steps.push(to);
  return steps;
}

const decoded = new Map<string, Promise<HTMLImageElement>>();
export function preload(path: string) {
  const cached = decoded.get(path);
  if (cached) return cached;
  const img = new Image();
  img.src = asset(path);
  const ready = img
    .decode()
    .then(() => img)
    .catch((error) => {
      decoded.delete(path);
      throw error;
    });
  decoded.set(path, ready);
  return ready;
}

const easing = "cubic-bezier(.65,0,.35,1)";
function play(node: Element, frames: Keyframe[], duration: number) {
  return node.animate(frames, { duration, easing, fill: "both" });
}

// Match the painted frames independently of the larger interactive hotspots.
function windowZoom(
  world: HTMLElement,
  close: Element,
  pane: Pane,
  mobile: boolean,
) {
  const mid = world.getBoundingClientRect();
  const view = close.getBoundingClientRect();
  const { width, height } = assets.facade;
  const cover = Math.max(view.width / width, view.height / height);
  const [x, y, w, h] = pane.midFrame;
  const [cx, cy, cw, ch] = pane.closeFrame;
  const sx = mid.width / width;
  const sy = mid.height / height;
  const targetX = view.left + view.width / 2 + (cx - width / 2) * cover;
  const targetY = view.top + view.height / 2 + (cy - height / 2) * cover;
  const centerX = (x + w / 2) * sx;
  const centerY = (y + h / 2) * sy;
  const dx = targetX + (cw * cover) / 2 - mid.left - centerX;
  const dy = targetY + (ch * cover) / 2 - mid.top - centerY;
  const scale = (ch * cover) / (h * sy);

  // Undo the mobile plate's vertical fit at the close-up endpoint.
  const scaleX = mobile ? (scale * sy) / sx : scale;

  // Crop at the inner edges of the jambs. Slide the painted sides over
  // the glass, keeping the people and the facade on the same uniform zoom.
  const inset = (w * sx - (cw * cover) / scale) / 2;
  const sides = (mobile ? [] : [1, -1]).map((sign) => {
    const strip = document.createElement("div");
    const frameWidth = w * sx;
    const frameHeight = h * sy;
    const edge = centerX - sign * frameWidth * 0.407;
    const direction = sign === 1 ? "right" : "left";
    const stop = sign === 1 ? edge : mid.width - edge;
    Object.assign(strip.style, {
      position: "absolute",
      inset: "0",
      background: "inherit",
      visibility: "hidden",
      maskImage: `linear-gradient(to ${direction},
        transparent ${stop - frameWidth * 0.82}px,
        black ${stop - frameWidth * 0.68}px,
        black ${stop}px, transparent ${stop + frameWidth * 0.016}px),
        linear-gradient(transparent ${centerY - frameHeight * 0.58}px,
        black ${centerY - frameHeight * 0.5}px,
        black ${centerY + frameHeight * 0.5}px,
        transparent ${centerY + frameHeight * 0.56}px)`,
      maskComposite: "intersect",
    });
    world.append(strip);
    return { strip, shift: sign * inset };
  });
  return {
    sides,
    target: {
      transformOrigin: `${centerX}px ${centerY}px`,
      transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scale})`,
    },
  };
}

function treeZoom(world: Element, treeBox: Element) {
  const { left, top, width, height } = world.getBoundingClientRect();
  const { x, y, w, h } = tree.bbox;
  const target = treeBox.getBoundingClientRect();
  const dx =
    target.left + target.width / 2 - left - (width * (x + w / 2)) / 100;
  const dy =
    target.top + target.height / 2 - top - (height * (y + h / 2)) / 100;
  const scale =
    0.9 *
    Math.min(
      target.width / ((width * w) / 100),
      Math.min(target.height, innerHeight) / ((height * h) / 100),
    );
  return {
    transformOrigin: x + w / 2 + "% " + (y + h / 2) + "%",
    transform: "translate(" + dx + "px," + dy + "px) scale(" + scale + ")",
  };
}

// The outgoing frame stays opaque underneath its successor throughout the dissolve.
export async function transition(
  stage: HTMLElement,
  from: Shot,
  to: Shot,
  reduced: boolean,
) {
  const [outgoing, incoming] = stage.querySelectorAll<HTMLElement>(".frame");
  const animations: Animation[] = [];
  const strips: HTMLElement[] = [];
  const windowCut =
    (from.kind === "mid" && to.kind === "window") ||
    (from.kind === "window" && to.kind === "mid");
  let duration = 250,
    fade = 250;
  if (!reduced) {
    const reverse =
      to.kind === "mid" || (from.kind === "room" && to.kind === "window");
    const start = reverse ? incoming : outgoing;
    const end = reverse ? outgoing : incoming;
    const detail = reverse ? from : to;
    const motion = (
      el: Element,
      first: Keyframe,
      last: Keyframe,
      ms: number,
    ) => {
      animations.push(play(el, reverse ? [last, first] : [first, last], ms));
    };
    const mobile = matchMedia("(max-width: 768px)").matches;
    if (from.kind === "night" || to.kind === "night") {
      duration = fade = 1800;
    } else if (
      (from.kind === "room" && to.kind === "mid") ||
      (to.kind === "room" && to.pane.id === "team") ||
      (mobile && detail.kind === "tree")
    ) {
      // Dissolve both full frames, keeping the house at its resting crop.
      duration = fade = 800;
    } else if (from.kind === "room" && to.kind === "room") {
      duration = fade = 800;
    } else if (from.kind === "room" || to.kind === "room") {
      duration = 1000;
      fade = 600;
      motion(
        start,
        { transform: "scale(1)" },
        { transform: "scale(1.12)" },
        duration,
      );
      motion(
        end,
        { transform: "scale(1.06)" },
        { transform: "scale(1)" },
        duration,
      );
    } else if (detail.kind === "window" || detail.kind === "tree") {
      duration = 1100;
      fade = 450;
      const world = start.querySelector<HTMLElement>(".world")!;
      let target;
      if (detail.kind === "window") {
        const zoom = windowZoom(
          world,
          end.querySelector(".world")!,
          detail.pane,
          mobile,
        );
        target = zoom.target;
        for (const { strip, shift } of zoom.sides) {
          strips.push(strip);
          const frames = [
            { visibility: "visible", transform: "none" },
            { visibility: "visible", transform: `translateX(${shift}px)` },
          ];
          const slide = 360;
          animations.push(
            strip.animate(reverse ? frames.reverse() : frames, {
              duration: slide,
              delay: reverse ? 0 : duration - slide,
              easing,
              fill: reverse ? "backwards" : "forwards",
            }),
          );
        }
      } else {
        target = treeZoom(world, end.querySelector(".tree-box")!);
      }
      motion(world, { ...target, transform: "none" }, target, duration);
    }
    if (
      mobile &&
      !windowCut &&
      (from.kind === "window" || to.kind === "window")
    ) {
      fade = 80;
    }
    const overlay = outgoing.querySelector(".overlay");
    if (overlay && !mobile)
      animations.push(
        play(
          overlay,
          [{ opacity: 1 }, { opacity: 0, transform: "translateY(25px)" }],
          400,
        ),
      );
  }
  if (
    from.kind === "night" &&
    to.kind === "mid" &&
    matchMedia("(max-width: 768px)").matches
  ) {
    const worlds = [outgoing, incoming].map((frame) =>
      frame.querySelector(".world")!,
    );
    const heights = worlds.map((world) => ({
      height: getComputedStyle(world).height,
    }));
    for (const world of worlds) animations.push(play(world, heights, duration));
  }
  const first =
    to.kind === "mid" || (to.kind === "window" && from.kind === "room");
  // Cut at the aligned endpoint in both directions. The two illustrations
  // have different poses, so even one blended frame would show two faces.
  animations.push(
    incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: windowCut ? (reduced ? 0 : duration) : fade,
      delay: windowCut || first ? 0 : duration - fade,
      easing: windowCut ? (first ? "step-start" : "step-end") : easing,
      fill: "both",
    }),
  );
  await Promise.all(animations.map((a) => a.finished));
  strips.forEach((strip) => strip.remove());
  animations.forEach((a) => a.cancel());
}
