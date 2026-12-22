import { expect, it } from "vitest";
import { existsSync } from "node:fs";
import { charityRooms, litCount, panes } from "./manifest";
import assets from "../../content/assets.json";
import team from "../../content/team.json";
import tree from "../../content/tree.json";
import funds from "../../content/funds.json";
it("links each window to artwork and the correct room", () => {
  expect(panes).toHaveLength(5);
  for (const w of panes) {
    expect(w.detail.id).toBe(w.room);
    const { x, y, w: width, h } = w.bbox;
    expect(x + width).toBeLessThanOrEqual(100);
    expect(y + h).toBeLessThanOrEqual(100);
  }
  expect(panes.flatMap((w) => w.funds)).toEqual(funds.funds);
});
it("ships the referenced artwork", () => {
  const paths = [
    assets.facade.wide,
    assets.facade.mid,
    assets.tree.close,
    assets.final.image,
    ...Object.values(assets.portrait),
    ...Object.values(assets.sheetSpruce).filter(Boolean),
    ...[
      assets.panelGarland,
      assets.panelGarlandMobile,
      assets.paperDecor,
      assets.paperDecorMobile,
    ].filter(Boolean),
    ...Object.values(assets.logos),
    team.group.photo,
    ...team.people.map((p) => p.photo),
    ...panes.flatMap((w) => [w.inside, w.outside]),
  ];
  for (const path of paths)
    expect(existsSync("public/" + path), path).toBe(true);
  expect(tree.ornaments).toHaveLength(11);
});

import { mid, wide, route, type Shot } from "./camera";

it("travels through the matching window in both directions", () => {
  for (const pane of panes) {
    const room: Shot = { kind: "room", pane };
    expect(route(mid, room)).toEqual([room]);
    expect(route(room, mid)).toEqual([mid]);
    expect(route(room, { kind: "night" })).toEqual([mid, { kind: "night" }]);
  }
  expect(route(wide, { kind: "tree" })).toEqual([mid, { kind: "tree" }]);
});

it("counts only charity windows, independently of team and tree visits", () => {
  expect(charityRooms.map((pane) => pane.label)).toEqual([
    "Пожилые люди",
    "Дети и молодые взрослые",
    "Дети с ОВЗ",
    "Животные",
  ]);
  for (const pane of charityRooms.slice(1, 3))
    expect(pane.detail.title).toBe(pane.label);
  const visited = new Set(["team", "tree"]);
  expect(litCount(visited)).toBe(0);
  charityRooms.forEach(({ id }, index) => {
    visited.add(id);
    expect(litCount(visited)).toBe(index + 1);
  });
  expect(litCount(new Set(charityRooms.map(({ id }) => id)))).toBe(4);
});
