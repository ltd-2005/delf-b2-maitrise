import { motion } from "motion/react";
import { Volume2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { usePack } from "../lib/content";
import { daysBetween } from "../lib/dates";
import { deal, decks } from "../lib/decks";
import { EASE, cx, sec } from "../lib/motion";
import { useOpen } from "../lib/session";
import { queue, review, type Grade } from "../lib/srs";
import { examDate, getState, put, setSetting, today } from "../lib/store";
import { useSay } from "../lib/voice";
import { Single } from "./Split";
import { Bar, Dot, Segmented } from "./ui";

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

  if (!card)
    return <Single><div className="py-14 text-center"><h3 className="display text-[24px] font-semibold">{total ? "That’s the deck for now." : "Nothing due. Nice."}</h3><p className="mx-auto mt-2 max-w-[380px] text-[14px] text-ink-2">{total ? `${good} card${good === 1 ? "" : "s"} put away. They come back just before you’d forget them.` : "New cards arrive tomorrow. Words from an exercise join the deck once you’ve done it."}</p><button type="button" className="btn btn-primary mt-5" onClick={() => open(null)}>Close</button></div></Single>;

  const when = (g: Grade) => { const n = daysBetween(today(), review(getState().cards[card.id], g, today(), examDate(), 0).due); return n <= 0 ? "soon" : n === 1 ? "1 day" : `${n} days`; };
  const front = side === "fr" ? card.fr : card.en;
  const back = side === "fr" ? card.en : card.fr;
  return (
    <Single>
      <div className="mb-5 flex items-center gap-4"><Bar value={total ? good / total : 0} label="Cards done" /><span className="num shrink-0 text-[12px] text-muted">{good} / {total}</span></div>
      <motion.div key={`${card.id}${list.length}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: sec(0.3), ease: EASE }}
        onClick={() => setFlip(true)} className={cx("card flex min-h-[280px] flex-col items-center justify-center px-6 py-10 text-center", !flip && "cursor-pointer")}>
        <div className="mb-4 flex items-center gap-1.5 text-[12px] text-muted"><Dot skill={card.skill} size={7} />{card.from}</div>
        <p lang={side} className="display max-w-[520px] text-[26px] leading-snug font-semibold text-balance">{front}</p>
        {flip && (
          <div className="rise mt-5 w-full max-w-[520px] border-t border-line pt-5">
            <p lang={side === "fr" ? "en" : "fr"} className="text-[18px] leading-snug">{back}</p>
            {card.def && <p lang="fr" className="mt-1.5 text-[14px] text-muted">{card.def}</p>}
            {say && <button type="button" aria-label="Hear it in French" className="btn btn-ghost mt-3" onClick={(e) => { e.stopPropagation(); say(card.fr.replace(/\s*\/.*$/, "").replace(/…/g, "")); }}><Volume2 size={15} />Hear it</button>}
          </div>
        )}
      </motion.div>
      {flip ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {KEYS.map((g, i) => <button key={g} type="button" onClick={() => grade(g)} className={cx("press rounded-lg border border-line-strong px-1 py-2.5 text-center hover:bg-hover", g === "again" && "text-pen")}><div className="text-[14px] font-medium">{["Again", "Hard", "Good", "Easy"][i]}</div><div className="num text-[11.5px] text-muted">{when(g)}</div></button>)}
        </div>
      ) : <button type="button" className="btn btn-primary mt-4 w-full justify-center" onClick={() => setFlip(true)}>Show the answer</button>}
      <div className="mt-6 flex justify-center"><Segmented label="Card front" value={side} onChange={(v) => { setSide(v); setFlip(false); }} options={[{ value: "fr", label: "French first" }, { value: "en", label: "English first" }]} /></div>
      <p className="mt-2 text-center text-[12px] text-muted">English first is harder, and it is what writing and speaking need.</p>
    </Single>
  );
}
