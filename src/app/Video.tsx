import { useRef, useState } from "react";
import video from "../../content/video.json";
import { asset } from "../scene/manifest";

function mediaPath(path: string) {
  return /^https?:\/\//i.test(path) ? path : asset(path.replace(/^\//, ""));
}

function embed(path: string) {
  if (!URL.canParse(path)) return;
  const url = new URL(path);
  const host = url.hostname.replace(/^(www|m)\./, "");
  const [, type, id] = url.pathname.split("/");
  if (host === "youtube.com" || host === "youtu.be") {
    const key = host === "youtu.be" ? type : url.searchParams.get("v") || id;
    if (key)
      return (
        "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(key)
      );
  }
  if (["vk.com", "vkvideo.ru", "vk.ru"].includes(host)) {
    if (type === "video_ext.php") return url.href;
    const match = type.match(/^video(-?\d+)_(\d+)/);
    if (match)
      return `https://vkvideo.ru/video_ext.php?oid=${match[1]}&id=${match[2]}`;
  }
}

const player = embed(video.src);
const poster = video.poster ? mediaPath(video.poster) : undefined;

export function Video({ onOpen }: { onOpen: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="watch"
        ref={trigger}
        aria-haspopup="dialog"
        onClick={() => {
          onOpen();
          setOpen(true);
          dialog.current!.showModal();
        }}
      >
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <path d="M4 2v12l10-6z" />
        </svg>
        {video.button}
      </button>
      <dialog
        ref={dialog}
        aria-label={video.title}
        onKeyDown={(event) => {
          if (event.key === "Tab" && !video.src) event.preventDefault();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current!.close();
        }}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus();
        }}
      >
        <button
          className="dismiss"
          aria-label="Закрыть ролик"
          onClick={() => dialog.current!.close()}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </button>
        {open &&
          (!video.src ? (
            <div
              className="soon"
              style={
                poster
                  ? {
                      backgroundImage: `linear-gradient(#0006,#0006),url("${poster}")`,
                    }
                  : undefined
              }
            >
              {video.soon}
            </div>
          ) : player ? (
            <iframe src={player} title={video.title} allowFullScreen />
          ) : (
            <video
              controls
              playsInline
              src={mediaPath(video.src)}
              poster={poster}
            />
          ))}
      </dialog>
    </>
  );
}
