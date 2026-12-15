import type { Copy } from "./types";
function draft(text: string): Copy {
  return { text, draft: true };
}
export const site = {
  brand: draft("SPOT LAB"),
  menu: draft("Меню"),
  title: draft("Дом добрых дел SpotLab"),
  eyebrow: draft("Новогодний проект SPOT LAB"),
  offer: draft(
    "Вместо новогодних подарков мы направили средства в пять фондов. Заходите в окна: там истории фондов и то, куда пошла помощь.",
  ),
  start: draft("Зажечь окна →"),
  play: draft("Поздравление от команды"),
  counter: draft("{lit} из {total} окон горят"),
  window: draft("Окно: {label}. Зажечь"),
  back: draft("← К дому"),
  about: draft("О проекте"),
  intro: draft(
    "В этом году вместо подарков для партнёров мы решили помочь тем, о ком заботятся пять фондов.",
  ),
  thanks: draft(
    "Спасибо, что работали с нами в этом году. Благодаря нашему партнёрству у каждой из этих историй есть продолжение.",
  ),
  funds: draft("Куда пошла помощь"),
  children: draft("Дети"),
  elderly: draft("Пожилые люди"),
  animals: draft("Животные"),
  website: draft("Сайт фонда ↗"),
  instagram: draft("Страница в Instagram ↗"),
  team: draft("Команда"),
  partners: draft("Партнёры"),
  finale: draft("С Новым годом!"),
  message: draft(
    "Спасибо, что зажгли свет в нашем доме. Пусть в новом году будет ещё больше добрых дел!",
  ),
  footer: draft("© SPOT LAB 2026"),
  legal: draft(""),
};
