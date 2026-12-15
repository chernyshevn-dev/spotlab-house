"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useReducer,
  useMemo,
  type CSSProperties,
  type ReactNode,
} from "react";
import { site } from "../content/site";
import { funds } from "../content/funds";
import { video } from "../content/video";
import type { Video } from "../content/types";
import type { manifest } from "../scene/manifest";
import { createEngine } from "../scene/engine";
import { FundLink } from "./FundLink";

export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <span className="brand">{site.brand.text}</span>
      <button
        className="menu"
        aria-expanded={open}
        aria-controls="nav"
        onClick={() => setOpen(!open)}
      >
        {site.menu.text} {open ? "×" : "☰"}
      </button>
      <nav id="nav" className={open ? "expanded" : ""}>
        {(["about", "funds", "team", "partners"] as const).map((key) => (
          <a key={key} href={"#" + key} onClick={() => setOpen(false)}>
            {site[key].text}
          </a>
        ))}
      </nav>
    </header>
  );
}
function Snow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function pause() {
      ref.current?.classList.toggle("paused", document.hidden);
    }
    pause();
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  return (
    <div ref={ref} className="snow" aria-hidden>
      {Array.from({ length: 54 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDuration: 6 + (i % 7) + "s",
            animationDelay: -i * 1.7 + "s",
            width: 2 + (i % 4),
          }}
        />
      ))}
    </div>
  );
}
function Dialog({
  close,
  title,
  children,
  style,
}: {
  close: () => void;
  title: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const y = window.scrollY;
    const body = document.body;
    const previous = body.style.cssText;
    body.style.cssText += ";position:fixed;inset:0 0 auto;top:" + -y + "px";
    dialog.showModal();
    return () => {
      dialog.close();
      body.style.cssText = previous;
      window.scrollTo(0, y);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      style={style}
      aria-modal="true"
      aria-labelledby="room-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const items =
          e.currentTarget.querySelectorAll<HTMLElement>("button,a,video");
        const first = items[0],
          last = items[items.length - 1];
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }}
    >
      <button onClick={close}>{site.back.text}</button>
      <h2 id="room-title">{title}</h2>
      {children}
    </dialog>
  );
}
type Scene = typeof manifest;
function FacadeVideoButton({
  position,
  play,
}: {
  position: Scene["videoButton"];
  play: () => void;
}) {
  return (
    <button
      className="play"
      style={{ left: position.x + "%", top: position.y + "%" }}
      onClick={play}
    >
      <span>▶</span>
      {site.play.text}
    </button>
  );
}
function VideoDialog({ clip, close }: { clip: Video; close: () => void }) {
  return (
    <Dialog title={clip.title} close={close}>
      <video controls poster={clip.poster}>
        {clip.src.map((src) => (
          <source key={src} src={src} />
        ))}
      </video>
    </Dialog>
  );
}
function layer(src: string) {
  return { backgroundImage: "url(" + src + ")" };
}
export function HouseScene({ scene }: { scene: Scene }) {
  const { windows, sky } = scene;
  const engine = useMemo(
    () =>
      createEngine({
        windowIds: windows.map((w) => w.id),
        finaleIds: windows
          .filter((w) => w.countsForFinale !== false)
          .map((w) => w.id),
        skySteps: sky.length,
      }),
    [windows, sky],
  );
  const [state, dispatch] = useReducer(engine.reduce, engine.initial);
  const house = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const room = windows.find((w) => w.id === state.openRoom);
  const final = state.phase === "finale" || state.finalePlayed;
  useEffect(() => {
    if (state.phase !== "finale") return;
    const timer = setTimeout(
      () => dispatch({ type: "FINALE_END" }),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 3000,
    );
    return () => clearTimeout(timer);
  }, [state.phase]);
  useEffect(() => {
    if (!room && !state.videoOpen)
      opener.current?.focus({ preventScroll: true });
  }, [room, state.videoOpen]);
  function start() {
    house.current?.scrollIntoView({ block: "nearest" });
    house.current
      ?.querySelector<HTMLButtonElement>(".pane")
      ?.focus({ preventScroll: true });
  }
  return (
    <div className="hero">
      <div className="copy">
        <span className="badge">{site.eyebrow.text}</span>
        <h1 aria-live="polite">{(final ? site.finale : site.title).text}</h1>
        <p>{(final ? site.message : site.offer).text}</p>
        <div className="actions">
          <button className="start" onClick={start}>
            {site.start.text}
          </button>
          <div className="counter" aria-live="polite">
            {site.counter.text
              .replace("{lit}", String(state.litCount))
              .replace("{total}", String(state.total))}
            <div>
              {windows.map((w, i) => (
                <i key={w.id} className={i < state.litCount ? "lit" : ""} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div
        className="house"
        ref={house}
        style={
          {
            aspectRatio: scene.size.width + "/" + scene.size.height,
            "--sky-step": state.skyStep,
          } as CSSProperties
        }
      >
        {sky.map((s, i) => (
          <div
            key={i}
            className="sky"
            style={{ background: s.background, "--index": i } as CSSProperties}
          />
        ))}
        <div className="layer" style={layer(scene.facade.src)} />
        <div className="layer" style={layer(scene.lights.src)} />
        <div className="fir" style={layer(scene.tree.src)} />
        {windows.map(({ id, bbox: b, label, off, on }) => (
          <button
            key={id}
            className="pane"
            aria-label={site.window.text.replace("{label}", label)}
            aria-pressed={state.lit.includes(id)}
            style={{
              left: b.x + "%",
              top: b.y + "%",
              width: b.width + "%",
              height: b.height + "%",
              ...layer(off.src),
            }}
            onPointerEnter={() => dispatch({ type: "HOVER", id })}
            onClick={(e) => {
              opener.current = e.currentTarget;
              dispatch({ type: "LIGHT", id });
            }}
          >
            <i style={layer(on.src)} />
            <span>{label}</span>
          </button>
        ))}
        {video && (
          <FacadeVideoButton
            position={scene.videoButton}
            play={() => {
              opener.current = house.current?.querySelector(".play") ?? null;
              dispatch({ type: "OPEN_VIDEO" });
            }}
          />
        )}
        <Snow />
      </div>
      {room && (
        <Dialog
          close={() => dispatch({ type: "CLOSE_ROOM" })}
          title={room.label}
          style={
            {
              "--desktop": "url(" + room.room.desktop + ")",
              "--mobile": "url(" + room.room.mobile + ")",
            } as CSSProperties
          }
        >
          {room.fundIds.map((id) => {
            const fund = funds.find((f) => f.id === id)!;
            return (
              <div key={id}>
                <h3>{fund.name}</h3>
                <FundLink fund={fund} />
              </div>
            );
          })}
        </Dialog>
      )}
      {video && state.videoOpen && (
        <VideoDialog
          clip={video}
          close={() => dispatch({ type: "CLOSE_VIDEO" })}
        />
      )}
    </div>
  );
}
