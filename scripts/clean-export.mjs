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
