"use client";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Dolly } from "../scene/dolly";
import { flushSync } from "react-dom";
import Image from "next/image";
import assets from "../../content/assets.json";
import site from "../../content/site.json";
import team from "../../content/team.json";
import windowsData from "../../content/windows.json";
import partnersData from "../../content/partners.json";
import treeData from "../../content/tree.json";
import { asset, image, panes, box, type Pane } from "../scene/manifest";
import {
  mid,
  wide,
  preload,
  route,
  source,
  transition,
  type Shot,
} from "../scene/camera";

const { tree } = windowsData;
const stops = [...panes, tree];
const { partners } = partnersData;
const { ornaments } = treeData;

function warm(path: string) {
  void preload(path).catch(() => {});
}

function Room({ pane }: { pane: Pane }) {
  return (
    <>
      <h2>{pane.detail.slogan}</h2>
      {pane.funds.map((fund) => (
        <article key={fund.id}>
          {fund.logo && (
            <Image
              className="logo"
              src={asset(assets.logos[fund.logo as keyof typeof assets.logos])}
              width={70}
              height={54}
              alt=""
            />
          )}
          <h3>{fund.name}</h3>
          <p>{fund.about}</p>
          <a
            className="pill"
            href={fund.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {site.ui.help}
          </a>
        </article>
      ))}
      {pane.id === "team" && (
        <>
          <Image
            className="group"
            src={asset(team.group.photo)}
            alt={team.group.alt}
            width={400}
            height={240}
          />
          {pane.detail.text?.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <strong>{pane.detail.signature}</strong>
          <div className="people">
            {team.people.map((person) => (
              <figure key={person.name}>
                <Image
                  src={asset(person.photo)}
                  alt=""
                  width={60}
                  height={60}
                />
                <figcaption>{person.name}</figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function description(shot: Shot) {
  switch (shot.kind) {
    case "wide":
      return site.title;
    case "mid":
      return site.house.title;
    case "tree":
      return site.nav.tree;
    case "night":
      return site.final.title;
    case "window":
      return shot.pane.label;
    case "room":
      return shot.pane.detail.title;
  }
}

export default function Stage() {
  const stage = useRef<HTMLElement>(null);
  const locked = useRef(false);
  const touch = useRef<number | null>(null);
  const [shot, setShot] = useState<Shot>(wide);
  const [next, setNext] = useState<Shot | null>(null);
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [dolly] = useState(() => new Dolly());
  const [visited, setVisited] = useState(() => new Set<string>());
  const [finished, setFinished] = useState(false);
  const approach = !next && (shot.kind === "wide" || shot.kind === "mid");

  async function go(to: Shot, assist = false) {
    if (locked.current) return;
    const steps = route(shot, to);
    if (to.kind === "mid" && visited.size === stops.length && !finished)
      steps.push({ kind: "night" });
    setHelp(assist);
    setFailed(false);
    if (!steps.length) return;
    locked.current = true;
    dolly.stop();
    setBusy(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const paths = steps.map(source);
      if (to.kind === "room") paths.push(assets.panelFrame);
      await Promise.all(paths.map(preload));
      const panel = stage.current!.querySelector(".panel");
      if (panel)
        await panel.animate(
          [
            { opacity: 1 },
            { opacity: 0, transform: reduced ? "none" : "translateX(40px)" },
          ],
          { duration: reduced ? 150 : 300, fill: "forwards" },
        ).finished;
      let current = shot;
      for (const step of steps) {
        if (current.kind === "wide" || step.kind === "wide") {
          await dolly.move(stage.current!, step.kind === "mid", reduced);
        } else {
          flushSync(() => setNext(step));
          await transition(stage.current!, current, step, reduced);
        }
        flushSync(() => {
          setShot(step);
          setNext(null);
        });
        current = step;
      }
      if (current.kind === "night") setFinished(true);
      if (to.kind === "room" || to.kind === "tree") {
        const updated = new Set(visited).add(to.kind === "room" ? to.pane.id : tree.id);
        setVisited(updated);
        if (updated.size === stops.length) warm(assets.final.image);
      }
      setActive(null);
    } catch {
      setNext(null);
      setFailed(true);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const back = () => go(shot.kind === "mid" ? wide : mid);
  useEffect(() => {
    [
      assets.facade.mid,
      assets.tree.close,
      ...panes.map((p) => p.outside),
    ].forEach(warm);
    return () => dolly.stop();
  }, [dolly]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && shot.kind !== "wide") void back();
      if (
        e.key === "Enter" &&
        shot.kind === "wide" &&
        e.target === document.body
      )
        void go(mid);
    };
    const wheel = (e: WheelEvent) => {
      if (!approach || e.ctrlKey) return;
      e.preventDefault();
      if (locked.current || matchMedia("(pointer: coarse)").matches) return;
      dolly.scrub(stage.current!, e, (arrived) => {
        setShot(arrived ? mid : wide);
        setHelp(false);
      });
    };
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
    };
  });

  function highlight(i: number) {
    const index = i % ornaments.length;
    return {
      "data-lit": active === index,
      onMouseEnter: () => setActive(index),
      onMouseLeave: () => setActive(null),
      onFocus: () => setActive(index),
      onBlur: () => setActive(null),
      onClick: () => setActive(index),
    };
  }
  function controls(grid: boolean) {
    return stops.map((item) => {
      const pane = panes.find((candidate) => candidate.id === item.id);
      const load = () => {
        if (pane) warm(pane.inside);
      };
      return (
        <button
          key={item.id}
          data-visited={visited.has(item.id)}
          className={grid ? "choice" : "hotspot"}
          style={grid ? undefined : box(item.bbox)}
          aria-label={item.label}
          onMouseEnter={load}
          onFocus={load}
          onClick={() => go(pane ? { kind: "room", pane } : { kind: "tree" })}
        >
          <span>{item.label}</span>
        </button>
      );
    });
  }

  return (
    <>
      <header className="masthead">
        <div className="brand">
          {site.brand}
          <small>{site.title}</small>
        </div>
        <nav>
          <button onClick={() => go(mid)}>{site.nav.house}</button>
          <button onClick={() => go({ kind: "tree" })}>{site.nav.tree}</button>
          <button className="pill" onClick={() => go(mid, true)}>
            {site.cta.label}
          </button>
        </nav>
      </header>
      <main
        ref={stage}
        className="stage"
        aria-busy={busy}
        data-scene={shot.kind}
        data-approach={approach}
        onTouchStart={(e) => {
          const panel = (e.target as Element).closest(".panel");
          touch.current = panel?.querySelector(".scroll")?.scrollTop
            ? null
            : e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dy = e.changedTouches[0].clientY - touch.current;
          if (shot.kind === "wide" && dy <= -40) void go(mid);
          else if (
            shot.kind !== "wide" && dy >= 40 &&
            !(e.target as Element).closest(".scroll")?.scrollTop
          )
            void back();
          touch.current = null;
        }}
      >
        {(approach ? [wide, mid] : next ? [shot, next] : [shot]).map((frame) => {
          const show = frame === shot && !next;
          const style = image(source(frame));
          return (
            <div
              key={source(frame)}
              className={"frame " + frame.kind}
              inert={!show || busy}
            >
              <div className="backdrop" style={style} />
              <div
                className="world"
                style={
                  {
                    ...style,
                    "--focus":
                      frame.kind === "wide"
                        ? assets.facade.wideFocus.objectPosition
                        : undefined,
                  } as CSSProperties
                }
              >
                {show && frame.kind === "wide" && (
                  <button
                    className="enter"
                    aria-label={site.house.title}
                    onClick={() => go(mid)}
                  />
                )}
                {show && frame.kind === "mid" && controls(false)}
                {show &&
                  frame.kind === "tree" &&
                  ornaments.map(({ x, y, d }, i) => (
                    <button
                      key={i}
                      className="ball"
                      aria-label={partners
                        .filter((_, n) => n % ornaments.length === i)
                        .map((p) => p.name)
                        .join(", ")}
                      style={{
                        left: x + "%",
                        top: y + "%",
                        width: d + "%",
                        ...style,
                        backgroundSize: 10000 / d + "% auto",
                        backgroundPosition:
                          ((x - d / 2) / (100 - d)) * 100 +
                          "% " +
                          ((y - d * 0.8) / (100 - d * 1.6)) * 100 +
                          "%",
                      }}
                      {...highlight(i)}
                    />
                  ))}
              </div>
              {frame.kind === "wide" && (
                <div className="overlay intro">
                  <div className="eyebrow">{site.hero.eyebrow}</div>
                  <h1>{site.hero.h1}</h1>
                  <p>{site.hero.lead[0]}</p>
                  <button className="pill" onClick={() => go(mid)}>
                    {site.hero.button}
                  </button>
                  <small>{site.hero.gesture}</small>
                </div>
              )}
              {show && frame.kind === "mid" && (
                <>
                  <div className="picker">
                    <p role="status" className={help ? "help" : ""}>
                      {help ? site.house.help : site.house.hint}
                    </p>
                    <div className="grid">{controls(true)}</div>
                  </div>
                  <div className="progress" role="status">
                    {stops.map(({ id }) => (
                      <i key={id} data-visited={visited.has(id)} />
                    ))}
                    {visited.size} из {stops.length}
                  </div>
                  <button className="back" onClick={() => back()}>
                    {site.ui.start}
                  </button>
                </>
              )}
              {show && (frame.kind === "room" || frame.kind === "tree") && (
                <aside
                  className="panel"
                  style={
                    frame.kind === "room" ? image(assets.panelFrame) : undefined
                  }
                >
                  <div className="scroll">
                    {frame.kind === "room" ? (
                      <Room pane={frame.pane} />
                    ) : (
                      <>
                        <h2>{site.tree.slogan}</h2>
                        {site.tree.text.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                        <h3>{site.tree.listTitle}</h3>
                        <div className="partners">
                          {partners.map((p, i) => (
                            <button key={i} {...highlight(i)}>
                              {p.name}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="actions">
                    <button onClick={() => back()}>{site.ui.back}</button>
                    {frame.kind === "room" && (
                      <button
                        onClick={() =>
                          go({
                            kind: "room",
                            pane: panes[
                              (panes.indexOf(frame.pane) + 1) % panes.length
                            ],
                          })
                        }
                      >
                        {site.ui.next}
                      </button>
                    )}
                  </div>
                </aside>
              )}
              {frame === shot && frame.kind === "night" && (
                <div className="overlay thanks">
                  <h2>{site.final.title}</h2>
                  <p>{site.final.text}</p>
                  <p>{site.final.closing}</p>
                  <button className="pill" onClick={() => go(mid)}>
                    {site.ui.return}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <span className="sr" aria-live="polite">
          {description(shot)}
        </span>
        {failed && <p role="alert">{site.ui.error}</p>}
      </main>
    </>
  );
}
