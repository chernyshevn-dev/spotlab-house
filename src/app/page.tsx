import site from "../../content/site.json";
import assets from "../../content/assets.json";
import { panes, image } from "../scene/manifest";
import { FundLink } from "./FundLink";
import { Header, HouseScene, Partners } from "./HouseScene";
export default function Page() {
  const { hero, final } = site;
  const { wide, wideSize, wideFocus } = assets.facade;
  return (
    <>
      <Header />
      <main id="top">
        <section className="hero">
          <div
            className="wide"
            style={{
              ...image(wide),
              aspectRatio: wideSize.width + "/" + wideSize.height,
              backgroundPosition: wideFocus.objectPosition,
            }}
          />
          <div className="paper">
            <div className="badge">{hero.eyebrow}</div>
            <h1>{hero.h1}</h1>
            {hero.lead.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <a className="pill" href="#help">
              {hero.button} ↓
            </a>
          </div>
        </section>
        <HouseScene />
        <section id="funds">
          <h2>{site.ui.funds}</h2>
          {panes
            .flatMap((w) => w.funds)
            .map((f) => (
              <article key={f.id}>
                <h3>{f.name}</h3>
                <p>{f.about}</p>
                <FundLink fund={f} />
              </article>
            ))}
        </section>
        <Partners />
        <section className="night" style={image(assets.final.image)}>
          <div>
            <h2>{final.title}</h2>
            <p>{final.text}</p>
            <strong>{final.closing}</strong>
          </div>
        </section>
      </main>
      <footer>
        {site.footer}
        <a href="#top">{site.ui.top} ↑</a>
      </footer>
    </>
  );
}
