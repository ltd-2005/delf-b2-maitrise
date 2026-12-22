import { useEffect, useMemo, useState } from "react";
import { usePack } from "../lib/content";
import { daysBetween } from "../lib/dates";
import { deal, decks } from "../lib/decks";
import { useOpen } from "../lib/session";
import { queue, review, type Grade } from "../lib/srs";
import { examDate, getState, put, setSetting, today } from "../lib/store";
import { useSay } from "../lib/voice";
import { Stage } from "./Stage";
import { Meter, Segmented } from "./ui";

const KEYS: Grade[] = ["again", "hard", "good", "easy"];

export function newToday() { const v = String(getState().settings.fresh?.v ?? ""); const [d, n] = v.split("|"); return d === today() ? +n : 0; }

export function CardsSession({ deck }: { deck?: string }) {
  const pack = usePack();
  const open = useOpen();
  const say = useSay();
  const flashes = useMemo(() => { const l = decks(pack, getState().units); return deck ? l.find((d) => d.id === deck)?.cards ?? [] : deal(l); }, [pack, deck]);
  const byId = useMemo(() => new Map(flashes.map((f) => [f.id, f])), [flashes]);
  const [list, setList] = useState<string[]>(() => {
    const ids = flashes.map((f) => f.id);
    const q = queue(ids, getState().cards, today(), deck ? 0 : newToday(), deck ? 99 : undefined);
    // Opening a deck you already know should still give you something to do.
    return deck && !q.length ? ids : q;
  });
  const [total] = useState(list.length);
  const [side, setSide] = useState<"fr" | "en">("fr");
  const [flip, setFlip] = useState(false);
  const [good, setGood] = useState(0);
  const id = list[0];
  const card = id ? byId.get(id) : undefined;

  const grade = (g: Grade) => {
    if (!id || !flip) return;
    const s = getState();
    const isNew = !s.cards[id];
    put("cards", id, review(s.cards[id], g, today(), examDate(), Date.now()));
    if (isNew) setSetting("fresh", `${today()}|${newToday() + 1}`);
    setFlip(false);
    setList((l) => (g === "again" ? [...l.slice(1, 4), l[0], ...l.slice(4)] : l.slice(1)));
    if (g !== "again") setGood((n) => n + 1);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as Element)?.closest?.("input,textarea,select")) return;
      if (e.key === " " || e.key === "Enter") { if ((e.target as Element)?.closest?.("button") && e.key === "Enter") return; e.preventDefault(); if (!flip) setFlip(true); }
      const k = +e.key;
      if (flip && k >= 1 && k <= 4) grade(KEYS[k - 1]);
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  const title = deck ? decks(pack, getState().units).find((d) => d.id === deck)?.title ?? "Cards" : "Cards";
  if (!card)
    return <Stage title={title} right={<div className="py-16 text-center"><h2 className="h1">{total ? "That’s all for now." : "Nothing due."}</h2><p className="lede mx-auto">{total ? `${good} card${good === 1 ? "" : "s"} put away. They come back just before you’d forget them.` : "New cards arrive tomorrow. Words from an exercise join the deck once you’ve done it."}</p><button type="button" className="btn btn-main mt-7" onClick={() => open(null)}>Back to the flashcards</button></div>} />;

  const when = (g: Grade) => { const n = daysBetween(today(), review(getState().cards[card.id], g, today(), examDate(), 0).due); return n <= 0 ? "soon" : n === 1 ? "1 day" : `${n} days`; };
  const front = side === "fr" ? card.fr : card.en;
  const back = side === "fr" ? card.en : card.fr;
  const body = (
    <>
      <div className="mb-6 flex items-center gap-4"><Meter value={total ? good / total : 0} label="Cards done" className="flex-1" /><span className="tnum meta shrink-0 font-bold">{good} of {total}</span></div>
      <div key={`${card.id}${list.length}`} className="panel rise flex min-h-[320px] flex-col items-center justify-center px-6 py-10 text-center">
        <p className="meta mb-5">{card.from}</p>
        <p lang={side} className="max-w-[24ch] text-[clamp(1.5rem,1.2rem+1.6vw,2.2rem)] leading-tight font-extrabold tracking-tight text-balance">{front}</p>
        {flip && (
          <div className="rise mt-7 w-full max-w-[520px] border-t-[1.5px] border-ink pt-6">
            <p lang={side === "fr" ? "en" : "fr"} className="text-[1.25rem] leading-snug font-semibold">{back}</p>
            {card.def && <p lang="fr" className="mt-2 text-ink-2">{card.def}</p>}
            {say && <button type="button" className="btn-small mt-5" onClick={() => say(card.fr.replace(/\s*\/.*$/, "").replace(/…/g, ""))}>Hear it in French</button>}
          </div>
        )}
      </div>
      {flip ? (
        <div className="mt-4 grid grid-cols-4 gap-2">{KEYS.map((g, i) => <button key={g} type="button" onClick={() => grade(g)} className="btn !flex-col !gap-0 !px-1"><span>{["Again", "Hard", "Good", "Easy"][i]}</span><span className="tnum text-[.8rem] font-medium opacity-75">{when(g)}</span></button>)}</div>
      ) : <button type="button" className="btn btn-main mt-4 w-full" onClick={() => setFlip(true)}>Show the answer</button>}
      <div className="mt-9 flex flex-col items-center gap-2 text-center"><Segmented label="Card front" value={side} onChange={(v) => { setSide(v); setFlip(false); }} options={[{ value: "fr", label: "French first" }, { value: "en", label: "English first" }]} /><p className="meta">English first is harder, and it is what writing and speaking need.</p></div>
    </>
  );
  return <Stage title={title} right={body} />;
}
