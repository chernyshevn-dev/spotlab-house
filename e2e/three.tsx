import { createRoot } from "react-dom/client";
import { HouseScene } from "../src/app/HouseScene";
import { windows } from "../src/content/windows";
import { createManifest } from "../src/scene/manifest";
createRoot(document.getElementById("root")!).render(
  <HouseScene scene={createManifest(windows.slice(0, 3))} />,
);
