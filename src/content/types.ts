export type Copy = { text: string; draft: boolean };
export type Group = "children" | "elderly" | "animals";
export type Help = {
  items: { value: string; label: string; note?: string }[];
  source?: string;
  asOf?: string;
};
export type Fund = {
  id: string;
  name: string;
  group: Group;
  url: string;
  urlKind: "website" | "instagram";
  urlConfirmed: boolean;
  about: string;
  help: Help | null;
  confirmed: boolean;
  draft: boolean;
};
export type SceneWindow = {
  id: string;
  kind: "group" | "team" | "tree";
  label: string;
  fundIds: string[];
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
    placeholder: boolean;
  };
  room: { desktop: string; mobile: string; placeholder: boolean };
  countsForFinale?: boolean;
};
export type Partner = {
  id: string;
  name: string;
  logo?: string | null;
  url?: string | null;
  placeholder: boolean;
};
export type Team = {
  signature: string;
  greeting: Copy;
  names: string[];
  photo: string | null;
};
export type Video = {
  src: string[];
  poster?: string;
  orientation: "vertical" | "horizontal" | "auto";
  title: string;
};
