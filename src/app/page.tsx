import { existsSync } from "node:fs";
import assets from "../../content/assets.json";
import Stage from "./Stage";

export default function Page() {
  return <Stage hasLogo={existsSync("public/" + assets.logo)} />;
}
