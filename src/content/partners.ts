import type { Partner } from "./types";
export const partners: Partner[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i + 1),
  name: "Партнёр " + String(i + 1).padStart(2, "0"),
  placeholder: true,
}));
