import type { Fund } from "../content/types";
import { site } from "../content/site";
export function FundLink({ fund }: { fund: Fund }) {
  return (
    <a
      className="external"
      href={fund.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {site[fund.urlKind].text}
    </a>
  );
}
