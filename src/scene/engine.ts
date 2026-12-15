export const FINALE_TRIGGER = "on-return";
type Config = {
  windowIds: string[];
  finaleIds: string[];
  skySteps?: number;
  trigger?: "on-return" | "on-light";
};
type State = {
  lit: string[];
  litCount: number;
  total: number;
  progress: number;
  skyStep: number;
  openRoom: string | null;
  phase: "idle" | "room" | "finale" | "done";
  videoOpen: boolean;
  finalePlayed: boolean;
};
type Action =
  | { type: "LIGHT" | "HOVER"; id: string }
  | {
      type:
        "CLOSE_ROOM" | "OPEN_VIDEO" | "CLOSE_VIDEO" | "FINALE_END" | "RESET";
    };
export function createEngine({
  windowIds,
  finaleIds,
  skySteps = 5,
  trigger = FINALE_TRIGGER,
}: Config) {
  const initial: State = {
    lit: [],
    litCount: 0,
    total: windowIds.length,
    progress: 0,
    skyStep: 0,
    openRoom: null,
    phase: "idle",
    videoOpen: false,
    finalePlayed: false,
  };
  function finish(state: State, event: Config["trigger"]): State {
    if (
      trigger === event &&
      !state.finalePlayed &&
      finaleIds.length &&
      finaleIds.every((id) => state.lit.includes(id))
    )
      return { ...state, phase: "finale" };
    return state;
  }
  function reduce(state: State, action: Action): State {
    switch (action.type) {
      case "HOVER":
        return state;
      case "RESET":
        return initial;
      case "OPEN_VIDEO":
      case "CLOSE_VIDEO":
        return { ...state, videoOpen: action.type === "OPEN_VIDEO" };
      case "LIGHT": {
        if (!windowIds.includes(action.id) || state.phase === "finale")
          return state;
        const lit = state.lit.includes(action.id)
          ? state.lit
          : [...state.lit, action.id];
        const progress = lit.length / state.total;
        return finish(
          {
            ...state,
            lit,
            progress,
            litCount: lit.length,
            skyStep: Math.round(progress * (skySteps - 1)),
            phase: "room",
            openRoom: action.id,
          },
          "on-light",
        );
      }
      case "CLOSE_ROOM":
        if (!state.openRoom) return state;
        if (state.phase === "finale") return { ...state, openRoom: null };
        return finish(
          {
            ...state,
            openRoom: null,
            phase: state.finalePlayed ? "done" : "idle",
          },
          "on-return",
        );
      case "FINALE_END":
        return state.phase === "finale"
          ? {
              ...state,
              phase: state.openRoom ? "room" : "done",
              finalePlayed: true,
            }
          : state;
    }
  }
  return { initial, reduce };
}
