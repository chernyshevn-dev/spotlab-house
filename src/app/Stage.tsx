"use client";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Guestbook } from "./Guestbook";
import { Arrow } from "./Arrow";
import { Snow } from "./Snow";
import video from "../../content/video.json";
import { Video } from "./Video";
import { Dolly } from "../scene/dolly";
import { flushSync } from "react-dom";
import Image from "next/image";
import assets from "../../content/assets.json";
import site from "../../content/site.json";
import team from "../../content/team.json";
import windowsData from "../../content/windows.json";
import {
  asset,
  box,
  charityRooms,
  image,
  litCount,
  panes,
  type Pane,
} from "../scene/manifest";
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
    content.forEach((el) => observer.observe(el));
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
  return assets.paperDecor ? (
    <span
      aria-hidden="true"
      className="paper-decor"
      style={
        {
          "--decor": image(assets.paperDecor).backgroundImage,
          "--mobile-decor": image(assets.paperDecorMobile || assets.paperDecor)
            .backgroundImage,
        } as CSSProperties
      }
    />
  ) : null;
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
  const Content = Tag === "p" ? "span" : "div";
  return (
    <Tag {...props} className={"paper " + className}>
      {spruce && <SheetSpruce variant={spruce} />}
      {(spruce || Tag === "aside") && <PanelDecor />}
      <Content className="paper-content">
        {children}
      </Content>
    </Tag>
  );
}

const facadeStyle = {
  "--sky-day": image(assets.portrait.sky).backgroundImage,
  "--sky-night": image(assets.portrait.nightSky).backgroundImage,
  "--street": image(assets.portrait.street).backgroundImage,
  "--facade": image(assets.facade.mid).backgroundImage,
  "--crop-x": midInWide.x + "%",
  "--crop-y": midInWide.y + "%",
  "--crop-w": midInWide.w / 100,
  "--crop-h": midInWide.h / 100,
  "--focus-x": parseFloat(wideFocus.objectPosition) / 100,
} as CSSProperties;
const { tree } = windowsData;
const teamRoom = panes.find((p) => p.id === "team")!;
const rooms = [...charityRooms, teamRoom];
const mobileFocus: Record<string, number> = {
  elderly: 7,
  kids: 84,
  special: 88,
  animals: 0,
  team: 0,
};

function warm(path: string) {
  void preload(path).catch(() => {});
}


function FundLink({ fund }: { fund: Pane["funds"][number] }) {
  return (
    <a
      className="pill"
      href={fund.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {site.ui.help}
      <Arrow direction="upRight" />
    </a>
  );
}

function ScrollText({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.scrollTop = 0;
    const update = () => {
      el.toggleAttribute(
        "data-more",
        el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      );
    };
    update();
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

function Room({ pane, children }: { pane: Pane; children?: ReactNode }) {
  return (
    <>
      <h2>{pane.detail.slogan}</h2>
      {children}
      {pane.funds.map((fund) => (
        <article key={fund.id}>
          <h3>
            {fund.name}
            {fund.logo && (
              <Image
                className="logo"
                src={asset(
                  assets.logos[fund.logo as keyof typeof assets.logos],
                )}
                width={44}
                height={44}
                alt=""
              />
            )}
          </h3>
          <p>{fund.about}</p>
          <FundLink fund={fund} />
        </article>
      ))}
      {pane.id === "team" && (
        <>
          {pane.detail.text?.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <strong>{pane.detail.signature}</strong>
          <Image
            className="group-photo"
            src={asset(team.group.photo)}
            alt={team.group.alt}
            width={1600}
            height={1067}
            loading="eager"
          />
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
// Both views share the same glass edges in MID pixels.
const glass = [
  "M396 253 C396 186 508 186 508 253 V339 H396 Z",
  "M634 251 C634 182 748 182 748 251 V339 H634 Z",
  "M877 251 C877 182 995 182 995 251 V339 H877 Z",
  "M397 398 H507 V532 H397 Z",
  "M880 398 H996 V528 H880 Z",
].join(" ");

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
  const [playing, setPlaying] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [invited, setInvited] = useState(true);
  function openVideo(event: React.MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget;
    setMenu(false);
    touch.current = null;
    if (!locked.current) dolly.stop();
    setPlaying(true);
  }
  const [menu, setMenu] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dolly] = useState(() => new Dolly());
  const [visited, setVisited] = useState(() => new Set<string>());
  const count = litCount(visited);
  const complete = count === charityRooms.length;
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const approach = !next && (shot.kind === "wide" || shot.kind === "mid");

  const focusPending = useRef(false);
  useLayoutEffect(() => {
    if (!busy && focusPending.current) {
      focusPending.current = false;
      stage.current
        ?.querySelector<HTMLButtonElement>(".choice")
        ?.focus({ preventScroll: true });
    }
  }, [busy]);

  async function go(to: Shot, focusRail = false) {
    if (locked.current) return;
    const finale = complete && !finished && to.kind === "mid";
    const steps: Shot[] = finale ? [mid, { kind: "night" }] : route(shot, to);
    setPreview(to.kind === "room" ? to.pane.id : null);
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
      if (to.kind === "room")
        paths.push(lights.lit[to.pane.id as keyof typeof lights.lit]);
      const timer = setTimeout(() => setLoading(true), 120);
      try {
        await Promise.all(paths.map(preload));
      } finally {
        clearTimeout(timer);
        setLoading(false);
      }
      let current = shot;
      for (const step of steps) {
        if (
          (current.kind === "wide" && step.kind !== "tree") ||
          step.kind === "wide" ||
          current === step
        ) {
          await dolly.move(stage.current!, step.kind === "mid", reduced);
        } else {
          flushSync(() => {
            setNext(step);
          });
          await transition(stage.current!, current, step, reduced);
        }
        flushSync(() => {
          setShot(step);
          setNext(null);
        });
        current = step;
        // Direct entry skips the facade zoom. Return to the windows at its endpoint.
        if (step.kind === "tree") await dolly.move(stage.current!, true, true);
      }
      if (current.kind === "night") setFinished(true);
      if (!finale && (to.kind === "room" || to.kind === "tree")) {
        const updated = new Set(visited).add(
          to.kind === "room" ? to.pane.id : tree.id,
        );
        setVisited(updated);
        if (litCount(updated) === charityRooms.length) warm(assets.final.image);
      }
    } catch {
      setNext(null);
      setFailed(true);
    } finally {
      setPreview(null);
      focusPending.current = focusRail;
      locked.current = false;
      setBusy(false);
    }
  }

  const back = () => go(shot.kind === "mid" ? wide : mid);
  useEffect(() => {
    [
      assets.facade.mid,
      lights.allLit,
      ...Object.values(lights.lit),
      assets.final.image,
    ].forEach(warm);
    if (matchMedia("(max-width: 768px) and (orientation: portrait)").matches)
      warm(assets.portrait.nightSky);
    const timer = setTimeout(() => warm(source({ kind: "tree" })), 700);
    return () => {
      clearTimeout(timer);
      dolly.stop();
    };
  }, [dolly]);
  useEffect(() => {
    if (shot.kind === "mid") panes.forEach((p) => warm(p.inside));
  }, [shot]);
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
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (e.deltaY > 0 && shot.kind === "wide") void go(mid);
        if (e.deltaY < 0 && shot.kind === "mid") void go(wide);
        return;
      }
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

  function control(item: Pane | typeof tree, grid = false) {
    const pane = panes.find((p) => p.id === item.id);
    const load = () => {
      setPreview(item.id);
      if (pane) warm(pane.inside);
    };
    return (
      <button
        key={item.id}
        data-visited={visited.has(item.id)}
        className={grid ? "choice" : "hotspot"}
        style={grid ? undefined : box(item.bbox)}
        aria-label={item.label}
        onMouseLeave={() => setPreview(null)}
        onBlur={() => setPreview(null)}
        onMouseEnter={load}
        onFocus={load}
        onClick={() => go(pane ? { kind: "room", pane } : { kind: "tree" })}
      >
        <span>{item.label}</span>
        {grid && pane && (
          <small>
            {pane.funds.map((f) => f.name).join(" · ") || "Наша команда"}
          </small>
        )}
      </button>
    );
  }

  function watchButton(label = video.button) {
    return (
      <button className="watch" aria-haspopup="dialog" onClick={openVideo}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
          <circle cx="11" cy="11" r="11" fill="#E8C170" />
          <path d="M9 6.5v9l7-4.5z" fill="#641624" />
        </svg>
        <span>{label}</span>
        <span className="compact">Ролик</span>
      </button>
    );
  }

  const finalPanel = (
    <Panel spruce="night" className="overlay thanks">
      <h1>{site.final.title}</h1>
      {invited ? (
        <div className="invitation">
          <button
            className="close-invite"
            aria-label="Закрыть приглашение"
            onClick={() => setInvited(false)}
          >
            ×
          </button>
          <p>{site.final.invitation}</p>
        </div>
      ) : (
        <>
          <p>{site.final.text}</p>
          <p>{site.final.closing}</p>
        </>
      )}
      <div className="final-actions">
        {invited && watchButton()}
        <button className="pill" onClick={() => go(mid)}>
          {site.ui.return}
          <Arrow direction="right" />
        </button>
      </div>
    </Panel>
  );

  function lighting(interactive: boolean, wideView: boolean) {
    const allLit = !wideView && complete;
    return (
      <div className="lighting" aria-hidden={!interactive}>
        {panes.map((pane) => {
          const lit = lights.lit[pane.id as keyof typeof lights.lit];
          return (
            <div
              className="layer window-light"
              key={pane.id}
              data-on={
                preview === pane.id ||
                (!wideView &&
                  (visited.has(pane.id) ||
                    (next?.kind === "room" && next.pane.id === pane.id)))
              }
            >
              {interactive && !wideView && control(pane)}
              {wideView && interactive && (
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
        {interactive && !wideView && control(tree)}
      </div>
    );
  }

  const selected =
    "pane" in shot ? (shot.pane.id === "team" ? "room" : "mid") : shot.kind;
  return (
    <>
      <header className="masthead">
        <button className="home-logo" aria-label="Дом" disabled={busy} onClick={() => go(mid)}>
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
        </button>
        {watchButton()}
        {playing && (
          <Video
            onClose={() => {
              setPlaying(false);
              trigger.current?.focus({ preventScroll: true });
            }}
          />
        )}
        <button
          className="menu"
          aria-label={site.nav.menu}
          aria-expanded={menu}
          aria-controls="navigation"
          disabled={busy}
          onClick={() => setMenu(!menu)}
        >
          <span>{site.nav.menu}</span>
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              d={menu ? "M4 4L20 20M4 20L20 4" : "M0 6H24M0 12H17M0 18H24"}
            />
          </svg>
        </button>
        <Panel as="nav" id="navigation" data-open={menu}>
          {navigation.map(([label, target]) => (
            <button
              key={label}
              disabled={busy}
              aria-current={selected === target.kind ? "page" : undefined}
              onClick={() => go(target, target.kind === "mid")}
            >
              {label}
            </button>
          ))}
        </Panel>
      </header>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <defs>
          <clipPath id="window-glass" clipPathUnits="objectBoundingBox">
            <path
              d={glass}
              transform={`scale(${1 / assets.facade.width} ${1 / assets.facade.height})`}
            />
          </clipPath>
        </defs>
      </svg>
      <main
        ref={stage}
        className="stage"
        aria-busy={busy}
        data-loading={loading}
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
            const showThanks = frame.kind === "night";
            const split = frame.kind === "room" && frame.pane === teamRoom;
            if (frame.kind === "tree") return (
              <div key="tree" className="frame tree" inert={!show || busy}>
                <Guestbook back={back} />
              </div>
            );
            return (
              <div
                key={source(frame)}
                className={"frame " + frame.kind + (split ? " split" : "")}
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
                          ...({
                            "--mobile-x": mobileFocus[frame.pane.id] + "%",
                          } as CSSProperties),
                          backgroundPosition: split
                            ? "left var(--team-y, center)"
                            : frame.pane.detail.focusX + "% var(--room-y,50%)",
                        }
                      : style
                  }
                >
                  {(frame.kind === "wide" || frame.kind === "mid") &&
                    lighting(show, frame.kind === "wide")}
                  {show && frame.kind === "wide" && (
                    <button
                      className="enter"
                      aria-label={site.house.title}
                      onClick={() => go(mid)}
                    />
                  )}
                </div>
                {frame.kind === "wide" && (
                  <Panel className="overlay intro" spruce="day">
                    <div className="eyebrow">{site.hero.eyebrow}</div>
                    <h1>{site.hero.h1}</h1>
                    <p>{site.hero.lead[0]}</p>
                    <div className="hero-actions">
                      <button className="pill" onClick={() => go(mid)}>
                        {site.hero.button}
                        <Arrow direction="right" />
                      </button>
                      {watchButton()}
                    </div>
                    <small>
                      <span className="wheel">{site.hero.gesture}</span>
                      <span className="swipe">{site.hero.swipe}</span>
                    </small>
                  </Panel>
                )}
                {frame.kind === "mid" && (
                  <div className="paper house-sheet">
                    <SheetSpruce variant="day" />
                    <div className="picker">
                      <div className="grid">
                        {rooms.map((item) => control(item, true))}
                      </div>
                    </div>
                    <div className="progress" role="status">
                      Зажжено {count} из {charityRooms.length}
                    </div>
                    <button className="secondary back" onClick={() => back()}>
                      <Arrow direction="left" />
                      {site.ui.start}
                    </button>
                  </div>
                )}
                {frame.kind === "room" && (
                  <Panel as="aside" className="panel">
                    <ScrollText>
                      <Room pane={frame.pane}>
                        {frame.pane === teamRoom &&
                          watchButton("Смотреть новогодний ролик")}
                      </Room>
                    </ScrollText>
                    <div className="actions">
                      <button className="secondary" onClick={() => back()}>
                        <Arrow direction="left" />
                        {site.ui.back}
                      </button>
                      {(finished || !complete || frame.pane === teamRoom) &&
                        !(frame.pane === teamRoom && visited.has(tree.id)) && (
                          <button
                            className="pill"
                            onClick={() => {
                              const following =
                                rooms[rooms.indexOf(frame.pane) + 1];
                              if (following)
                                void go({ kind: "room", pane: following });
                              else void go({ kind: "tree" });
                            }}
                          >
                            {frame.pane !== teamRoom
                              ? site.ui.next
                              : site.ui.nextTree}
                            <Arrow direction="right" />
                          </button>
                        )}
                    </div>
                  </Panel>
                )}
                {showThanks && finalPanel}
              </div>
            );
          },
        )}

        <span className="sr" aria-live="polite">
          {description(shot)}
        </span>
        {loading && (
          <span className="loading" role="status">
            Загружаем…
          </span>
        )}
        {failed && (
          <Panel as="p" role="alert">
            {site.ui.error}
          </Panel>
        )}
        {(approach || shot.kind === "night" || shot.kind === "mid") && <Snow />}
      </main>
    </>
  );
}
