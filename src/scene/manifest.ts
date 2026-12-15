import { windows } from "../content/windows.ts";
function asset(name: string) {
  return { src: "/scene/placeholder/" + name + ".svg", placeholder: true };
}
export function createManifest(entries: typeof windows) {
  return {
    size: { width: 1024, height: 640, placeholder: true },
    videoButton: { x: 50, y: 72, placeholder: true },
    facade: asset("house"),
    lights: asset("lights"),
    tree: asset("fir"),
    sky: [
      "#F1CDD3,#ffe4bb",
      "#d5b6d2,#ffd4b1",
      "#a499c3,#f1b6ab",
      "#747fb1,#d29eb5",
      "#4A5F9A,#948ab3",
    ].map((colors) => ({
      background: "linear-gradient(" + colors + ")",
      placeholder: true,
    })),
    windows: entries.map((entry) => ({
      ...entry,
      off: asset("off"),
      on: asset("on"),
    })),
  };
}
export const manifest = createManifest(windows);
