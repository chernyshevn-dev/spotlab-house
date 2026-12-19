import "@fontsource/lora/400.css";
import "@fontsource/lora/600.css";
import "@fontsource/dela-gothic-one/cyrillic.css";
import "@fontsource/dela-gothic-one/latin.css";
import "@fontsource-variable/manrope";
import "../styles/tokens.css";
import "../styles/page.css";
import site from "../../content/site.json";
import assets from "../../content/assets.json";

const index = process.env.NEXT_PUBLIC_INDEXABLE === "1";
const title = `${site.title} — ${site.brand}`;
const description = site.hero.lead[0];
export const metadata = {
  metadataBase: new URL("https://chernyshevn-dev.github.io/spotlab-house/"),
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    locale: "ru_RU",
    images: [{ url: assets.facade.wide, ...assets.facade.wideSize }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index, follow: index },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
