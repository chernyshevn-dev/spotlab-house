import assets from "../../content/assets.json";
import windowsData from "../../content/windows.json";
const { windows } = windowsData;
import fundsData from "../../content/funds.json";
const { funds } = fundsData;
import roomsData from "../../content/rooms.json";
const { rooms } = roomsData;

export function asset(path: string) {
  return process.env.NEXT_PUBLIC_BASE_PATH + "/" + path;
}
export function image(path: string) {
  return { backgroundImage: "url(" + asset(path) + ")" };
}
export function box({ x, y, w, h }: (typeof windows)[number]["bbox"]) {
  return { left: x + "%", top: y + "%", width: w + "%", height: h + "%" };
}
export const panes = windows.map((w) => {
  const room = rooms.find((r) => r.id === w.room)!;
  const key = w.room as keyof typeof assets.rooms;
  return {
    ...w,
    detail: room,
    inside: assets.rooms[key],
    outside: assets.windowsClose[key],
    funds: w.fundIds.map((id) => funds.find((f) => f.id === id)!),
  };
});
export type Pane = (typeof panes)[number];

export const charityRooms = panes.filter((pane) => pane.funds.length > 0);
export function litCount(visited: ReadonlySet<string>) {
  return charityRooms.filter(({ id }) => visited.has(id)).length;
}

export const guestbook = {
  desktop: "assets/rooms/guestbook-bg-v1.webp",
  mobile: "assets/rooms/guestbook-bg-v1-mobile.webp",
};
