import { ArrowRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { useOpen } from "../lib/session";
import { put, today, getState } from "../lib/store";
import { compare, norm, parseCloze, shuffled } from "../lib/text";
import type { Activity, Step } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { Single, Split } from "./Split";
import { Chip, Explain, Fold, OkIcon, Reveal, toast } from "./ui";

/** Every kind of step answers with how much was right, out of how much. */
type Done = (ok: number, of: number) => void;

function Check({ ready, shown, onCheck, onRetry, wrong }: { ready: boolean; shown: boolean; onCheck: () => void; onRetry: () => void; wrong?: boolean }) {
  return shown ? (wrong ? <button type="button" className="btn btn-ghost mt-2 -ml-2" onClick={onRetry}>Try again</button> : null)
    : <button type="button" className="btn btn-line mt-3" disabled={!ready} onClick={onCheck}>Check</button>;
}

function Choice({ s, onDone }: { s: Extract<Step, { t: "one" | "many" }>; onDone: Done }) {
  const many = s.t === "many";
  const key = many ? s.a : [s.a];
  const [pick, setPick] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const check = (p: number[]) => { setShown(true); onDone(p.length === key.length && p.every((x) => key.includes(x)) ? 1 : 0, 1); };
  return (
    <div>
      <div className="space-y-1">
        {s.o.map((o, i) => {
          const on = pick.includes(i), good = shown && key.includes(i), bad = shown && on && !good;
          return (
            <button key={i} type="button" role={many ? "checkbox" : "radio"} aria-checked={on} disabled={shown}
              onClick={() => { const p = many ? (on ? pick.filter((x) => x !== i) : [...pick, i]) : [i]; setPick(p); if (!many) check(p); }}
              className={cx("press flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[14.5px] leading-snug !opacity-100", good ? "border-good/50 bg-good-soft" : bad ? "border-pen/50 bg-pen-soft" : on ? "border-ink bg-hover" : "border-line enabled:hover:bg-hover")}>
              <span className={cx("mt-[2px] inline-flex h-4 w-4 shrink-0 items-center justify-center border-[1.5px]", many ? "rounded-[4px]" : "rounded-full", good ? "border-good bg-good text-bg" : bad ? "border-pen bg-pen text-bg" : on ? "border-ink bg-ink text-bg" : "border-line-strong")}>{good || (on && !bad) ? <OkIcon size={11} /> : bad ? <X size={11} strokeWidth={2.6} /> : null}</span>
              <span lang="fr">{o}</span>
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
  const [v, setV] = useState<(number | null)[]>(s.l.map(() => null));
  const [shown, setShown] = useState(false);
  const small = s.r.length <= 4 && s.r.every((r) => r.length < 22);
  const same = (i: number) => v[i] !== null && (v[i] === s.a[i] || s.r[v[i]!] === s.r[s.a[i]]);
  const ok = s.l.filter((_, i) => same(i)).length;
  const set = (i: number, x: number | null) => setV((w) => w.map((y, j) => (j === i ? x : y)));
  return (
    <div>
      <ol className="divide-y divide-line">
        {s.l.map((l, i) => (
          <li key={i} className="py-2.5">
            <div lang="fr" className="mb-1.5 flex gap-2 text-[14.5px] leading-snug"><span className="num w-4 shrink-0 text-[12.5px] leading-[20px] text-muted">{i + 1}</span><span>{/^[a-z]\.$/.test(l) ? `Extrait ${i + 1}` : l}</span></div>
            <div className="pl-6">
              {shown ? (
                <div lang="fr" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
                  {!same(i) && v[i] !== null && <span className="text-pen line-through">{s.r[v[i]!]}</span>}
                  <span className="flex items-start gap-1.5 font-medium text-good"><span className="mt-1"><OkIcon /></span>{s.r[s.a[i]]}</span>
                </div>
              ) : small ? (
                <div className="flex flex-wrap gap-1.5">{order.map((k) => <Chip key={k} on={v[i] === k} onClick={() => set(i, v[i] === k ? null : k)}>{s.r[k]}</Chip>)}</div>
              ) : (
                <select lang="fr" aria-label={`Answer for ${l}`} className="field" value={v[i] ?? ""} onChange={(e) => set(i, e.target.value === "" ? null : +e.target.value)}>
                  <option value="">Choose…</option>{order.map((k) => <option key={k} value={k}>{s.r[k]}</option>)}
                </select>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!shown && !small && s.r.some((r) => r.length > 48) && <Fold title="Read the choices in full" open><ul lang="fr" className="space-y-1.5 text-[13.5px] text-ink-2">{order.map((k) => <li key={k}>· {s.r[k]}</li>)}</ul></Fold>}
      <Check ready={v.every((x) => x !== null)} shown={shown} onCheck={() => { setShown(true); onDone(ok, s.l.length); }} onRetry={() => { setShown(false); setV(v.map((x, i) => (same(i) ? x : null))); }} wrong={ok < s.l.length} />
    </div>
  );
}

function Order({ s, seed, onDone }: { s: Extract<Step, { t: "order" }>; seed: string; onDone: Done }) {
  const pool = useMemo(() => shuffled(s.items.length, seed), [s, seed]);
  const [v, setV] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const ok = v.filter((x, i) => x === i || s.items[x] === s.items[i]).length;
  return (
    <div>
      <p className="mb-2 text-[12px] text-muted">Tap them in the right order. Tap again to take one back.</p>
      <div className="space-y-1">
        {(shown ? s.items.map((_, i) => i) : pool).map((k) => {
          const at = v.indexOf(k), good = shown && at === k;
          return (
            <button key={k} type="button" disabled={shown} onClick={() => setV(at >= 0 ? v.filter((x) => x !== k) : [...v, k])}
              className={cx("press flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[14px] leading-snug !opacity-100", shown ? (good ? "border-good/50 bg-good-soft" : "border-pen/50 bg-pen-soft") : at >= 0 ? "border-ink bg-hover" : "border-line hover:bg-hover")}>
              <span className={cx("num inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold", shown ? "bg-surface" : at >= 0 ? "bg-ink text-bg" : "bg-hover text-muted")}>{shown ? k + 1 : at >= 0 ? at + 1 : ""}</span>
              <span lang="fr" className="min-w-0 flex-1">{s.items[k]}</span>
              {shown && !good && <span className="num shrink-0 text-[12px] text-pen">you put {at + 1}</span>}
            </button>
          );
        })}
      </div>
      <Check ready={v.length === s.items.length} shown={shown} onCheck={() => { setShown(true); onDone(ok, s.items.length); }} onRetry={() => { setShown(false); setV([]); }} wrong={ok < s.items.length} />
    </div>
  );
}

function Cloze({ s, seed, onDone }: { s: Extract<Step, { t: "cloze" }>; seed: string; onDone: Done }) {
  const parts = useMemo(() => parseCloze(s.text), [s]);
  const gaps = parts.flatMap((p) => ("gap" in p ? [p] : []));
  const [v, setV] = useState<string[]>(gaps.map(() => ""));
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const bank = useMemo(() => (s.bank ? shuffled(s.bank.length, seed).map((i) => s.bank![i]) : null), [s, seed]);
  const res = gaps.map((g, i) => compare(v[i], g.accepted));
  const ok = res.filter((r) => r !== "no").length;
  const set = (i: number, x: string) => setV((w) => w.map((y, j) => (j === i ? x : y)));
  const fill = (w: string) => { const i = v[at] ? Math.max(0, v.indexOf("")) : at; set(i, w); setAt(Math.min(gaps.length - 1, i + 1)); };
  return (
    <div>
      {bank && !shown && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {bank.map((w, i) => { const uses = bank.slice(0, i + 1).filter((x) => norm(x) === norm(w)).length; const used = v.filter((x) => norm(x) === norm(w)).length >= uses; return <button key={i} type="button" lang="fr" onClick={() => fill(w)} className={cx("press rounded-full border border-line px-2.5 py-0.5 text-[13px] hover:bg-hover", used && "opacity-40")}>{w}</button>; })}
        </div>
      )}
      <p lang="fr" className="fr !leading-[2.2] whitespace-pre-line">
        {parts.map((p, k) => "text" in p ? <span key={k}>{p.text}</span> : shown ? (
          <span key={k} className={cx("rounded px-1 font-medium", res[p.gap] === "no" ? "bg-pen-soft" : "bg-good-soft text-good")}>
            {res[p.gap] === "no" && v[p.gap] && <s className="mr-1 font-normal text-pen">{v[p.gap]}</s>}{p.accepted[0]}
          </span>
        ) : (
          <input key={k} aria-label={`Gap ${p.gap + 1}`} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={v[p.gap]} onFocus={() => setAt(p.gap)} onChange={(e) => set(p.gap, e.target.value)}
            style={{ width: `${Math.max(5, Math.min(22, p.accepted[0].length + 2))}ch` }} className={cx("mx-0.5 rounded-md border bg-surface px-1.5 py-0 text-center leading-[28px] outline-none focus:border-ink-2", at === p.gap ? "border-ink-2" : "border-line-strong")} />
        ))}
      </p>
      {shown && res.includes("accent") && <p className="mt-2 text-[12.5px] text-muted">Counted as right, but look at the accents: {gaps.filter((_, i) => res[i] === "accent").map((g) => g.accepted[0]).join(", ")}.</p>}
      <Check ready={v.some((x) => x.trim())} shown={shown} onCheck={() => { setShown(true); onDone(ok, gaps.length); }} onRetry={() => { setShown(false); setV(v.map((x, i) => (res[i] === "no" ? "" : x))); }} wrong={ok < gaps.length} />
    </div>
  );
}

function OpenAnswer({ s, onDone }: { s: Extract<Step, { t: "open" }>; onDone: Done }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  return (
    <div>
      <textarea lang="fr" aria-label="Your answer" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Votre réponse, même en quelques mots…" className="field resize-y text-[15px] leading-relaxed" />
      {!shown ? <button type="button" className="btn btn-line mt-2" onClick={() => setShown(true)}>{text.trim() ? "Compare with the answer" : "Show the answer"}</button> : (
        <div className="rise mt-3">
          <div className="label mb-1">Possible answer</div>
          <p lang="fr" className="text-[14.5px] leading-relaxed whitespace-pre-line">{s.model}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-2">How close were you?
            {[["Got it", 1], ["Partly", 0.5], ["Not yet", 0]].map(([l, n]) => <Chip key={l} on={mark === n} onClick={() => { setMark(n as number); onDone(n as number, 1); }}>{l}</Chip>)}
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
    <div className="border-b border-line py-5 last:border-0">
      <p lang="fr" className="mb-3 text-[15px] leading-snug font-medium">{total > 1 && <span className="num mr-2 text-muted">{n}.</span>}{s.q}</p>
      {body}
      <Reveal show={shown && !!(s.en || s.fr)}><div className="mt-3 rounded-lg bg-hover px-3 py-2.5"><Explain en={s.en} fr={s.fr} /></div></Reveal>
    </div>
  );
}

export function ActivityView({ a }: { a: Activity }) {
  const pack = usePack();
  const open = useOpen();
  const [ti, setTi] = useState(0);
  const [score, setScore] = useState<Record<number, [number, number]>>({});
  const track = a.tracks[ti];
  const p = useAudio(track);
  const saved = useRef(false);
  const finished = Object.keys(score).length === a.steps.length;
  const siblings = pack.acts.filter((x) => x.skill === a.skill);
  const next = siblings[siblings.findIndex((x) => x.id === a.id) + 1];
  const firstUnit = pack.units.find((u) => u.skill === a.skill && !u.mock);

  useEffect(() => {
    if (!finished) return;
    const v = Object.values(score);
    const old = getState().acts[a.id];
    put("acts", a.id, { at: Date.now(), ok: v.reduce((n, x) => n + x[0], 0), of: v.reduce((n, x) => n + x[1], 0), on: old?.on ?? today() });
    if (!saved.current) { saved.current = true; toast(`Done: ${a.en}`); }
  }, [score, finished, a]);

  const texts = a.docs.filter((d) => d.p.length > 0);
  const titles = a.docs.filter((d) => !d.p.length);
  const steps = (
    <div>
      {titles.map((d) => <div key={d.title} className="mb-4"><h3 lang="fr" className="display text-[17px] leading-snug font-semibold">{d.title}</h3><p lang="fr" className="text-[12px] text-muted">{d.src}</p></div>)}
      <p lang="fr" className="text-[13px] text-muted">{a.fr}</p>
      {a.steps.map((s, i) => <Stepper key={i} s={s} n={i + 1} total={a.steps.length} seed={`${a.id}.${i}`} onDone={(x, y) => setScore((m) => ({ ...m, [i]: [x, y] }))} />)}
      <Reveal show={finished}>
        <div className="card mt-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="text-[14px]">That’s this one done.</span>
          {next ? <button type="button" className="btn btn-primary" onClick={() => open({ k: "act", id: next.id })}>{next.en}<ArrowRight size={15} /></button>
            : firstUnit && <button type="button" className="btn btn-primary" onClick={() => open({ k: "unit", id: firstUnit.id })}>On to exam practice<ArrowRight size={15} /></button>}
        </div>
      </Reveal>
    </div>
  );
  if (!a.tracks.length && !texts.length) return <Single>{steps}</Single>;
  const t = track ? pack.tracks[track] : undefined;
  const top = track ? (
    <div>
          {a.tracks.length > 1 && <div className="mb-2 flex flex-wrap gap-1.5">{a.tracks.map((x, i) => <Chip key={x} on={i === ti} onClick={() => setTi(i)}>Extract {i + 1}</Chip>)}</div>}
          <PlayerBar p={p} times={t?.t} label="the recording" />
    </div>
  ) : undefined;
  const left = (
    <div>
      {track && (
        <div className="mb-5">
          {t && <div><Fold key={track} title="Transcript" note="listen first"><FrenchText paras={t.p} player={p} times={t.t} /></Fold></div>}
        </div>
      )}
      {texts.map((d, i) => (
        <article key={i} className="mb-7">
          {d.title && <h3 lang="fr" className="display mb-2 text-[17px] leading-snug font-semibold">{d.title}</h3>}
          <FrenchText paras={d.p} />
          {d.src && <p lang="fr" className="mt-2 text-[12px] text-muted">{d.src}</p>}
        </article>
      ))}
    </div>
  );
  return <Split left={left} right={steps} names={[texts.length ? "Text" : "Recording", "Exercise"]} top={top} />;
}
