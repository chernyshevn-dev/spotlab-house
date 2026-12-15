import { readFileSync, readdirSync } from "node:fs";
import { manifest } from "../src/scene/manifest.ts";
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
inspect(manifest, "manifest");
for (const file of readdirSync("src/content").filter((f) =>
  f.endsWith(".ts"),
)) {
  inspect(await import("../src/content/" + file), file);
}
for (const file of readdirSync("out", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile()) continue;
  const path = file.parentPath + "/" + file.name;
  const matches = readFileSync(path, "utf8").match(
    /—|lorem|TODO|заглуш|\[сумма\]|Партнёр 0|console\.log/gi,
  );
  if (matches) fail(path + ": " + [...new Set(matches)].join(", "));
}
