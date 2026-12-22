import { useMemo, useState, type ReactNode } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { scrollIn } from "../lib/scroll-in";
import { earned, maxPoints } from "../lib/score";
import type { Unit } from "../lib/types";
import { FrenchText, Proof } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { LETTERS, num } from "./Questions";
import { Check, Cross, Explain, Fold, Segmented } from "./ui";

export const Glossary = ({ gloss }: { gloss: Unit["gloss"] }) => (
  <dl className="divide-y divide-line">{gloss.map(([fr, def, en]) => <div key={fr} className="py-2.5"><dt lang="fr" className="font-bold">{fr} <span lang="en" className="font-medium text-muted">{en}</span></dt><dd lang="fr" className="text-[.95rem] text-ink-2">{def}</dd></div>)}</dl>
);

export interface Part { u: Unit; a: (number | null)[]; name?: string }
type Show = "all" | "bad" | "ok";

/** After an exercise: the score, every question in one row, then each answer with its proof and its explanation. */
export function Results({ parts, score, of, headline, text, facts, actions }: { parts: Part[]; score: number; of: number; headline: string; text: string; facts: [string, string][]; actions: ReactNode }) {
  const wrong = parts.reduce((n, p) => n + p.u.q.filter((q, i) => p.a[i] !== q.a).length, 0);
  const [show, setShow] = useState<Show>("all");
  const jump = (id: string) => { setShow("all"); requestAnimationFrame(() => { const el = document.getElementById(id); if (el) scrollIn(el, 0.14); }); };
  return (
    <>
      <div className="grid items-center gap-x-14 gap-y-6 border-b-[1.5px] border-ink pb-9 md:grid-cols-[auto_minmax(0,1fr)]">
        <div><div className="tnum text-[clamp(4.6rem,3rem+7vw,8rem)] leading-[.9] font-extrabold tracking-[-.05em]">{num(score)}</div><p className="meta mt-3 font-bold">out of {num(of)}</p></div>
        <div>
          <h1 className="h1 !text-[clamp(1.6rem,1.2rem+1.4vw,2.2rem)]">{headline}</h1>
          <p className="lede">{text}</p>
          <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-1">{facts.map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-muted">{k}</dt><dd className="tnum font-bold">{v}</dd></div>)}</dl>
          <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
        </div>
      </div>
      <div className="mt-6">
        {parts.map((p) => (
          <div key={p.u.id} className="grid items-center gap-x-6 gap-y-3 py-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="min-w-0"><p className="font-bold">{p.u.en}</p><p lang="fr" className="meta">{p.name ? `${p.name} · ` : ""}{p.u.title}</p></div>
            {parts.length > 1 && <p className="tnum font-bold">{num(earned(p.u.q, p.a))}<span className="meta"> / {num(maxPoints(p.u.q))}</span></p>}
            <div className="flex flex-wrap gap-1.5">{p.u.q.map((q, i) => <button key={i} type="button" className="bub" data-s={p.a[i] === null ? "skip" : p.a[i] === q.a ? "ok" : "bad"} aria-label={`Question ${i + 1}, ${p.a[i] === null ? "not answered" : p.a[i] === q.a ? "right" : "wrong"}`} onClick={() => jump(`r-${p.u.id}-${i}`)}>{i + 1}</button>)}</div>
          </div>
        ))}
      </div>
      <div className="mt-10 mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="h2">Review</h2>
        <Segmented<Show> label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "bad", label: `Mistakes ${wrong}` }, { value: "ok", label: "Correct" }]} />
      </div>
      {parts.map((p) => <PartReview key={p.u.id} p={p} show={show} many={parts.length > 1} />)}
    </>
  );
}

function PartReview({ p: { u, a, name }, show, many }: { p: Part; show: Show; many: boolean }) {
  const pack = usePack();
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(u.track);
  const paras = u.p ?? track?.p ?? [];
  const clues = useMemo(() => { const m: Record<number, number[]> = {}; u.q.forEach((q, i) => q.ev.forEach((e) => (m[e] ??= []).push(i + 1))); return m; }, [u]);
  const list = u.q.map((q, i) => ({ q, i })).filter(({ q, i }) => show === "all" || (a[i] === q.a) === (show === "ok"));
  return (
    <section className="mb-10">
      {many && <h3 className="mb-3 text-[1.15rem] font-extrabold tracking-tight">{name && <span className="text-muted">{name} </span>}{u.en}</h3>}
      <Fold title={track ? "Recording and transcript" : "The text"} note="clues are highlighted and numbered">
        {track && <div className="mb-5"><PlayerBar p={p} times={track.t} /></div>}
        <FrenchText paras={paras} player={track ? p : undefined} times={track?.t} clues={clues} />
        {u.src && <p lang="fr" className="meta mt-5">{u.src}</p>}
      </Fold>
      {u.gloss.length > 0 && <Fold title="Words to keep" note={u.gloss.length}><Glossary gloss={u.gloss} /><p className="meta mt-3">They’re in your cards now, under Review.</p></Fold>}
      <div className="mt-4 space-y-3">
        {list.map(({ q, i }) => {
          const mine = a[i], ok = mine === q.a;
          return (
            <article key={i} id={`r-${u.id}-${i}`} className="ritem" data-s={ok ? "ok" : mine === null ? undefined : "bad"}>
              <div className="flex gap-3"><span className="qnum">{i + 1}</span><p lang="fr" className="min-w-0 flex-1 font-semibold">{q.q}</p></div>
              <div className="mt-3 space-y-1.5">
                {!ok && <p className="flex gap-2.5 text-bad"><span className="mt-1.5 shrink-0"><Cross /></span><span>{mine === null ? "Not answered" : <span lang="fr"><b>{LETTERS[mine]}</b> <s>{q.o[mine]}</s></span>}</span></p>}
                <p className="flex gap-2.5 text-good"><span className="mt-1.5 shrink-0"><Check /></span><span lang="fr" className="font-semibold"><b>{LETTERS[q.a]}</b> {q.o[q.a]}{q.suf && ` ${q.suf}`}</span></p>
              </div>
              <Explain en={q.en} fr={q.fr} className="mt-4" />
              <Proof paras={paras} ev={q.ev} player={track ? p : undefined} times={track?.t} skill={u.skill} />
            </article>
          );
        })}
        {!list.length && <div className="empty">{show === "bad" ? "No mistakes here." : "Nothing right yet. The explanations under All show you why."}</div>}
      </div>
    </section>
  );
}
