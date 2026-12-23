import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { partners } from "../../content/partners.json";
import { asset, guestbook } from "../scene/manifest";
import { groupAlphabet, paginate, tabs, type Category } from "../scene/guestbook";
import { Arrow } from "./Arrow";
import "../styles/guestbook.css";

const small = "(width < 768px)";
function subscribe(update: () => void) {
  const media = matchMedia(small);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function Guestbook({ back }: { back: () => void }) {
  const mobile = useSyncExternalStore(subscribe, () => matchMedia(small).matches, () => false);
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const letters = useRef<HTMLDivElement>(null);
  const touch = useRef<React.Touch | null>(null);
  const { pages, alphabet } = useMemo(() => paginate(category, query, mobile), [category, query, mobile]);
  const last = Math.max(0, pages.length - 1);
  const current = Math.min(index, last);
  const columns = pages[current] ?? [];
  const first = columns[0]?.[0].letter;
  const end = columns.at(-1)?.at(-1)?.letter;
  useEffect(() => {
    if (!mobile) return;
    const row = letters.current;
    const active = row?.querySelector<HTMLButtonElement>("[aria-pressed=true]");
    if (row && active) {
      row.scrollLeft = active.offsetLeft - (row.clientWidth - active.clientWidth) / 2;
    }
  }, [mobile, first, selected, alphabet]);

  function turn(page: number, letter = "") {
    setIndex(page);
    setSelected(letter);
  }
  function search(text: string) {
    setQuery(text);
    turn(0);
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || document.querySelector("dialog[open], nav[data-open=true], .tree[inert]")) return;
      if (event.key === "ArrowRight" && current < last) turn(current + 1);
      if (event.key === "ArrowLeft" && current) turn(current - 1);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [current, last]);

  const home = <button className="book-home" onClick={back}><Arrow direction="left"/>К дому</button>;
  const controls = <>
    {!mobile && <div className="book-run">✦ ГОСТЕВАЯ КНИГА · 2026 ✦</div>}
    <h2>Гостевая книга 2026</h2>
    {!mobile && <p>Компании и агентства, с которыми мы делали проекты в этом году</p>}
    <div className="book-tabs">
      {tabs.map(([id, title]) => <button key={id} aria-pressed={category === id}
        onClick={() => { setCategory(id); turn(0); }}>
        {title} ({partners.filter(p => id === "all" || p.category === id).length})
      </button>)}
    </div>
    <div className="book-search">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="8" r="6"/><path d="M12 12l6 6"/></svg>
      <input aria-label="Найти компанию" placeholder="Найти компанию…" value={query} onChange={e => search(e.target.value)}/>
      {query && <button aria-label="Очистить поиск" onClick={() => search("")}>×</button>}
    </div>
    <div ref={letters} className="book-letters">
      {groupAlphabet(alphabet).map(({ label, letters }) =>
        <div className="book-letter-group" role="group" aria-label={label} key={label}>
          {letters.map(([letter, page]) => <button key={letter}
            aria-pressed={(selected || first) === letter} onClick={() => turn(page, letter)}>{letter}</button>)}
        </div>
      )}
    </div>
  </>;
  const results = <>
    {!mobile && <div className="book-run">{first}{first !== end && " – " + end}</div>}
    <div className="book-results" key={current}>
      {!columns.length && <p>Такого имени в книге нет</p>}
      {columns.map((groups, i) => <div key={i}>
        {groups.map(({letter, names}) => <section key={letter}>
          <h3>{letter}</h3>
          {names.map(name => <div key={name}>{query.trim() ? <mark>{name}</mark> : name}</div>)}
        </section>)}
      </div>)}
    </div>
    <div className="book-pager">
      <button disabled={!current} onClick={() => turn(current - 1)}><Arrow direction="left"/>Назад</button>
      <span aria-live="polite">Стр. {current + 1} из {last + 1}</span>
      <button disabled={current === last} onClick={() => turn(current + 1)}>Вперёд<Arrow direction="right"/></button>
    </div>
  </>;
  return <div className="guestbook"
    onTouchStart={e => {
      if ((e.target as Element).closest("input,.book-letters")) {
        e.stopPropagation();
        touch.current = null;
      } else {
        touch.current = e.touches[0];
      }
    }}
    onTouchEnd={e => {
      const start = touch.current;
      if (!start) {
        e.stopPropagation();
        return;
      }
      const {clientX, clientY} = e.changedTouches[0];
      const dx = clientX - start.clientX;
      if (Math.abs(dx) > Math.max(36, Math.abs(clientY - start.clientY))) {
        e.stopPropagation();
        turn(Math.max(0, Math.min(last, current + (dx < 0 ? 1 : -1))));
      }
    }}>
    <Image fill loading="eager" alt="" src={asset(mobile ? guestbook.mobile : guestbook.desktop)}/>
    <div className="book-lights" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i}/>)}</div>
    <div className="book-page">
      {controls}
      {mobile ? <>{results}{home}</> : <footer><em>С теплом, команда SPOT LAB</em>{home}</footer>}
    </div>
    {!mobile && <div className="book-page book-right">{results}</div>}
  </div>;
}
