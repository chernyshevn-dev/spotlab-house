import { expect, it } from "vitest";
import { createEngine } from "./engine";
it.each([3, 5, 6])(
  "lights %i windows in order and ends only on return",
  (n) => {
    const windowIds = Array.from({ length: n }, (_, i) => String(i));
    const { initial, reduce } = createEngine({
      windowIds,
      finaleIds: windowIds,
    });
    expect(initial).toMatchObject({ total: n, skyStep: 0, litCount: 0 });
    let state = initial;
    for (const id of windowIds) {
      const action = { type: "LIGHT", id } as const;
      state = reduce(state, action);
      expect(state.phase).toBe("room");
      expect(reduce(state, action)).toEqual(state);
      const video = reduce(state, { type: "OPEN_VIDEO" });
      expect(video).toEqual({ ...state, videoOpen: true });
      expect(reduce(video, { type: "CLOSE_VIDEO" })).toEqual(state);
      state = reduce(state, { type: "CLOSE_ROOM" });
      expect(state.phase).toBe(state.litCount === n ? "finale" : "idle");
    }
    expect(state).toMatchObject({
      lit: windowIds,
      litCount: n,
      progress: 1,
      skyStep: 4,
    });
    state = reduce(state, { type: "FINALE_END" });
    expect(state.phase).toBe("done");
    expect(
      reduce(reduce(state, { type: "LIGHT", id: "0" }), { type: "CLOSE_ROOM" }),
    ).toEqual(state);
    expect(reduce(state, { type: "RESET" })).toEqual(initial);
  },
);
it.each(["on-return", "on-light"] as const)(
  "ignores optional windows with %s",
  (trigger) => {
    const { initial, reduce } = createEngine({
      windowIds: ["a", "b"],
      finaleIds: ["b"],
      skySteps: 7,
      trigger,
    });
    const room = reduce(initial, { type: "LIGHT", id: "b" });
    expect(room.skyStep).toBe(3);
    expect(room.phase).toBe(trigger === "on-light" ? "finale" : "room");
    expect(reduce(room, { type: "CLOSE_ROOM" }).phase).toBe("finale");
  },
);
