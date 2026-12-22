import site from "../content/site.json" with { type: "json" };
import { readFileSync, readdirSync } from "node:fs";

import partnersData from "../content/partners.json" with { type: "json" };

const dashNames = partnersData.partners.map(({ name }) => name).filter(name => name.includes("—"));
const flags = new Map([
  ["placeholder", true],
  ["draft", true],
  ["confirmed", false],
  ["urlConfirmed", false],
]);
function fail(message) {
  console.error(message);
  process.exitCode = 1;
}
function inspect(value, path) {
  if (!value || typeof value !== "object") return;
  for (const [key, item] of Object.entries(value)) {
    if (flags.has(key) && flags.get(key) === item)
      fail(path + "." + key + " = " + item);
    inspect(item, path + "." + key);
  }
}
for (const file of readdirSync("content").filter((name) =>
  name.endsWith(".json"),
)) {
  inspect(JSON.parse(readFileSync("content/" + file, "utf8")), file);
}
for (const file of readdirSync("out", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile() || !/\.(html|txt|js|css|json|svg)$/.test(file.name))
    continue;
  const path = file.parentPath + "/" + file.name;
  const copy = dashNames.reduce(
    (text, name) => text.replaceAll(name, name.replaceAll("—", "–")),
    readFileSync(path, "utf8"),
  );
  const matches = copy
    .replaceAll(site.final.hint, "")
    .replaceAll(site.final.invitation, "")
    .replaceAll(`${site.title} — ${site.brand}`, "")
    .match(/—|lorem|TODO|заглуш|\[сумма\]|Партнёр \d+|console\.log/gi);
  if (matches) fail(path + ": " + [...new Set(matches)].join(", "));
}
