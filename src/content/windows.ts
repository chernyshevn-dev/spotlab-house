import type { SceneWindow } from "./types";
function pane(
  id: string,
  kind: SceneWindow["kind"],
  label: string,
  fundIds: string[],
  x: number,
  y: number,
): SceneWindow {
  const path = "/scene/placeholder/" + id + ".svg";
  return {
    id,
    kind,
    label,
    fundIds,
    bbox: { x, y, width: 14, height: 24, placeholder: true },
    room: { desktop: path, mobile: path, placeholder: true },
    countsForFinale: true,
  };
}
export const windows = [
  pane("kids", "group", "Дети", ["mayak", "nv"], 18, 26),
  pane("elderly", "group", "Пожилые", ["starikam"], 43, 26),
  pane("animals", "group", "Животные", ["iskra", "pets"], 68, 26),
  pane("team", "team", "Команда", [], 18, 63),
  pane("tree", "tree", "Партнёры", [], 68, 63),
];
