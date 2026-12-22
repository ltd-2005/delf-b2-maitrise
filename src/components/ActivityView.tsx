import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { go } from "../lib/route";
import { useOpen } from "../lib/session";
import { put, today, getState } from "../lib/store";
import { compare, norm, parseCloze, shuffled } from "../lib/text";
import type { Activity, Step } from "../lib/types";
import { useUndo } from "../lib/use-undo";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { LETTERS, num, questionId } from "./Questions";
import { Stage } from "./Stage";
import { jumpTo } from "./UnitView";
import { Check as Mark, Cross, Explain, Fold, Reveal, Segmented } from "./ui";

/** Every kind of step answers with how much was right, out of how much. */
type Done = (ok: number, of: number) => void;

interface Steps { canUndo: boolean; canClear: boolean; undo: () => void; clear: () => void }

function Check({ ready, shown, onCheck, onRetry, wrong, steps }: { ready: boolean; shown: boolean; onCheck: () => void; onRetry: () => void; wrong?: boolean; steps?: Steps }) {
  if (shown) return wrong ? <button type="button" className="btn-small mt-3" onClick={onRetry}>Try again</button> : null;
  // aria-disabled, not disabled: the last undo must not throw keyboard focus off the page.
  const step = (label: string, on: boolean, f: () => void) => <button type="button" className="btn btn-soft" aria-disabled={!on} onClick={() => on && f()}>{label}</button>;
  return (
    <div className="mt-4 flex flex-wrap gap-2.5">
      <button type="button" className="btn" disabled={!ready} onClick={onCheck}>Check</button>
      {steps && <>{step("Undo", steps.canUndo, steps.undo)}{step("Clear", steps.canClear, steps.clear)}</>}
    </div>
  );
}

/** Ctrl+Z or Cmd+Z anywhere in the exercise. */
const undoKey = (steps: Steps, off: boolean) => (e: KeyboardEvent) => {
  if (off || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z") return;
  e.preventDefault();
  steps.undo();
};

function Choice({ s, onDone }: { s: Extract<Step, { t: "one" | "many" }>; onDone: Done }) {
  const many = s.t === "many";
  const key = many ? s.a : [s.a];
  const [pick, setPick] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const check = (p: number[]) => { setShown(true); onDone(p.length === key.length && p.every((x) => key.includes(x)) ? 1 : 0, 1); };
  return (
    <div>
      {many && !shown && <p className="meta mb-2 font-semibold">Choose every answer that fits.</p>}
      <div className="space-y-1.5">
        {s.o.map((o, i) => {
          const on = pick.includes(i), good = shown && key.includes(i), bad = shown && on && !good;
          return (
            <button key={i} type="button" role={many ? "checkbox" : "radio"} aria-checked={on} disabled={shown} className="opt" data-s={good ? "ok" : bad ? "bad" : on ? "on" : undefined}
              onClick={() => { const p = many ? (on ? pick.filter((x) => x !== i) : [...pick, i]) : [i]; setPick(p); if (!many) check(p); }}>
              <span className={cx("l", many && "sq")}>{good ? <Mark /> : bad ? <Cross /> : LETTERS[i]}</span>
              <span lang="fr" className="min-w-0 pt-[1px]">{o}{good && !on && <span lang="en" className="meta ml-2">you missed this one</span>}</span>
            </button>
          );
        })}
      </div>
      {many && <Check ready={pick.length > 0} shown={shown} onCheck={() => check(pick)} onRetry={() => { setShown(false); setPick([]); }} wrong={shown && !(pick.length === key.length && pick.every((x) => key.includes(x)))} />}
    </div>
  );
}

function Match({ s, seed, onDone }: { s: Extract<Step, { t: "match" }>; seed: string; onDone: Done }) {
  const order = useMemo(() => shuffled(s.r.length, seed), [s, seed]);
  const h = useUndo<number | null>(useMemo(() => s.l.map(() => null), [s]));
  const v = h.v;
  const [shown, setShown] = useState(false);
  const small = s.r.length <= 4 && s.r.every((r) => r.length < 22);
  const same = (i: number) => v[i] !== null && (v[i] === s.a[i] || s.r[v[i]!] === s.r[s.a[i]]);
  const ok = s.l.filter((_, i) => same(i)).length;
  const set = (i: number, x: number | null) => h.set(v.map((y, j) => (j === i ? x : y)));
  return (
    <div tabIndex={-1} className="outline-none" onKeyDown={undoKey(h, shown)}>
      <ol className="divide-y divide-line">
        {s.l.map((l, i) => (
          <li key={i} className="py-4">
            <div lang="fr" className="mb-2.5 flex gap-3"><span className="tnum w-4 shrink-0 font-bold text-muted">{i + 1}</span><span>{/^[a-z]\.$/.test(l) ? `Extrait ${i + 1}` : l}</span></div>
            <div className="pl-7">
              {shown ? (
                <div lang="fr" className="flex flex-wrap items-start gap-x-4 gap-y-1">
                  {!same(i) && v[i] !== null && <span className="flex gap-2 text-bad"><span className="mt-1.5"><Cross /></span><s>{s.r[v[i]!]}</s></span>}
                  <span className="flex gap-2 font-semibold text-good"><span className="mt-1.5 shrink-0"><Mark /></span>{s.r[s.a[i]]}</span>
                </div>
              ) : small ? (
                <div lang="fr"><Segmented label={`Answer for ${l}`} value={v[i] ?? -1} onChange={(k) => set(i, v[i] === k ? null : k)} options={order.map((k) => ({ value: k, label: s.r[k] }))} /></div>
              ) : (
                <select lang="fr" aria-label={`Answer for ${l}`} className="field" value={v[i] ?? ""} onChange={(e) => set(i, e.target.value === "" ? null : +e.target.value)}>
                  <option value="">Choose…</option>{order.map((k) => <option key={k} value={k}>{s.r[k]}</option>)}
                </select>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!shown && !small && s.r.some((r) => r.length > 48) && <Fold title="Read the choices in full" open className="mt-2"><ul lang="fr" className="list-disc space-y-1.5 pl-5">{order.map((k) => <li key={k}>{s.r[k]}</li>)}</ul></Fold>}
      <Check ready={v.every((x) => x !== null)} shown={shown} onCheck={() => { setShown(true); onDone(ok, s.l.length); }} onRetry={() => { setShown(false); h.reset(v.map((x, i) => (same(i) ? x : null))); }} wrong={ok < s.l.length} steps={h} />
    </div>
  );
}

function Order({ s, seed, onDone }: { s: Extract<Step, { t: "order" }>; seed: string; onDone: Done }) {
  const pool = useMemo(() => shuffled(s.items.length, seed), [s, seed]);
  const h = useUndo<number>(useMemo(() => [], []));
  const v = h.v;
  const [shown, setShown] = useState(false);
  const ok = v.filter((x, i) => x === i || s.items[x] === s.items[i]).length;
  return (
    <div tabIndex={-1} className="outline-none" onKeyDown={undoKey(h, shown)}>
      <p className="meta mb-3">Tap them in the right order. Tap again to take one back.</p>
      <div className="space-y-1.5">
        {(shown ? s.items.map((_, i) => i) : pool).map((k) => {
          const at = v.indexOf(k), good = shown && at === k;
          return (
            <button key={k} type="button" disabled={shown} aria-pressed={at >= 0} onClick={() => h.set(at >= 0 ? v.filter((x) => x !== k) : [...v, k])} className="opt" data-s={shown ? (good ? "ok" : "bad") : at >= 0 ? "on" : undefined}>
              <span className="l tnum">{shown ? k + 1 : at >= 0 ? at + 1 : ""}</span>
              <span lang="fr" className="min-w-0 flex-1 pt-[1px]">{s.items[k]}</span>
              {shown && !good && <span className="meta shrink-0 pt-[1px]">you put {at + 1}</span>}
            </button>
          );
        })}
      </div>
      <Check ready={v.length === s.items.length} shown={shown} onCheck={() => { setShown(true); onDone(ok, s.items.length); }} onRetry={() => { setShown(false); h.reset([]); }} wrong={ok < s.items.length} steps={h} />
    </div>
  );
}

function Cloze({ s, seed, onDone }: { s: Extract<Step, { t: "cloze" }>; seed: string; onDone: Done }) {
  const parts = useMemo(() => parseCloze(s.text), [s]);
  const gaps = useMemo(() => parts.flatMap((p) => ("gap" in p ? [p] : [])), [parts]);
  const h = useUndo<string>(useMemo(() => gaps.map(() => ""), [gaps]));
  const v = h.v;
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const bank = useMemo(() => (s.bank ? shuffled(s.bank.length, seed).map((i) => s.bank![i]) : null), [s, seed]);
  const res = gaps.map((g, i) => compare(v[i], g.accepted));
  const ok = res.filter((r) => r !== "no").length;
  const put = (i: number, x: string, tag?: string) => h.set(v.map((y, j) => (j === i ? x : y)), tag);
  // Every gap is as wide as the longest word, so the width gives nothing away.
  const longest = (bank ?? gaps.map((g) => g.accepted[0])).reduce((a, b) => (b.length > a.length ? b : a), "");
  // The next word goes to the gap you picked, or to the first empty one after it.
  const target = v[at] === "" ? at : [...v.keys()].map((k) => (at + k) % v.length).find((k) => v[k] === "") ?? -1;
  const count = (list: string[], w: string) => list.filter((x) => norm(x) === norm(w)).length;
  const place = (w: string) => { if (target >= 0) { put(target, w); setAt(target); } };
  const takeOut = (i: number) => { if (v[i]) put(i, ""); setAt(i); };
  return (
    <div tabIndex={-1} className="outline-none" onKeyDown={undoKey(h, shown)}>
      {bank && !shown && (
        <>
          <p className="meta mb-3">Pick a word to fill the blue gap. Pick a filled gap to take its word back out.</p>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {bank.map((w, i) => { const used = count(v, w) >= count(bank.slice(0, i + 1), w); return <button key={i} type="button" lang="fr" aria-disabled={used} onClick={() => !used && place(w)} className="btn-small !font-semibold">{w}</button>; })}
          </div>
        </>
      )}
      <p lang="fr" className="fr !leading-[2.3] whitespace-pre-line">
        {parts.map((p, k) => "text" in p ? <span key={k}>{p.text}</span> : shown ? (
          <span key={k} className={cx("rounded px-1.5 py-0.5 font-semibold", res[p.gap] === "no" ? "bg-bad-soft" : "bg-good-soft text-good")}>
            {res[p.gap] === "no" && v[p.gap] && <s className="mr-1.5 font-normal text-bad">{v[p.gap]}</s>}{p.accepted[0]}
          </span>
        ) : bank ? (
          <button key={k} type="button" className="gap slot" data-on={target === p.gap || undefined} aria-label={v[p.gap] ? `Gap ${p.gap + 1}: ${v[p.gap]}. Take it out` : `Gap ${p.gap + 1}, empty`}
            onClick={() => takeOut(p.gap)} onKeyDown={(e) => { if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); takeOut(p.gap); } }}>
            <span className="ghost" aria-hidden="true">{longest}</span><span>{v[p.gap]}</span>{v[p.gap] && <span className="x" aria-hidden="true">×</span>}
          </button>
        ) : (
          <input key={k} aria-label={`Gap ${p.gap + 1}`} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={v[p.gap]} onChange={(e) => put(p.gap, e.target.value, `gap ${p.gap}`)}
            style={{ width: `${Math.max(8, longest.length + 3)}ch` }} className="gap" />
        ))}
      </p>
      {shown && res.includes("accent") && <p className="meta mt-2">Counted as right, but look at the accents: {gaps.filter((_, i) => res[i] === "accent").map((g) => g.accepted[0]).join(", ")}.</p>}
      <Check ready={v.some((x) => x.trim())} shown={shown} onCheck={() => { setShown(true); onDone(ok, gaps.length); }} onRetry={() => { setShown(false); setAt(0); h.reset(v.map((x, i) => (res[i] === "no" ? "" : x))); }} wrong={ok < gaps.length} steps={h} />
    </div>
  );
}

function OpenAnswer({ s, onDone }: { s: Extract<Step, { t: "open" }>; onDone: Done }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  return (
    <div>
      <textarea lang="fr" aria-label="Your answer" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Votre réponse, même en quelques mots…" className="field resize-y leading-relaxed" />
      {!shown ? <button type="button" className="btn mt-3" onClick={() => setShown(true)}>{text.trim() ? "Compare with the answer" : "Show the answer"}</button> : (
        <div className="rise mt-4">
          <div className="note !border-good"><p className="meta mb-1 font-bold">Possible answer</p><p lang="fr" className="whitespace-pre-line">{s.model}</p></div>
          <div className="mt-4 flex flex-wrap items-center gap-3"><span className="font-semibold">How close were you?</span>
            <Segmented label="How close were you?" value={mark ?? -1} onChange={(n) => { setMark(n); onDone(n, 1); }} options={[{ value: 0, label: "Not yet" }, { value: 0.5, label: "Partly" }, { value: 1, label: "Got it" }]} />
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ s, seed, n, total, onDone }: { s: Step; seed: string; n: number; total: number; onDone: Done }) {
  const [shown, setShown] = useState(false);
  const done: Done = (a, b) => { setShown(true); onDone(a, b); };
  let body: ReactNode;
  if (s.t === "one" || s.t === "many") body = <Choice s={s} onDone={done} />;
  else if (s.t === "match") body = <Match s={s} seed={seed} onDone={done} />;
  else if (s.t === "order") body = <Order s={s} seed={seed} onDone={done} />;
  else if (s.t === "cloze") body = <Cloze s={s} seed={seed} onDone={done} />;
  else body = <OpenAnswer s={s} onDone={done} />;
  return (
    <div className="mb-10" id={questionId(n)}>
      <div className="mb-3 flex gap-3">{total > 1 && <span className="qnum">{n}</span>}<p lang="fr" className="min-w-0 flex-1 font-semibold">{s.q}</p></div>
      {body}
      <Reveal show={shown && !!(s.en || s.fr)}><div className="note mt-3"><Explain en={s.en} fr={s.fr} /></div></Reveal>
    </div>
  );
}

export function ActivityView({ a }: { a: Activity }) {
  const [round, setRound] = useState(0);
  return <Work key={round} a={a} onAgain={() => setRound(round + 1)} />;
}

function Work({ a, onAgain }: { a: Activity; onAgain: () => void }) {
  const pack = usePack();
  const open = useOpen();
  const [ti, setTi] = useState(0);
  const [score, setScore] = useState<Record<number, [number, number]>>({});
  const [script, setScript] = useState(false);
  const track = a.tracks[ti];
  const p = useAudio(track);
  const finished = Object.keys(score).length === a.steps.length;
  const siblings = pack.acts.filter((x) => x.skill === a.skill);
  const next = siblings[siblings.findIndex((x) => x.id === a.id) + 1];
  const sum = Object.values(score).reduce((m, x) => [m[0] + x[0], m[1] + x[1]], [0, 0]);

  useEffect(() => {
    if (!finished) return;
    const old = getState().acts[a.id];
    put("acts", a.id, { at: Date.now(), ok: sum[0], of: sum[1], on: old?.on ?? today() });
  }, [score, finished, a]); // eslint-disable-line react-hooks/exhaustive-deps

  const onward = () => (next ? open({ k: "act", id: next.id }) : go({ p: "chapter", skill: a.skill, step: "practise" }));
  const texts = a.docs.filter((d) => d.p.length > 0);
  const titles = a.docs.filter((d) => !d.p.length);
  const t = track ? pack.tracks[track] : undefined;
  const steps = (
    <>
      <p lang="fr" className="meta mb-1 font-semibold">{a.stage}</p>
      <h2 className="h1 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{a.en}</h2>
      <p lang="fr" className="mt-2 mb-8 text-ink-2">{a.fr}</p>
      {titles.map((d) => <div key={d.title} className="prompt mb-7"><h3 lang="fr" className="font-bold">{d.title}</h3><p lang="fr" className="meta">{d.src}</p></div>)}
      {a.steps.map((s, i) => <Stepper key={i} s={s} n={i + 1} total={a.steps.length} seed={`${a.id}.${i}`} onDone={(x, y) => setScore((m) => ({ ...m, [i]: [x, y] }))} />)}
      <Reveal show={finished}>
        <div className="border-t-[1.5px] border-ink pt-6">
          <p className="tnum text-[2.6rem] leading-none font-extrabold tracking-tight">{num(sum[0])}<span className="meta text-[1.1rem]"> / {num(sum[1])}</span></p>
          <p className="mt-2 text-ink-2">{sum[0] === sum[1] ? "All right. On to the next one." : "Done. Reread the explanations before you move on."}</p>
          <div className="mt-5 flex flex-wrap gap-3 pb-1"><button type="button" className="btn btn-main" onClick={onward}>{next ? `Next: ${next.en}` : "Next: exam tasks"}</button><button type="button" className="btn" onClick={onAgain}>Do it again</button></div>
        </div>
      </Reveal>
    </>
  );
  const pages = a.tracks.length > 1 ? <div className="mb-2.5"><Segmented label="Recording" value={ti} onChange={setTi} options={a.tracks.map((_, i) => ({ value: i, label: `Extract ${i + 1}` }))} /></div> : null;
  const strip = track && <>{pages}<PlayerBar p={p} times={t?.t} extra={t && <button type="button" className="btn-small" aria-pressed={script} onClick={() => setScript(!script)}>Transcript</button>} /></>;
  const left = (texts.length > 0 || (script && t)) && (
    <>
      {script && t && <FrenchText key={track} paras={t.p} player={p} times={t.t} />}
      {texts.map((d, i) => (
        <article key={i} className="mb-12 last:mb-0">
          {d.title && <h2 lang="fr" className="h1 mb-5 !text-[clamp(1.4rem,1.2rem+1.2vw,1.9rem)]">{d.title}</h2>}
          <FrenchText paras={d.p} />
          {d.src && <p lang="fr" className="meta mt-4">{d.src}</p>}
        </article>
      ))}
    </>
  );
  const n = Object.keys(score).length;
  return (
    <Stage title={a.en} strip={strip} left={left || undefined} right={steps} names={[texts.length ? "Text" : "Transcript", "Activity"]} jump={script ? 1 : undefined}
      bubbles={a.steps.length > 1 ? a.steps.map((_, i) => ({ n: i + 1, s: score[i] ? (score[i][0] === score[i][1] ? "ok" : score[i][0] ? "done" : "bad") : undefined, go: () => jumpTo(i + 1) })) : undefined} status={`${n} of ${a.steps.length} done`}
      next={finished ? <button type="button" className="btn btn-main" onClick={onward}>Next</button> : undefined} />
  );
}
