import { partners } from "../../content/partners.json";

export const tabs = [
  ["all", "Все"],
  ["brand", "Бренды"],
  ["agency", "Агентства"],
] as const;
export type Category = typeof tabs[number][0];

const collator = new Intl.Collator("ru", { numeric: true });
const entries = partners.map(({ name, category }) => ({
  name, category, letter: name[0].toUpperCase(),
})).sort((a, b) => collator.compare(a.letter, b.letter) || collator.compare(a.name, b.name));

type Group = { letter: string; names: string[] };
type Column = Group[];

const ranges = [
  ["0–9", /^[0-9]/],
  ["А–Я", /^\p{Script=Cyrillic}/u],
  ["A–Z", /^\p{Script=Latin}/u],
] as const;

export function groupAlphabet(alphabet: ReadonlyMap<string, number>) {
  const items = [...alphabet];
  return ranges.map(([label, pattern]) => ({
    label,
    letters: items.filter(([letter]) => pattern.test(letter)),
  })).filter(group => group.letters.length > 0);
}

export function paginate(category: Category, query: string, mobile: boolean) {
  const term = query.trim().toLowerCase();
  const pages: Column[][] = [];
  const alphabet = new Map<string, number>();
  // Budget in lines, reserving extra lines for wrapping in the narrower columns.
  const capacity = mobile ? 12 : 21;
  const heading = mobile ? 1.5 : 2;
  let remaining = 0;
  let column: Column = [];
  for (const { name, category: kind, letter } of entries) {
    if (category !== "all" && category !== kind) continue;
    if (!name.toLowerCase().includes(term)) continue;
    const lines = Math.ceil(name.length / (mobile ? 21 : 13));
    let group = column.at(-1);
    if (remaining < lines + (group?.letter === letter ? 0 : heading)) {
      if (!pages.length || pages.at(-1)!.length === (mobile ? 1 : 2)) pages.push([]);
      column = [];
      pages.at(-1)!.push(column);
      remaining = capacity;
      group = undefined;
    }
    if (!group || group.letter !== letter) {
      if (!alphabet.has(letter)) alphabet.set(letter, pages.length - 1);
      group = { letter, names: [] };
      column.push(group);
      remaining -= heading;
    }
    group.names.push(name);
    remaining -= lines;
  }
  return { pages, alphabet };
}
