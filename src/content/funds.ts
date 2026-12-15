import type { Fund } from "./types";
const pending = {
  urlKind: "website",
  urlConfirmed: true,
  confirmed: false,
  draft: true,
  help: null,
} as const;
export const funds: Fund[] = [
  {
    ...pending,
    id: "mayak",
    name: "Дом с маяком",
    group: "children",
    url: "https://mayak.help",
    about: "Помогает неизлечимо больным детям и их семьям.",
  },
  {
    ...pending,
    id: "nv",
    name: "Невозможное возможно",
    group: "children",
    url: "https://nv-fond.ru",
    about: "Помогает детям, которым нужны лечение и реабилитация.",
  },
  {
    ...pending,
    id: "starikam",
    name: "Старость в радость",
    group: "elderly",
    url: "https://starikam.org/about/",
    about:
      "Заботится о пожилых людях, которым нужна помощь дома или в интернате.",
  },
  {
    ...pending,
    id: "iskra",
    name: "Искра",
    group: "animals",
    url: "https://iskracats.org",
    about: "Заботится о бездомных кошках и ищет им хозяев.",
  },
  {
    ...pending,
    id: "pets",
    name: "Приют в Печатниках",
    group: "animals",
    url: "https://www.instagram.com/pechatniki.pets",
    urlConfirmed: false,
    urlKind: "instagram",
    about: "Помогает животным из приюта найти дом.",
  },
];
