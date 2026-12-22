import assets from "../../content/assets.json";
import { guestbook, asset, type Pane } from "./manifest";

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
      return typeof window !== "undefined" && matchMedia("(width < 768px)").matches
        ? guestbook.mobile : guestbook.desktop;
    case "night":
      return assets.final.image;
    case "room":
      return shot.pane.inside;
  }
}

export function route(from: Shot, to: Shot): Shot[] {
  if (source(from) === source(to)) return [];
  if (
    to.kind === "tree" ||
    from.kind === "mid" ||
    to.kind === "mid" ||
    (to.kind === "room" && (from.kind === "room" || from.kind === "tree"))
  )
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

function zoom(world: HTMLElement, pane: Pane) {
  const rect = world.getBoundingClientRect();
  const { width, height } = assets.facade;
  const [x, y, w, h] = pane.midFrame;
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
    easing = "cubic-bezier(.32,0,.24,1)",
  ) => {
    el.style.willChange = "transform, opacity";
    animations.push(
      el.animate(frames, { duration, delay, easing, fill: "both" }),
    );
  };
  const reverse = to.kind === "mid" && from.kind === "room" ? from.pane : null;
  const forward = from.kind === "mid" && to.kind === "room" ? to.pane : null;
  const pane = reverse ?? forward;
  const fade = [{ opacity: 0 }, { opacity: 1 }];
  if (reduced) {
    play(incoming, fade, 200, 0, "ease-in-out");
  } else if (to.kind === "tree" || from.kind === "tree") {
    play(incoming, fade, 320);
  } else if (from.kind === "night" || to.kind === "night") {
    play(incoming, fade, 1800, 0, "ease-in-out");
    const night = to.kind === "night" ? incoming : outgoing;
    play(
      night.querySelector<HTMLElement>(".paper")!,
      to.kind === "night" ? fade : [...fade].reverse(),
      920,
      to.kind === "night" ? 880 : 0,
    );
  } else if (pane) {
    const facade = reverse ? incoming : outgoing;
    const room = reverse ? outgoing : incoming;
    const world = facade.querySelector<HTMLElement>(".world")!;
    const frames = zoom(world, pane);
    if (reverse) {
      play(world, frames.reverse(), 950);
    } else {
      play(world, frames, 1000, 0, "ease-in-out");
    }
    if (reverse) {
      room.style.zIndex = "1";
      play(
        room,
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.04)" },
        ],
        800,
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
        500,
        500,
        "linear",
      );
      play(
        room.querySelector<HTMLElement>(".panel")!,
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        440,
        850,
      );
    }
  } else {
    play(
      incoming,
      [
        { opacity: 0, transform: "translateX(16px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      680,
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
