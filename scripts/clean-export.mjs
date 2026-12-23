import { readdirSync, rmSync } from "node:fs";

// GitHub Pages serves the root 404.html for every missing path.
for (const path of ["404/index.html", "_not-found/index.html"]) {
  rmSync("out/" + path, { force: true });
}
const pages = readdirSync("out", { recursive: true })
  .filter((name) => name.endsWith(".html"))
  .sort();
if (pages.join(",") !== "404.html,index.html") {
  throw new Error("Unexpected HTML export: " + pages.join(", "));
}

// Retired artwork remains available in public for earlier versions.
for (const path of [
  "facade",
  "final",
  "tree",
  "v13",
  "windows",
  "rooms/animals-dogs.webp",
  "r15/panel-spruce-wide.webp",
  "r15/panel-spruce.webp",
  "r15/plate-decor.webp",
]) {
  rmSync("out/assets/" + path, { recursive: true, force: true });
}
