import { site } from "../content/site";
import { funds } from "../content/funds";
import { partners } from "../content/partners";
import { team } from "../content/team";
import { manifest } from "../scene/manifest";
import { FundLink } from "./FundLink";
import { Header, HouseScene } from "./HouseScene";
export default function Page() {
  return (
    <>
      <Header />
      <main>
        <HouseScene scene={manifest} />
        <section id="about">
          <h2>{site.about.text}</h2>
          <div>
            <p>{site.intro.text}</p>
            <p>{site.thanks.text}</p>
          </div>
        </section>
        <section id="funds">
          <h2>{site.funds.text}</h2>
          {Array.from(new Set(funds.map((f) => f.group))).map((group) => (
            <div key={group} className="group">
              <h3>{site[group].text}</h3>
              {funds
                .filter((f) => f.group === group)
                .map((f) => (
                  <article key={f.id}>
                    <h4>{f.name}</h4>
                    <p>{f.about}</p>
                    {f.help && (
                      <div>
                        <strong>{site.funds.text}</strong>
                        {f.help.items.map((item) => (
                          <p key={item.label}>
                            {item.value} {item.label} {item.note}
                          </p>
                        ))}
                        <small>
                          {f.help.source} {f.help.asOf}
                        </small>
                      </div>
                    )}
                    <FundLink fund={f} />
                  </article>
                ))}
            </div>
          ))}
        </section>
        <section id="team">
          <h2>{site.team.text}</h2>
          <div>
            <p>{team.greeting.text}</p>
            <strong>{team.signature}</strong>
          </div>
        </section>
        <section id="partners">
          <h2>{site.partners.text}</h2>
          <div
            className="partnerTree"
            style={{ backgroundImage: "url(" + manifest.tree.src + ")" }}
          />
          <ul>
            {partners.map((p) => (
              <li key={p.id}>{p.name}</li>
            ))}
          </ul>
        </section>
        <section className="end">
          <h2>{site.finale.text}</h2>
          <p>{site.message.text}</p>
        </section>
      </main>
      <footer>
        {site.footer.text} {site.legal.text}
      </footer>
    </>
  );
}
