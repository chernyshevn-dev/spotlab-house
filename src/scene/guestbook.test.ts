import { expect, it } from "vitest";
import { partners } from "../../content/partners.json";
import { groupAlphabet, paginate, tabs } from "./guestbook";

it("contains 225 distinct partner names", () => {
  expect(partners).toHaveLength(225);
  expect(new Set(partners.map(p => p.name.trim().toLowerCase())).size).toBe(225);
  expect(partners.filter(p => p.category === "brand")).toHaveLength(141);
  expect(partners.filter(p => p.category === "agency")).toHaveLength(84);
  expect(partners.every(p => p.url === null)).toBe(true);
});

for (const [category] of tabs) {
  it.each([true, false])("paginates " + category + " and indexes the first occurrence, mobile=%s", mobile => {
    const { pages, alphabet } = paginate(category, "", mobile);
    const expected = partners.filter(p => category === "all" || category === p.category);
    expect(pages.flat(2).flatMap(g => g.names).sort()).toEqual(expected.map(p => p.name).sort());
    expect(pages.every(page => page.length <= (mobile ? 1 : 2))).toBe(true);
    expect(new Set(alphabet.keys())).toEqual(new Set(expected.map(p => p.name[0].toUpperCase())));
    for (const [letter, index] of alphabet) {
      expect(index).toBe(pages.findIndex(page => page.flat().some(g => g.letter === letter)));
    }
  });
}

it("matches substrings ignoring case and rebuilds the alphabet", () => {
  const { pages, alphabet } = paginate("brand", "КуСнО —", false);
  expect(pages.flat(2)).toEqual([{ letter: "В", names: ["Вкусно — и точка"] }]);
  expect([...alphabet]).toEqual([["В", 0]]);
  expect(paginate("agency", "КуСнО —", true).pages).toEqual([]);
  expect(paginate("all", "xyz987654", false).alphabet.size).toBe(0);
});

it("groups initials by script, preserving page links and skipping empty ranges", () => {
  expect(groupAlphabet(new Map([["É", 3], ["Ё", 1], ["9", 0], ["Ö", 4], ["Я", 2]]))).toEqual([
    { label: "0–9", letters: [["9", 0]] },
    { label: "А–Я", letters: [["Ё", 1], ["Я", 2]] },
    { label: "A–Z", letters: [["É", 3], ["Ö", 4]] },
  ]);
  expect(groupAlphabet(paginate("brand", "вкусно —", false).alphabet)).toEqual([
    { label: "А–Я", letters: [["В", 0]] },
  ]);
  expect(groupAlphabet(new Map())).toEqual([]);
});
