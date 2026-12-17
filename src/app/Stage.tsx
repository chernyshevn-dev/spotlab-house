"use client";
import {
  type CSSProperties,
  type ReactNode,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Video } from "./Video";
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

const { midInWide, wideFocus } = assets.facade;
function windowCamera({ closeFrame: [x, y, w, h] }: Pane) {
  const { width, height } = assets.facade;
  return {
    "--close-width": `min(${(92 * width) / w}vw, calc((100dvh - var(--bar)) * ${(0.94 * width) / h}))`,
    "--close-x": `-${((x + w / 2) * 100) / width}%`,
    "--close-y": `-${((y + h / 2) * 100) / height}%`,
  } as CSSProperties;
}

const { treeBox } = assets.tree;
const treeCamera = {
  "--vertical-aspect": assets.panels.verticalAspect,
  "--wide-aspect": assets.panels.wideAspect,
  "--tree-width": treeBox.w / 100,
  "--tree-height": treeBox.h / 100,
  "--tree-left": treeBox.x / 100,
  "--center-x": treeBox.x + treeBox.w / 2 + "%",
  "--center-y": (treeBox.y + treeBox.h / 2) / 100,
} as CSSProperties;

const paper = {
  "--vertical-aspect": assets.panels.verticalAspect,
  "--wide-aspect": assets.panels.wideAspect,
} as CSSProperties;

function SheetSpruce({ variant }: { variant: "day" | "night" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const path = assets.sheetSpruce[variant];
  const retina = assets.sheetSpruce[`${variant}2x`];
  useLayoutEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    const sheet = strip.parentElement!;
    const content = sheet.querySelectorAll(
      ".paper-content, .picker, .progress, .back",
    );
    const update = () => {
      const { bottom, width } = sheet.getBoundingClientRect();
      const last = Math.max(
        ...Array.from(content, (el) => el.getBoundingClientRect().bottom),
      );
      const space = bottom - last;
      // Leave enough room for both the fade and the lower branches.
      strip.style.height = space >= width * 0.2 ? space + "px" : "0";
    };
    const observer = new ResizeObserver(update);
    observer.observe(sheet);
    content.forEach(el => observer.observe(el));
    update();
    return () => observer.disconnect();
  }, []);
  if (!path) return null;
  const normal = image(path).backgroundImage;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="sheet-spruce"
      style={{
        backgroundImage: retina
          ? `image-set(${normal} 1x, ${image(retina).backgroundImage} 2x)`
          : normal,
      }}
    />
  );
}

function PanelDecor() {
  return (
    <>
      {assets.panelGarland && (
        <span
          aria-hidden="true"
          className="garland"
          style={
            {
              "--garland": image(assets.panelGarland).backgroundImage,
              "--garland-mobile": image(assets.panelGarlandMobile)
                .backgroundImage,
            } as CSSProperties
          }
        />
      )}
      {assets.panelCorner && (
        <span
          aria-hidden="true"
          className="corner"
          style={image(assets.panelCorner)}
        />
      )}
    </>
  );
}

function Panel({
  as: Tag = "div",
  spruce,
  children,
  className = "",
  ...props
}: {
  spruce?: "day" | "night";
  as?: "aside" | "div" | "nav" | "p";
  className?: string;
  children: ReactNode;
  id?: string;
  role?: string;
  "data-open"?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = content.current!.parentElement!;
    const tree = panel.closest<HTMLElement>(".tree");
    if (!tree) return;
    const update = () =>
      tree.style.setProperty(
        "--sheet",
        panel.getBoundingClientRect().height + "px",
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);
  const Content = Tag === "p" ? "span" : "div";
  return (
    <Tag {...props} className={"paper " + className} style={paper}>
      {spruce && <SheetSpruce variant={spruce} />}
      {Tag !== "nav" && <PanelDecor />}
      <Content ref={content} className="paper-content">
        {children}
      </Content>
    </Tag>
  );
}

const facadeStyle = {
  "--crop-x": midInWide.x + "%",
  "--crop-y": midInWide.y + "%",
  "--crop-w": midInWide.w / 100,
  "--crop-h": midInWide.h / 100,
  "--focus-x": parseFloat(wideFocus.objectPosition) / 100,
} as CSSProperties;
const { tree } = windowsData;
const teamRoom = panes.find((p) => p.id === "team")!;
const rooms = [...panes.filter((p) => p !== teamRoom), teamRoom];
const stops = [...rooms, tree];
const { partners } = partnersData;
const ornaments = treeData.ornaments.map(({ x, y, d }, i) => {
  const [dx, dy] = treeData.centerOffsetsPx[i];
  return { x: x + (dx / 1440) * 100, y: y + (dy / 900) * 100, d };
});

function warm(path: string) {
  void preload(path).catch(() => {});
}

function FundLink({
  fund,
  named,
}: {
  fund: Pane["funds"][number];
  named?: boolean;
}) {
  return (
    <a
      className="pill"
      href={fund.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {named ? fund.name : site.ui.help}
    </a>
  );
}

function ScrollText({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const update = () => {
      el.toggleAttribute(
        "data-more",
        el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(el.firstElementChild!);
    el.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  return (
    <div className="scroll" ref={ref}>
      <div className="copy">{children}</div>
    </div>
  );
}

function Room({ pane }: { pane: Pane }) {
  return (
    <>
      <div className="eyebrow">
        {pane.detail.title}
        {!pane.detail.title.includes(pane.label) && " · " + pane.label}
      </div>
      <h2>{pane.detail.slogan}</h2>
      {pane.funds.map((fund) => (
        <article key={fund.id}>
          {fund.logo && (
            <span className="logo">
              <Image
                src={asset(
                  assets.logos[fund.logo as keyof typeof assets.logos],
                )}
                width={64}
                height={64}
                alt=""
              />
            </span>
          )}
          <h3>{fund.name}</h3>
          <p>{fund.about}</p>
          <FundLink fund={fund} />
        </article>
      ))}
      {pane.id === "team" && (
        <>
          <Image
            className="group"
            src={asset(team.group.photo)}
            alt={team.group.alt}
            width={400}
            height={267}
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
                  width={96}
                  height={120}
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

const navigation: [string, Shot][] = [
  [site.nav.wide, wide],
  [site.nav.house, mid],
  [site.nav.team, { kind: "room", pane: teamRoom }],
  [site.nav.tree, { kind: "tree" }],
];
const lights = assets.windowLight;
// The halo plate includes the old facade. Keep only the lit window pixels.
const haloStyle = {
  ...image(lights.allLit),
  maskImage: Object.values(lights.lit)
    .map((path) => image(path).backgroundImage)
    .join(", "),
};

export default function Stage({ hasLogo }: { hasLogo: boolean }) {
  const stage = useRef<HTMLElement>(null);
  const locked = useRef(false);
  const touch = useRef<number | null>(null);
  const [shot, setShot] = useState<Shot>(wide);
  const [next, setNext] = useState<Shot | null>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [dolly] = useState(() => new Dolly());
  const [visited, setVisited] = useState(() => new Set<string>());
  const [preview, setPreview] = useState<string | null>(null);
  const [sheetTransition, setSheetTransition] = useState<
    "house" | "final" | "room" | null
  >(null);
  const [finished, setFinished] = useState(false);
  const approach = !next && (shot.kind === "wide" || shot.kind === "mid");

  async function go(to: Shot) {
    if (locked.current) return;
    const finale =
      visited.size === stops.length &&
      !finished &&
      (to.kind === "mid" || to.kind === "wide");
    // Dissolve directly to the lit facade, skipping the reverse window zoom.
    const steps: Shot[] = finale ? [mid, { kind: "night" }] : route(shot, to);
    setPreview(null);
    setMenu(false);
    setFailed(false);
    if (!steps.length && (to.kind === "wide" || to.kind === "mid"))
      steps.push(to);
    if (!steps.length) return;
    locked.current = true;
    dolly.stop();
    setBusy(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      const paths = steps.map(source);
      if (paths.includes(assets.final.image)) paths.push(lights.allLit);
      await Promise.all(paths.map(preload));
      const panel = stage.current!.querySelector(".panel");
      const mobile = matchMedia("(max-width: 768px)").matches;
      const treeMove = shot.kind === "tree" || to.kind === "tree";

      const keepSheet = mobile && (treeMove || finale || shot.kind === "night");
      if (!finale && panel && !mobile)
        await panel.animate(
          [
            { opacity: 1 },
            { opacity: 0, transform: reduced ? "none" : "translateX(40px)" },
          ],
          { duration: reduced ? 150 : 300, fill: "forwards" },
        ).finished;
      let current = shot;
      for (const step of steps) {
        if (
          current.kind === "wide" ||
          step.kind === "wide" ||
          current === step
        ) {
          await dolly.move(stage.current!, step.kind === "mid", reduced);
        } else {
          flushSync(() => {
            if (finale || keepSheet)
              setSheetTransition(finale ? "final" : "house");
            else if (mobile) setSheetTransition("room");
            setNext(step);
          });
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
        const updated = new Set(visited).add(
          to.kind === "room" ? to.pane.id : tree.id,
        );
        setVisited(updated);
        if (updated.size === stops.length) warm(assets.final.image);
      }
      setActive(null);
    } catch {
      setNext(null);
      setFailed(true);
    } finally {
      setSheetTransition(null);
      locked.current = false;
      setBusy(false);
    }
  }

  const back = () => go(shot.kind === "mid" ? wide : mid);
  useEffect(() => {
    [
      assets.facade.mid,
      lights.dark,
      lights.allLit,
      ...Object.values(lights.lit),
      assets.tree.close,
      ...panes.map((p) => p.outside),
    ].forEach(warm);
    return () => dolly.stop();
  }, [dolly]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (menu && e.key === "Escape") return setMenu(false);
      if (e.key === "Escape" && shot.kind !== "wide") void back();
      if (
        e.key === "Enter" &&
        shot.kind === "wide" &&
        e.target === document.body
      )
        void go(mid);
    };
    const wheel = (e: WheelEvent) => {
      if (!approach || e.ctrlKey || document.querySelector("dialog[open]"))
        return;
      const content = (e.target as Element).closest?.(
        ".scroll, .paper-content",
      );
      if (content && content.scrollHeight > content.clientHeight) return;
      e.preventDefault();
      if (locked.current || matchMedia("(pointer: coarse)").matches) return;
      dolly.scrub(stage.current!, e, (arrived) => {
        setPreview(null);
        setShot(arrived ? mid : wide);
        setMenu(false);
      });
    };
    window.addEventListener("keydown", key);
    window.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
    };
  });

  function highlight(index: number) {
    return {
      "data-lit": active === index,
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === "mouse") setActive(index);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (event.pointerType === "mouse") setActive(null);
      },
      onFocus: () => setActive(index),
      onBlur: () => setActive(null),
      onClick: () => setActive(index),
    };
  }
  function control(item: (typeof stops)[number], grid = false) {
    const pane = panes.find((p) => p.id === item.id);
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
  }

  const finalPanel = (hint: boolean) => (
    <Panel
      spruce={hint ? undefined : "night"}
      className={hint ? "overlay final-hint" : "overlay thanks"}
    >
      {hint && (
        <div className="celebration" role="status">
          {site.final.hint}
        </div>
      )}
      <ScrollText>
        <h2>{site.final.title}</h2>
        <p>{site.final.text}</p>
        <p>{site.final.closing}</p>
      </ScrollText>
      <button className="pill" onClick={() => go(mid)}>
        {site.ui.return}
      </button>
    </Panel>
  );

  function lighting(interactive: boolean, wideView: boolean) {
    const complete = visited.size === stops.length;
    const allLit = complete && (finished || sheetTransition === "final");
    return (
      <div className="lighting" aria-hidden={!interactive && !wideView}>
        <div className="layer dark" style={image(lights.dark)} />
        {panes.map((pane) => {
          const lit = lights.lit[pane.id as keyof typeof lights.lit];
          return (
            <div
              className="layer window-light"
              key={pane.id}
              data-on={
                visited.has(pane.id) ||
                preview === pane.id ||
                (next?.kind === "window" && next.pane.id === pane.id)
              }
            >
              {interactive && control(pane)}
              {wideView && (
                <button
                  className="preview"
                  style={box(pane.bbox)}
                  aria-label={pane.label}
                  onMouseEnter={() => setPreview(pane.id)}
                  onMouseLeave={() => setPreview(null)}
                  onFocus={() => setPreview(pane.id)}
                  onBlur={() => setPreview(null)}
                  onClick={() => go(mid)}
                />
              )}
              <div className="light layer" style={image(lit)} />
            </div>
          );
        })}
        {allLit && <div className="layer all-lit" style={haloStyle} />}
        {interactive && control(tree)}
      </div>
    );
  }

  const selected =
    "pane" in shot ? (shot.pane.id === "team" ? "room" : "mid") : shot.kind;
  return (
    <>
      <header className="masthead">
        {hasLogo ? (
          <Image
            className="brand"
            src={asset(assets.logo)}
            alt={site.brand}
            width={291}
            height={139}
            priority
          />
        ) : (
          <strong className="brand">{site.brand}</strong>
        )}
        <Video
          onOpen={() => {
            setMenu(false);
            touch.current = null;
            if (!locked.current) dolly.stop();
          }}
        />
        <button
          className="menu"
          aria-expanded={menu}
          aria-controls="navigation"
          onClick={() => setMenu(!menu)}
        >
          {site.nav.menu}
        </button>
        <Panel as="nav" id="navigation" data-open={menu}>
          {navigation.map(([label, target]) => (
            <button
              key={label}
              aria-current={selected === target.kind ? "page" : undefined}
              onClick={() => go(target)}
            >
              {label}
            </button>
          ))}
        </Panel>
      </header>
      <main
        ref={stage}
        className="stage"
        aria-busy={busy}
        data-scene={shot.kind}
        data-approach={approach}
        style={facadeStyle}
        onTouchStart={(e) => {
          const target = e.target as Element;
          const content = target.closest(".scroll, .paper-content");
          touch.current =
            target.closest(".scroll")?.scrollTop ||
            (content && content.scrollHeight > content.clientHeight)
              ? null
              : e.touches[0].clientY;
        }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dy = e.changedTouches[0].clientY - touch.current;
          if (shot.kind === "wide" && dy <= -40) void go(mid);
          else if (
            shot.kind !== "wide" &&
            dy >= 40 &&
            !(e.target as Element).closest(".scroll")?.scrollTop
          )
            void back();
          touch.current = null;
        }}
      >
        {(approach ? [wide, mid] : next ? [shot, next] : [shot]).map(
          (frame) => {
            const show = frame === shot && !next;
            const style = image(source(frame));
            const midSheet =
              frame.kind === "mid" && sheetTransition === "house";
            const showThanks = frame.kind === "night" && frame === shot;
            const split = frame.kind === "room" && frame.pane === teamRoom;
            const showRoom =
              show || !!sheetTransition || (split && frame === next);
            return (
              <div
                key={source(frame)}
                className={"frame " + frame.kind + (split ? " split" : "")}
                style={
                  frame.kind === "tree"
                    ? treeCamera
                    : frame.kind === "window"
                      ? windowCamera(frame.pane)
                      : undefined
                }
                data-side={
                  frame.kind === "room"
                    ? frame.pane.detail.panelSide
                    : undefined
                }
                inert={!show || busy}
              >
                <div className="backdrop" style={style} />
                <div
                  className="world"
                  style={
                    frame.kind === "room"
                      ? {
                          ...style,
                          backgroundPosition: split
                            ? "left var(--team-y, center)"
                            : frame.pane.detail.focusX + "% 50%",
                        }
                      : style
                  }
                >
                  {(frame.kind === "wide" || frame.kind === "mid") &&
                    lighting(
                      show && frame.kind === "mid",
                      show && frame.kind === "wide",
                    )}
                  {show && frame.kind === "wide" && (
                    <button
                      className="enter"
                      aria-label={site.house.title}
                      onClick={() => go(mid)}
                    />
                  )}
                  {frame.kind === "tree" && (
                    <div className="tree-box" style={box(treeBox)} />
                  )}
                  {frame.kind === "tree" &&
                    ornaments
                      .slice(0, partners.length)
                      .map(({ x, y, d }, i) => (
                        <button
                          key={i}
                          className="ball"
                          aria-label={partners[i].name}
                          style={{
                            left: x + "%",
                            top: y + "%",
                            width: d + "%",
                          }}
                          {...highlight(i)}
                        />
                      ))}
                </div>
                {frame.kind === "wide" && (
                  <Panel className="overlay intro" spruce="day">
                    <ScrollText>
                      <div className="eyebrow">{site.hero.eyebrow}</div>
                      <h1>{site.hero.h1}</h1>
                      <p>{site.hero.lead[0]}</p>
                    </ScrollText>
                    <button className="pill" onClick={() => go(mid)}>
                      {site.hero.button}
                    </button>
                    <small>
                      <span className="wheel">{site.hero.gesture}</span>
                      <span className="swipe">{site.hero.swipe}</span>
                    </small>
                  </Panel>
                )}
                {frame.kind === "mid" && (
                  <div
                    className="paper house-sheet"
                    data-visible={show || midSheet}
                  >
                    <SheetSpruce variant="day" />
                    <PanelDecor />
                    <div className="picker">
                      <p role="status">{site.house.hint}</p>
                      <div className="grid">
                        {stops.map((item) => control(item, true))}
                      </div>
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
                  </div>
                )}
                {((showRoom && frame.kind === "room") ||
                  (frame.kind === "tree" && (show || sheetTransition))) && (
                  <Panel as="aside" className="panel">
                    <ScrollText>
                      {frame.kind === "room" ? (
                        <Room pane={frame.pane} />
                      ) : (
                        <>
                          <div className="eyebrow">{site.nav.tree}</div>
                          <h2>{site.tree.slogan}</h2>
                          <p>{site.tree.text[0]}</p>
                          <h3>{site.tree.listTitle}</h3>
                          <div className="partners">
                            {partners.map((p, i) => (
                              <button
                                key={i}
                                data-marker={i >= ornaments.length}
                                {...highlight(i)}
                              >
                                {p.name}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </ScrollText>
                    {frame.kind === "room" && frame.pane.funds.length > 0 && (
                      <div className="fund-links">
                        {frame.pane.funds.map((fund) => (
                          <FundLink
                            key={fund.id}
                            fund={fund}
                            named={frame.pane.funds.length > 1}
                          />
                        ))}
                      </div>
                    )}
                    <div className="actions">
                      <button onClick={() => back()}>{site.ui.back}</button>
                      {frame.kind === "room" && (
                        <button
                          className="pill"
                          onClick={() => {
                            const following =
                              rooms[rooms.indexOf(frame.pane) + 1];
                            if (following)
                              void go({ kind: "room", pane: following });
                            else
                              void go(
                                visited.has(tree.id) ? mid : { kind: "tree" },
                              );
                          }}
                        >
                          {frame.pane !== teamRoom
                            ? site.ui.next
                            : visited.has(tree.id)
                              ? site.ui.nextHouse
                              : site.ui.nextTree}
                        </button>
                      )}
                    </div>
                  </Panel>
                )}
                {showThanks && finalPanel(false)}
              </div>
            );
          },
        )}
        {sheetTransition === "final" && finalPanel(true)}
        <span className="sr" aria-live="polite">
          {description(shot)}
        </span>
        {failed && (
          <Panel as="p" role="alert">
            {site.ui.error}
          </Panel>
        )}
      </main>
    </>
  );
}
