import { useEffect, useRef, useState } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { useClock, useDraft } from "../lib/hooks";
import { go } from "../lib/route";
import { scrollIn } from "../lib/scroll-in";
import { saveUnit, useOpen } from "../lib/session";
import { setSetting, useMode, useStore } from "../lib/store";
import type { Unit } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { QuestionCard, questionId } from "./Questions";
import { Glossary, Results } from "./Results";
import { Shell } from "./Shell";
import { Clock, Stage } from "./Stage";
import { Dialog, Fold, List, Segmented } from "./ui";

export const praise = (r: number) => (r === 1 ? "Everything right." : r >= 0.8 ? "Strong work." : r >= 0.6 ? "Solid. Look at what you missed." : r >= 0.5 ? "A pass. The mistakes show what to work on." : "A hard one. Read each explanation, then try again.");
export const jumpTo = (key: string | number) => { const el = document.getElementById(questionId(key)); if (el) scrollIn(el, 0.08); };

export function UnitView({ u }: { u: Unit }) {
  const rec = useStore((s) => s.units[u.id]);
  const [a, setA, clear] = useDraft<(number | null)[]>(`unit.${u.id}`, u.q.map(() => null));
  const [round, setRound] = useState(0);
  // A finished exercise opens on its results, unless a new try is under way.
  const [results, setResults] = useState(() => !!rec && a.every((x) => x === null));
  const again = () => { clear(); setRound(round + 1); setResults(false); };
  if (results && rec) return <UnitResults u={u} a={rec.a} best={rec.best} tries={rec.n} onAgain={again} />;
  return <UnitWork key={round} u={u} a={a} setA={setA} onDone={() => { clear(); setResults(true); scrollTo(0, 0); }} />;
}

function UnitResults({ u, a, best, tries, onAgain }: { u: Unit; a: (number | null)[]; best: number; tries: number; onAgain: () => void }) {
  const pack = usePack();
  const open = useOpen();
  const right = u.q.filter((q, i) => a[i] === q.a).length, of = u.q.length;
  const next = pack.units.find((x) => x.skill === u.skill && !x.mock && x.n === u.n + 1);
  return (
    <Shell>
      <Results parts={[{ u, a }]} score={right} of={of} headline={praise(right / of)}
        text={right < of ? "The questions you missed come back tomorrow on the Quiz page, then a few days later." : "Nothing to come back to here. Keep the words, and move on."}
        facts={[["Best score", `${best}/${of}`], ["Tries", String(tries)]]}
        actions={<><button type="button" className="btn btn-main" onClick={() => (next ? open({ k: "unit", id: next.id }) : go({ p: "chapter", skill: u.skill, step: "ready" }))}>{next ? `Next: exercise ${next.n}` : "Next: am I ready?"}</button><button type="button" className="btn" onClick={onAgain}>Do it again</button><button type="button" className="btn btn-soft" onClick={() => open(null)}>Back to the chapter</button></>} />
    </Shell>
  );
}

function UnitWork({ u, a, setA, onDone }: { u: Unit; a: (number | null)[]; setA: (f: (x: (number | null)[]) => (number | null)[]) => void; onDone: () => void }) {
  const pack = usePack();
  const guided = useMode() === "guided";
  const last = useStore((s) => s.units[u.id]);
  const [script, setScript] = useState(false);
  const [focus, setFocus] = useState<{ i: number; key: number } | null>(null);
  const [q, setQ] = useState(0);
  const [plays, setPlays] = useState(1);
  const [ask, setAsk] = useState(false);
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(u.track);
  const timer = useClock();
  const answered = a.filter((x) => x !== null).length;
  const all = answered === u.q.length;
  const allowed = u.q.length === 7 ? 2 : 1;
  const listen = u.skill === "co";
  const begun = answered > 0 || p.time > 0;

  useEffect(() => { if (!guided && !listen) timer.start(); else timer.stop(); }, [guided]); // eslint-disable-line react-hooks/exhaustive-deps
  const saved = useRef(false);
  const finish = () => { if (!saved.current) { saved.current = true; p.pause(); saveUnit(u, a); } onDone(); };
  const submit = () => (all ? finish() : setAsk(true));
  const show = (i: number) => {
    const e = u.q[i].ev;
    setScript(true); setQ(i); setFocus({ i: e[0], key: Date.now() });
    if (track) p.playRange(Math.max(0, track.t[e[0]][0] - 0.2), track.t[e[e.length - 1]][1] + 0.3);
  };

  const text = (
    <>
      <h2 lang="fr" className="h1 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{u.title}</h2>
      <p className="meta mt-2 mb-6">{u.src && <span lang="fr">{u.src}</span>}</p>
      {guided && u.gloss.length > 0 && <Fold title="Words you’ll need" note={u.gloss.length} id="gloss" className="mb-6"><Glossary gloss={u.gloss} /></Fold>}
      <FrenchText paras={u.p ?? track?.p ?? []} player={track ? p : undefined} times={track?.t} ev={focus ? u.q[q].ev : undefined} focus={focus} english={guided} />
    </>
  );
  const questions = (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="When to check" value={guided ? "guided" : "exam"} onChange={(v) => setSetting("mode", v)} options={[{ value: "guided", label: "Check as I go" }, { value: "exam", label: "Exam conditions" }]} />
        {last && <span className="meta tnum">Last time {last.right}/{last.of}</span>}
      </div>
      {listen && <h2 lang="fr" className="h1 mb-6 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{u.title}</h2>}
      {guided && !begun && <Fold title="How to go about it" id={`strat-${u.skill}`} open={!last}><List items={pack.strat[u.skill]} /></Fold>}
      {listen && guided && u.gloss.length > 0 && !script && <Fold title="Words you’ll need" note={u.gloss.length} id="gloss"><Glossary gloss={u.gloss} /></Fold>}
      <p lang="fr" className="mt-7 mb-7 font-semibold">{u.lead || (listen ? "Lisez les questions, écoutez le document, puis répondez." : "Lisez le texte, puis répondez aux questions.")}</p>
      {u.q.map((x, i) => (
        <div key={i}>
          {listen && u.q.length === 6 && i % 2 === 0 && <div className="sect mb-5">Document {i / 2 + 1}</div>}
          <QuestionCard q={x} n={i + 1} id={questionId(i)} value={a[i]} hint={guided} shown={guided && a[i] !== null} onPick={(v) => setA((l) => l.map((y, j) => (j === i ? v : y)))} onEvidence={() => show(i)} />
        </div>
      ))}
      {(all || !guided) && <button type="button" className="btn btn-main w-full" onClick={submit}>{guided ? "See my results" : "Submit"}</button>}
    </>
  );
  const strip = track && (guided
    ? <PlayerBar p={p} times={track.t} extra={<button type="button" className="btn-small" aria-pressed={script} onClick={() => setScript(!script)}>Transcript</button>} />
    : <PlayerBar p={p} exam note={allowed === 2 ? `Listening ${plays} of 2` : "You hear it once"} extra={p.ended && plays < allowed && <button type="button" className="btn-small" onClick={() => { setPlays(plays + 1); p.seek(0); p.play(); }}>Second listening</button>} />);
  return (
    <>
      <Stage title={`Exercise ${u.n}: ${u.en}`} strip={strip} left={!listen || (guided && script) ? text : undefined} right={questions} names={[listen ? "Transcript" : "Text", "Questions"]} jump={focus?.key} start={listen ? 1 : 0}
        timer={!guided && !listen && <Clock secs={timer.secs} limit={1200} on={timer.on} />}
        action={(!guided || all) && <button type="button" className="btn btn-main" onClick={submit}>{guided ? "Results" : "Submit"}</button>}
        bubbles={u.q.map((x, i) => ({ n: i + 1, s: a[i] === null ? undefined : guided ? (a[i] === x.a ? "ok" : "bad") : "done", go: () => jumpTo(i) }))} status={`${answered} of ${u.q.length} answered`} />
      <Blanks open={ask} n={u.q.length - answered} onClose={() => setAsk(false)} onGo={finish} />
    </>
  );
}

export function Blanks({ open, n, onClose, onGo }: { open: boolean; n: number; onClose: () => void; onGo: () => void }) {
  return (
    <Dialog open={open} title="Submit now?" onClose={onClose}>
      <p className="text-ink-2">{n === 1 ? "One question is" : `${n} questions are`} still blank. A wrong answer costs nothing at the exam, so it’s worth a guess.</p>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={onClose}>Keep working</button><button type="button" className="btn" onClick={() => { onClose(); onGo(); }}>Submit anyway</button></div>
    </Dialog>
  );
}
