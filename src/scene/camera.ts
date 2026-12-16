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

function zoom(world: Element, bbox: Pane["bbox"]) {
  const { left, top, width, height } = world.getBoundingClientRect();
  const { x, y, w, h } = bbox;
  const dx = innerWidth / 2 - left - (width * (x + w / 2)) / 100;
  const dy = innerHeight / 2 - top - (height * (y + h / 2)) / 100;
  const scale =
    0.9 *
    Math.min(
      innerWidth / ((width * w) / 100),
      innerHeight / ((height * h) / 100),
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
    if (from.kind === "wide" || to.kind === "wide") {
      duration = fade = 1200;
      const house = from.kind === "wide" ? outgoing : incoming;
      const facade = house === outgoing ? incoming : outgoing;
      const scales = from.kind === "wide" ? [1, 1.42] : [1.42, 1];
      animations.push(
        play(
          house,
          scales.map((s) => ({ transform: "scale(" + s + ")" })),
          duration,
        ),
        play(
          facade,
          (from.kind === "wide" ? [0.92, 1] : [1, 0.92]).map((s) => ({
            transform: "scale(" + s + ")",
          })),
          duration,
        ),
      );
    } else if (from.kind === "night" || to.kind === "night") {
      duration = fade = 1600;
      for (const el of [start, end])
        motion(
          el,
          { transform: "scale(1.05)" },
          { transform: "scale(1)" },
          duration,
        );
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
      const world = start.querySelector(".world")!;
      const target = zoom(
        world,
        "pane" in detail ? detail.pane.bbox : tree.bbox,
      );
      motion(world, { ...target, transform: "none" }, target, duration);
    }
    const overlay = outgoing.querySelector(".overlay");
    if (overlay)
      animations.push(
        play(
          overlay,
          [{ opacity: 1 }, { opacity: 0, transform: "translateY(25px)" }],
          400,
        ),
      );
  }
  const first =
    to.kind === "mid" || (to.kind === "window" && from.kind === "room");
  animations.push(
    incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: fade,
      delay: first ? 0 : duration - fade,
      easing,
      fill: "both",
    }),
  );
  await Promise.all(animations.map((a) => a.finished));
  animations.forEach((a) => a.cancel());
}
