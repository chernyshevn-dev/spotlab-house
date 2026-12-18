import assets from "../../content/assets.json";
import windowsData from "../../content/windows.json";
import { asset, type Pane } from "./manifest";

const { tree } = windowsData;

export type Shot =
  { kind: "wide" | "mid" | "tree" | "night" } | { kind: "room"; pane: Pane };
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
    case "room":
      return shot.pane.inside;
  }
}

export function route(from: Shot, to: Shot): Shot[] {
  if (source(from) === source(to)) return [];
  if (from.kind === "mid" || to.kind === "mid" || (detail(from) && detail(to)))
    return [to];
  return [mid, to];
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

function detail(frame: Shot) {
  return frame.kind === "room" || frame.kind === "tree";
}

function zoom(world: HTMLElement, shot: Shot) {
  const rect = world.getBoundingClientRect();
  const { width, height } = assets.facade;
  const b = tree.bbox;
  const [x, y, w, h] =
    shot.kind === "room"
      ? shot.pane.midFrame
      : [
          (b.x * width) / 100,
          (b.y * height) / 100,
          (b.w * width) / 100,
          (b.h * height) / 100,
        ];
  const sx = rect.width / width,
    sy = rect.height / height;
  const cx = (x + w / 2) * sx,
    cy = (y + h / 2) * sy;
  const scale = Math.max(innerWidth / (w * sx), innerHeight / (h * sy));
  const transformOrigin = `${cx}px ${cy}px`;
  return [
    { transformOrigin, transform: "translate(0px,0px) scale(1)" },
    {
      transformOrigin,
      transform: `translate(${innerWidth / 2 - rect.x - cx}px,${innerHeight / 2 - rect.y - cy}px) scale(${scale})`,
    },
  ];
}

export async function transition(
  stage: HTMLElement,
  from: Shot,
  to: Shot,
  reduced: boolean,
) {
  const [outgoing, incoming] = stage.querySelectorAll<HTMLElement>(".frame");
  const animations: Animation[] = [];
  const play = (
    el: HTMLElement,
    frames: Keyframe[],
    duration: number,
    delay = 0,
    easing = "cubic-bezier(.22,1,.36,1)",
  ) => {
    el.style.willChange = "transform, opacity";
    animations.push(
      el.animate(frames, { duration, delay, easing, fill: "both" }),
    );
  };
  const reverse = to.kind === "mid" && detail(from);
  const forward = from.kind === "mid" && detail(to);
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  if (reduced || from.kind === "night" || to.kind === "night") {
    play(incoming, fade, reduced ? 200 : 900, 0, "ease-in-out");
  } else if (forward || reverse) {
    const facade = reverse ? incoming : outgoing;
    const room = reverse ? outgoing : incoming;
    const world = facade.querySelector<HTMLElement>(".world")!;
    const frames = zoom(world, reverse ? from : to);
    play(world, reverse ? frames.reverse() : frames, reverse ? 700 : 800);
    // On phones the bright facade replaces a dark sheet covering two thirds
    // of the screen. Ease that exposure change over the whole camera move.
    if (matchMedia("(max-width: 768px)").matches) {
      const exposure = reverse ? [1, 0.48, 0.65, 1, 1] : [1, 0.78, 0.8, 1, 1];
      play(
        world,
        exposure.map((opacity) => ({ opacity })),
        reverse ? 700 : 800,
        0,
        "linear",
      );
    }
    const sheet = facade.querySelector<HTMLElement>(".house-sheet")!;
    play(sheet, reverse ? fade : [...fade].reverse(), 200, reverse ? 500 : 0);
    if (reverse) {
      room.style.zIndex = "1";
      play(
        room,
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.04)" },
        ],
        320,
        0,
        "ease-in-out",
      );
    } else {
      play(
        room,
        [
          { opacity: 0, transform: "scale(1.06)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        360,
        440,
        "linear",
      );
      play(
        room.querySelector<HTMLElement>(".panel")!,
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        320,
        800,
      );
    }
  } else {
    play(
      incoming,
      [
        { opacity: 0, transform: "translateX(16px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      500,
    );
  }
  try {
    await Promise.all(animations.map((a) => a.finished));
  } finally {
    for (const animation of animations) {
      const target = (animation.effect as KeyframeEffect).target as HTMLElement;
      target.style.willChange = "";
      animation.cancel();
    }
    outgoing.style.zIndex = "";
  }
}
