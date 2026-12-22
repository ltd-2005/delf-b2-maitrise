import { useEffect, useState } from "react";
import { usePack } from "../lib/content";
import { deal, getRun, markSeen, mixUp, newRun, setRun, type Ask, type Mix, type Run } from "../lib/quiz";
import { useOpen } from "../lib/session";
import { getState, put, today } from "../lib/store";
import type { QuickSet } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { LETTERS, QuestionCard, num } from "./Questions";
import { Stage } from "./Stage";
import { Blanks } from "./UnitView";
import { Empty, Explain, Fold, Meter } from "./ui";

/** The random quiz that is under way. */
export function QuizView() {
  const pack = usePack();
  const open = useOpen();
  const [run, set] = useState(getRun);
  if (!run) return <Stage title="Quiz" right={<Empty><p>No quiz is under way.</p><button type="button" className="btn btn-main mt-4" onClick={() => open(null)}>Choose one</button></Empty>} />;
  const keep = (r: Run) => { setRun(r); set(r); };
  return <Sitting key={run.at} run={run} onChange={keep} again="Shuffle a new quiz" onAgain={() => keep(newRun(pack, run.kind as Mix, run.qs.length, run.check))}
    onDone={(r, ok) => { markSeen(r.qs, r.a); if (r.kind !== "set") put("acts", `quiz:${r.kind}`, { at: Date.now(), ok, of: r.qs.length, on: today() }); }} />;
}

/** One quick exercise: always checked as you go. */
export function QuickSetView({ s }: { s: QuickSet }) {
  const pack = usePack();
  const open = useOpen();
  const fresh = (): Run => { const qs = mixUp(s.items).map((x) => deal(x)); return { title: s.en, kind: "set", at: Date.now(), check: true, qs, a: qs.map(() => null), n: 0 }; };
  const [run, set] = useState(fresh);
  const next = pack.extra.sets.find((x) => x.id !== s.id && !getState().acts[x.id]);
  return <Sitting key={run.at} run={run} onChange={set} again="Do it again" onAgain={() => set(fresh())} next={next && { label: `Next: ${next.en}`, go: () => open({ k: "set", id: next.id }) }}
    onDone={(r, ok) => { markSeen(r.qs, r.a); put("acts", s.id, { at: Date.now(), ok, of: r.qs.length, on: getState().acts[s.id]?.on ?? today() }); }} />;
}

function Sitting({ run, onChange, onDone, onAgain, again, next }: { run: Run; onChange: (r: Run) => void; onDone: (r: Run, ok: number) => void; onAgain: () => void; again: string; next?: { label: string; go: () => void } }) {
  const [ask, setAsk] = useState(false);
  // A second go at the missed questions. It doesn't change the score.
  const [retry, setRetry] = useState<Run | null>(null);
  const r = retry ?? run;
  const change = (x: Run) => (retry ? setRetry(x) : onChange(x));
  const { qs, a, n, check } = r;
  const q = qs[n], shown = check && !!q && a[n] !== null, last = n === qs.length - 1;
  const blanks = a.filter((x) => x === null).length;
  const pick = (v: number) => { if (!shown) change({ ...r, a: a.map((x, i) => (i === n ? v : x)) }); };
  const to = (i: number) => { change({ ...r, n: i }); document.querySelectorAll(".pane").forEach((x) => { x.scrollTop = 0; }); };
  const finish = () => { if (!retry) onDone(run, qs.filter((x, i) => a[i] === x.a).length); to(qs.length); };
  const forward = () => (!last ? to(n + 1) : blanks ? setAsk(true) : finish());

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!q || ask || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element)?.closest?.("input,textarea,select,dialog")) return;
      const i = /^[1-9]$/.test(e.key) ? +e.key - 1 : LETTERS.indexOf(e.key.toUpperCase());
      if (i >= 0 && i < q.o.length) pick(i);
      else if (e.key === "Enter" && a[n] !== null && !(e.target as Element)?.closest?.("button:not([role=radio]),a")) { e.preventDefault(); forward(); }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  if (!q) return <Score r={r} second={!!retry} again={again} onAgain={onAgain} next={next} onRetry={(l) => setRetry({ ...run, qs: l, a: l.map(() => null), n: 0, check: true })} />;
  return (
    <>
      <Stage title={r.title} status={`${n + 1} of ${qs.length}`}
        next={<>{!check && n > 0 && <button type="button" className="btn btn-soft" onClick={() => to(n - 1)}>Previous</button>}<button type="button" className="btn btn-main" disabled={check && !shown} onClick={forward}>{last ? "See my score" : check || a[n] !== null ? "Next" : "Skip"}</button></>}
        right={
          <>
            <div className="mb-7 flex items-center gap-4"><Meter value={(n + (shown ? 1 : 0)) / qs.length} label="Questions answered" className="flex-1" /><span className="meta tnum shrink-0 font-bold">{n + 1} of {qs.length}</span></div>
            <div key={q.id + n} className="rise">
              {q.p && <div className="panel mb-8 px-5 py-5"><h2 lang="fr" className="h2 mb-3">{q.title}</h2><FrenchText paras={q.p} english={shown} /></div>}
              <QuestionCard q={q} n={n + 1} value={a[n]} shown={shown} onPick={pick} />
            </div>
          </>} />
      <Blanks open={ask} n={blanks} onClose={() => { setAsk(false); to(a.indexOf(null)); }} onGo={finish} />
    </>
  );
}

function Score({ r, second, again, onAgain, onRetry, next }: { r: Run; second: boolean; again: string; onAgain: () => void; onRetry: (l: Ask[]) => void; next?: { label: string; go: () => void } }) {
  const open = useOpen();
  const right = r.qs.filter((q, i) => r.a[i] === q.a), missed = r.qs.map((q, i) => ({ q, v: r.a[i] })).filter(({ q, v }) => v !== q.a);
  const pct = right.length / r.qs.length;
  return (
    <Stage title={r.title} right={
      <>
        <p className="meta font-bold">{second ? "The ones you missed" : r.title}</p>
        <p className="tnum mt-1 text-[clamp(3.6rem,2.6rem+4vw,6rem)] leading-none font-extrabold tracking-[-.05em]">{num(right.length)}<span className="meta text-[1.6rem] tracking-normal"> / {r.qs.length}</span></p>
        <p className="lede">{!missed.length ? "Every one right." : pct >= 0.8 ? "Strong. Read the ones below and they’re yours too." : pct >= 0.5 ? "Above half. The explanations below are where the points are." : "Hard set. Read the explanations, then try the missed ones again."}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {missed.length > 0 && <button type="button" className="btn btn-main" onClick={() => onRetry(missed.map(({ q }) => q))}>{missed.length === 1 ? "Try the missed one again" : `Try the ${missed.length} missed again`}</button>}
          {!missed.length && next && <button type="button" className="btn btn-main" onClick={next.go}>{next.label}</button>}
          <button type="button" className={missed.length || next ? "btn" : "btn btn-main"} onClick={onAgain}>{again}</button>
          <button type="button" className="btn btn-soft" onClick={() => open(null)}>Back to the quiz page</button>
        </div>
        {missed.length > 0 && (
          <section className="mt-11"><h2 className="h2 mb-4">What you missed</h2>
            <ul className="rows">{missed.map(({ q, v }) => <li key={q.id} className="px-1 py-5">
              {q.title && <p lang="fr" className="meta mb-1 font-bold">{q.title}</p>}
              <p lang="fr" className="font-semibold">{q.q}</p>
              <p className="mt-2"><span className="meta mr-2">Right answer</span><span lang={q.lang ?? "fr"} className="font-bold text-good">{q.o[q.a]}</span></p>
              <p><span className="meta mr-2">You chose</span><span lang={v === null ? "en" : q.lang ?? "fr"} className="text-bad">{v === null ? "nothing" : q.o[v]}</span></p>
              <Explain en={q.en} fr={q.fr} className="mt-3 text-ink-2" />
            </li>)}</ul>
          </section>)}
        {right.length > 0 && <Fold title="What you got right" note={right.length} className="mt-8"><ul className="divide-y divide-line">{right.map((q) => <li key={q.id} className="py-3"><span lang="fr">{q.q}</span> <span lang={q.lang ?? "fr"} className="font-bold text-good">{q.o[q.a]}</span></li>)}</ul></Fold>}
      </>} />
  );
}
