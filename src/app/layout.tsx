import "@fontsource/dela-gothic-one/cyrillic.css";
import "@fontsource/dela-gothic-one/latin.css";
import "@fontsource-variable/manrope";
import "../styles/tokens.css";
import "../styles/page.css";
import { site } from "../content/site";
const index = process.env.NEXT_PUBLIC_INDEXABLE === "1";
export const metadata = {
  title: site.title.text,
  description: site.offer.text,
  robots: { index, follow: index },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
