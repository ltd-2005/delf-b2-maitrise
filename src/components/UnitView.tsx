import { ArrowRight, Eye, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { clock } from "../lib/dates";
import { useClock, useDraft } from "../lib/hooks";
import { fmt } from "../lib/score";
import { saveUnit, useOpen } from "../lib/session";
import { setSetting, useMode, useStore } from "../lib/store";
import { both } from "../lib/text";
import type { Unit } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { QuestionCard } from "./Questions";
import { Split } from "./Split";
import { Explain, Fold, Reveal, Segmented, toast } from "./ui";

export function Glossary({ gloss }: { gloss: Unit["gloss"] }) {
  return (
    <dl className="divide-y divide-line">
      {gloss.map(([fr, def, en]) => (
        <div key={fr} className="py-1.5 text-[13.5px]"><dt lang="fr" className="inline font-semibold">{fr}</dt><dd className="ml-2 inline text-ink-2"><span lang="fr">{def}</span> <span className="text-muted">· {en}</span></dd></div>
      ))}
    </dl>
  );
}

export function UnitView({ u }: { u: Unit }) {
  const pack = usePack();
  const open = useOpen();
  const mode = useMode();
  const last = useStore((s) => s.units[u.id]);
  const [a, setA, clear] = useDraft<(number | null)[]>(`unit.${u.id}`, u.q.map(() => null));
  const [handed, setHanded] = useState(false);
  const [script, setScript] = useState(false);
  const [focus, setFocus] = useState<{ i: number; key: number } | null>(null);
  const [plays, setPlays] = useState(1);
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(u.track);
  const timer = useClock();
  const saved = useRef(false);
  const guided = mode === "guided";
  const paras = u.p ?? track?.p ?? [];
  const all = a.every((x) => x !== null);
  const done = handed || (guided && all);
  const allowed = u.q.length === 7 ? 2 : 1;
  const right = u.q.filter((q, i) => a[i] === q.a).length;

  useEffect(() => { if (done && !saved.current) { saved.current = true; timer.stop(); const r = saveUnit(u, a); toast(`${r} of ${u.q.length} right`); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!guided && u.skill === "ce" && !done) timer.start(); }, [guided]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { clear(); setHanded(false); setScript(false); setFocus(null); setPlays(1); saved.current = false; p.pause(); p.seek(0); timer.reset(); if (!guided && u.skill === "ce") timer.start(); };
  const ev = useMemo(() => (focus ? u.q[focus.key % 100].ev : undefined), [focus, u]);
  const show = (qi: number, k: number) => { setScript(true); const e = u.q[qi].ev; setFocus({ i: e[k % e.length], key: qi + 100 * (k + 1) }); if (track) { const t = track.t; p.playRange(Math.max(0, t[e[0]][0] - 0.2), t[e[e.length - 1]][1] + 0.3); } };
  const next = pack.units.find((x) => x.skill === u.skill && !x.mock && x.n === u.n + 1);
  const seen = useRef(0);

  const strat = pack.strat[u.skill];
  const showScript = u.skill === "ce" || done || (guided && script);
  const top = track && (
    <div>
          {guided || done ? <PlayerBar p={p} times={track.t} label="the recording" /> : (
            <div>
              <PlayerBar p={p} exam note={allowed === 2 ? `Listening ${plays} of 2` : "You hear it once"} />
              {p.ended && plays < allowed && <button type="button" className="btn btn-line mt-2" onClick={() => { setPlays(plays + 1); p.seek(0); p.play(); }}><RotateCcw size={15} />Second listening</button>}
            </div>
          )}
    </div>
  );
  const material = (
    <div>
      {(guided || done) && u.gloss.length > 0 && <Fold title="Words you’ll need" note={u.gloss.length} open={guided} id="gloss"><Glossary gloss={u.gloss} /></Fold>}
      {u.lead && <p lang="fr" className="mb-4 text-[15px] leading-relaxed font-medium">{u.lead}</p>}
      {showScript ? <FrenchText paras={paras} player={track ? p : undefined} times={track?.t} ev={ev} focus={focus} english={guided || done} />
        : guided ? (
          <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13.5px] text-muted">
            <p>Listen first, twice if you can. The words are here when you need them.</p>
            <button type="button" className="btn btn-line mt-3" onClick={() => setScript(true)}><Eye size={15} />Show the transcript</button>
          </div>
        ) : null}
      {u.src && <p lang="fr" className="mt-4 text-[12px] text-muted">{u.src}</p>}
    </div>
  );
  const questions = (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Segmented label="Mode" value={mode} onChange={(v) => { setSetting("mode", v); }} options={[{ value: "guided", label: "Guided" }, { value: "exam", label: "Exam conditions" }]} />
        {!guided && u.skill === "ce" && !done && <span className={`num text-[13px] ${timer.secs > 1200 ? "text-pen" : "text-muted"}`}>{clock(timer.secs)} of 20:00</span>}
        {last && !done && <span className="num text-[12px] text-muted">Last time {last.right}/{last.of}</span>}
      </div>
      {guided && !done && (
        <Fold title="How to go about it" id={`strat-${u.skill}`} open={!last}>
          <ul className="space-y-2">{strat.map((s) => { const [fr, en] = both(s); return <li key={s}><Explain en={en} fr={fr} /></li>; })}</ul>
        </Fold>
      )}
      <Reveal show={done}><Result right={right} of={u.q.length} onAgain={again} onNext={next ? () => open({ k: "unit", id: next.id }) : undefined} /></Reveal>
      {u.q.map((q, i) => (
        <div key={i}>
          {(u.skill === "co" && u.q.length === 6) && i % 2 === 0 && <div className="label mt-4 mb-2">Document {i / 2 + 1}</div>}
          <QuestionCard q={q} n={i + 1} value={a[i]} hint={guided} shown={done || (guided && a[i] !== null)} onPick={(v) => setA((x) => x.map((y, j) => (j === i ? v : y)))} onEvidence={() => show(i, seen.current++)} />
        </div>
      ))}
      {!guided && !done && <button type="button" className="btn btn-primary mt-2 w-full justify-center" disabled={!all} onClick={() => setHanded(true)}>{all ? "Hand in" : `${a.filter((x) => x === null).length} left to answer`}</button>}
      {done && right < u.q.length && <p className="mt-2 text-[12.5px] text-muted">What you missed will come back in a day, then again a few days later.</p>}
    </div>
  );
  return <Split left={material} right={questions} names={[u.skill === "co" ? "Recording" : "Text", "Questions"]} jump={focus?.key} top={top || undefined} />;
}

export function Result({ right, of, onAgain, onNext }: { right: number; of: number; onAgain?: () => void; onNext?: () => void }) {
  const r = right / of;
  const say = r === 1 ? "Everything right. Ready for the next one." : r >= 0.7 ? "Solid. Read the explanations of what you missed." : r >= 0.5 ? "A pass at the exam. The missed ones show you where to look next." : "A hard one. Read each explanation, listen or read again, then retry.";
  return (
    <div className="card mb-5 p-4">
      <div className="flex items-end gap-1 leading-none"><span className="num text-[44px] leading-none font-semibold">{fmt(right)}</span><span className="num text-[22px] text-muted">/{fmt(of)}</span></div>
      <p className="mt-2 text-[13.5px] text-ink-2">{say}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onNext && <button type="button" className="btn btn-primary" onClick={onNext}>Next exercise<ArrowRight size={15} /></button>}
        {onAgain && <button type="button" className="btn btn-line" onClick={onAgain}><RotateCcw size={15} />Do it again</button>}
      </div>
    </div>
  );
}
