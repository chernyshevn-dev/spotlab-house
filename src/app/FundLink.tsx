import site from "../../content/site.json";
import type { Pane } from "../scene/manifest";
export function FundLink({
  fund,
  room = false,
}: {
  fund: Pane["funds"][number];
  room?: boolean;
}) {
  return (
    <a
      className={room ? "pill" : "external"}
      href={fund.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {room ? site.ui.help : site.ui.web}
    </a>
  );
}
