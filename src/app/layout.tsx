import Script from "next/script";
import "@fontsource/lora/400.css";
import "@fontsource/lora/600.css";
import "@fontsource/dela-gothic-one/cyrillic.css";
import "@fontsource/dela-gothic-one/latin.css";
import "@fontsource-variable/manrope";
import "../styles/tokens.css";
import "../styles/page.css";
import site from "../../content/site.json";
import assets from "../../content/assets.json";

const metadataBase = new URL("https://spotlabdobriedela.ru");
const title = `${site.title} — ${site.brand}`;
const description = site.description;
export const metadata = {
  metadataBase,
  alternates: { canonical: "/" },
  icons: { icon: process.env.NEXT_PUBLIC_BASE_PATH + "/assets/icon.svg" },
  title,
  description,
  openGraph: {
    title,
    description,
    type: "website",
    url: metadataBase.href,
    locale: "ru_RU",
    images: [
      { url: new URL(assets.facade.wide, metadataBase).href, ...assets.facade.wideSize },
    ],
  },
  twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <Script id="yandex-metrika" strategy="afterInteractive">
          {`(function(m,e,t,r,i,k,a){ m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)}; m[i].l=1*new Date(); for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }} k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a) })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=115397810', 'ym');
ym(115397810, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});`}
        </Script>
      </head>
      <body>
        <noscript>
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://mc.yandex.ru/watch/115397810"
              style={{ position: "absolute", left: "-9999px" }}
              alt=""
            />
          </div>
        </noscript>
        {children}
      </body>
    </html>
  );
}
