"use client";
import {
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  type CSSProperties,
} from "react";
import Image from "next/image";
import site from "../../content/site.json";
import assets from "../../content/assets.json";
import team from "../../content/team.json";
import windowsData from "../../content/windows.json";
const { tree } = windowsData;
import partnersData from "../../content/partners.json";
const { partners } = partnersData;
import treeData from "../../content/tree.json";
const { ornaments } = treeData;
import { asset, image, panes, box, type Pane } from "../scene/manifest";
import { FundLink } from "./FundLink";

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <a className="brand" href="#top" onClick={() => setOpen(false)}>
        {site.brand}
        <small>{site.title}</small>
      </a>
      <button
        className="menu"
        aria-expanded={open}
        aria-controls="nav"
        onClick={() => setOpen(!open)}
      >
        {site.ui.menu} {open ? "×" : "☰"}
      </button>
      <nav id="nav" className={open ? "expanded" : ""}>
        {[...site.nav, site.cta].map(({ label, href }) => (
          <a key={label} href={href} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}

function Team() {
  return (
    <>
      <Image
        className="group"
        src={asset(team.group.photo)}
        alt={team.group.alt}
        width={1600}
        height={1067}
      />
      <div className="people">
        {team.people.map((person) => (
          <figure key={person.photo}>
            <Image src={asset(person.photo)} alt="" width={640} height={800} />
            <figcaption>{person.name}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

type Visit = { pane: Pane; facade: DOMRect; opener: HTMLButtonElement };
function Room({ visit, exit }: { visit: Visit; exit: () => void }) {
  const { pane, facade, opener } = visit;
  const dialog = useRef<HTMLDialogElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<"zoom" | "outside" | "inside" | "return">(
    "zoom",
  );
  const { detail, bbox } = pane;
  useLayoutEffect(() => {
    const modal = dialog.current!;
    const y = window.scrollY;
    const body = document.body;
    const previous = body.style.cssText;
    body.style.cssText += ";position:fixed;inset:0 0 auto;top:" + -y + "px";
    modal.showModal();
    back.current?.focus();
    return () => {
      modal.close();
      body.style.cssText = previous;
      window.scrollTo(0, y);
      opener.focus({ preventScroll: true });
    };
  }, [opener]);

  useEffect(() => {
    if (phase === "inside") return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeout = phase === "zoom" ? 500 : phase === "outside" ? 900 : 500;
    const timer = setTimeout(
      () => {
        if (phase === "return") exit();
        else setPhase(phase === "zoom" ? "outside" : "inside");
      },
      reduced && phase !== "outside" ? 100 : timeout,
    );
    return () => clearTimeout(timer);
  }, [phase, exit]);
  const close = () => setPhase("return");
  const skip = () => {
    back.current?.focus();
    setPhase("inside");
  };
  const x = (facade.width * (bbox.x + bbox.w / 2)) / 100;
  const y = (facade.height * (bbox.y + bbox.h / 2)) / 100;
  const scale = Math.min(
    innerWidth / ((facade.width * bbox.w) / 100),
    innerHeight / ((facade.height * bbox.h) / 100),
  );
  const zoom = {
    ...image(assets.facade.mid),
    left: facade.left,
    top: facade.top,
    width: facade.width,
    height: facade.height,
    transformOrigin: x + "px " + y + "px",
    "--target":
      "translate(" +
      (innerWidth / 2 - x - facade.left) +
      "px," +
      (innerHeight / 2 - y - facade.top) +
      "px) scale(" +
      scale +
      ")",
  } as CSSProperties;
  return (
    <dialog
      ref={dialog}
      className={phase}
      aria-modal="true"
      aria-label={detail.title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="zoomArt" style={zoom} />
      <div className="glass" style={image(pane.outside)} onClick={skip} />
      <button className="back" ref={back} onClick={close}>
        ← {site.ui.back}
      </button>
      {phase === "outside" && (
        <button className="next pill" onClick={skip}>
          {site.ui.next} →
        </button>
      )}
      <div className="interior" inert={phase !== "inside"}>
        <div
          className="roomArt"
          data-room={pane.id}
          style={image(pane.inside)}
        />
        <div className="frame" style={image(assets.panelFrame)}>
          <div
            className="panel"
            style={
              {
                "--paper": "url(" + asset(assets.panelTexture) + ")",
              } as CSSProperties
            }
            tabIndex={0}
          >
            <h2>{detail.slogan}</h2>
            {pane.funds.map((f) => (
              <div key={f.id} className="charity">
                <h3>
                  {f.logo && (
                    <Image
                      src={asset(
                        assets.logos[f.logo as keyof typeof assets.logos],
                      )}
                      width={54}
                      height={54}
                      alt=""
                    />
                  )}
                  {f.name}
                </h3>
                <p>{f.about}</p>
                <FundLink fund={f} room />
              </div>
            ))}
            {detail.text?.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {detail.signature && <strong>{detail.signature}</strong>}
            {pane.id === "team" && <Team />}
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function HouseScene() {
  const house = useRef<HTMLDivElement>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  function enter(pane: Pane, opener: HTMLButtonElement) {
    setVisit({ pane, facade: house.current!.getBoundingClientRect(), opener });
  }
  return (
    <section id="help">
      <div className="intro">
        <h2>{site.house.title}</h2>
        <p>{site.house.hint}</p>
      </div>
      <div
        className="house"
        ref={house}
        style={{
          ...image(assets.facade.mid),
          aspectRatio: assets.facade.width + "/" + assets.facade.height,
        }}
      >
        {panes.map((w) => (
          <button
            key={w.id}
            className="window"
            style={box(w.bbox)}
            aria-label={w.label}
            onClick={(e) => enter(w, e.currentTarget)}
          >
            <span>{w.label}</span>
          </button>
        ))}
        <a
          className="tree"
          style={box(tree.bbox)}
          href="#partners"
          aria-label={tree.label}
        >
          <span>{tree.label}</span>
        </a>
      </div>
      <div className="shortcuts">
        {panes.map((w) => (
          <button key={w.id} onClick={(e) => enter(w, e.currentTarget)}>
            {w.label}
          </button>
        ))}
        <a href="#partners">{tree.label}</a>
      </div>
      {visit && <Room visit={visit} exit={() => setVisit(null)} />}
    </section>
  );
}

export function Partners() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <section id="partners">
      <div className="fir" style={image(assets.tree.close)}>
        {ornaments.map(({ x, y, d }, i) => (
          <i
            key={i}
            className={active !== null && i === active % ornaments.length ? "glow" : ""}
            style={{ left: x + "%", top: y + "%", width: d + "%" }}
          />
        ))}
      </div>
      <div className="names">
        <h2>{site.tree.slogan}</h2>
        {site.tree.text.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <h3>{site.tree.listTitle}</h3>
        <ul>
          {partners.map(({ name, url }, i) => {
            const light = () => setActive(i);
            const events = {
              className: active === i ? "active" : undefined,
              onPointerEnter: light,
              onFocus: light,
              onClick: light,
              onBlur: () => setActive(null),
              onPointerLeave: (event: React.PointerEvent) => {
                if (event.pointerType === "mouse") setActive(null);
              },
            };
            return (
              <li key={name}>
                {url ? (
                  <a
                    {...events}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {name}
                  </a>
                ) : (
                  <button {...events}>{name}</button>
                )}
              </li>
            );
          })}
        </ul>
        <a href="#help">← {site.ui.back}</a>
      </div>
    </section>
  );
}
