import { useState, type ReactNode } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { useClock, useDraft } from "../lib/hooks";
import { earned } from "../lib/score";
import { mockName } from "../lib/mocks";
import { redoId, useOpen } from "../lib/session";
import { review } from "../lib/srs";
import { examDate, getState, put, today, useStore } from "../lib/store";
import type { Skill, SpeakingTopic, Unit } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { QuestionCard, num, questionId } from "./Questions";
import { Results } from "./Results";
import { Shell } from "./Shell";
import { SpeakingStudio } from "./SpeakingStudio";
import { Clock, Stage } from "./Stage";
import { Blanks, jumpTo } from "./UnitView";
import { Empty, Explain, toast } from "./ui";
import { WritingStudio } from "./WritingStudio";

type Answers = Record<string, (number | null)[]>;
const saveMock = (n: number, part: Skill, score: number, a?: Answers) => {
  put("mocks", `${n}:${part}`, { at: Date.now(), score, of: 25, on: getState().mocks[`${n}:${part}`]?.on ?? today(), a });
  toast(`Saved: ${num(score)} out of 25`);
};

const Intro = ({ title, children }: { title: string; children: ReactNode }) => <Shell><h1 className="h1">{title}</h1>{children}</Shell>;

export function MockPart({ n, part }: { n: number; part: Skill }) {
  const pack = usePack();
  const open = useOpen();
  const [topic, setTopic] = useState<SpeakingTopic | null>(null);
  if (part === "pe") {
    const w = pack.writing.find((x) => x.id === `m${n}`);
    return w ? <WritingStudio w={w} exam onMark={(s) => { saveMock(n, "pe", s); open(null); }} /> : <Intro title="Writing"><div className="mt-8"><Empty>This part isn’t in the course.</Empty></div></Intro>;
  }
  if (part === "po") {
    if (topic) return <SpeakingStudio s={topic} exam onMark={(s) => { saveMock(n, "po", s); open(null); }} />;
    return (
      <Intro title="Pick one of two topics">
        <Explain className="lede" en="At the exam you draw two topics and keep one. Read both quickly and take the one that gives you ideas fastest." fr="À l’examen, vous avez le choix entre deux sujets tirés au sort. Choisissez celui qui vous donne des idées le plus vite." />
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">{pack.speaking.filter((s) => s.id.startsWith(`m${n}`)).map((s) => (
          <div key={s.id} className="tile"><h2 lang="fr" className="!text-[1.4rem]">{s.title}</h2><p lang="fr" className="mt-3 mb-6 line-clamp-4 text-ink-2">{s.p.flat()[0].replace(/\*\*/g, "")}</p><button type="button" className="btn btn-main mt-auto self-start" onClick={() => setTopic(s)}>Take this topic</button></div>))}
        </div>
      </Intro>
    );
  }
  return <Exam units={pack.units.filter((u) => u.mock === n && u.skill === part)} n={n} part={part} />;
}

function Exam({ units, n, part }: { units: Unit[]; n: number; part: "co" | "ce" }) {
  const open = useOpen();
  const rec = useStore((s) => s.mocks[`${n}:${part}`]);
  const [a, setA, clear] = useDraft<Answers>(`mock.${n}.${part}`, Object.fromEntries(units.map((u) => [u.id, u.q.map(() => null)])));
  const [phase, setPhase] = useState<"intro" | "work" | "results">(rec?.a && Object.values(a).flat().every((x) => x === null) ? "results" : "intro");
  const listen = part === "co";
  const title = `${mockName(n)}: ${listen ? "listening" : "reading"}`;

  if (phase === "results" && rec?.a) {
    const all = units.flatMap((u) => u.q.map((q, i) => rec.a![u.id]?.[i] === q.a));
    return (
      <Shell>
        <Results parts={units.map((u, i) => ({ u, a: rec.a![u.id] ?? u.q.map(() => null), name: `Exercise ${i + 1}` }))} score={rec.score} of={25}
          headline={rec.score >= 12.5 ? "That’s above the pass line." : rec.score >= 5 ? "Below half, above the minimum." : "Under the minimum of 5."}
          text="To pass the DELF you need 50 out of 100 in all, and at least 5 out of 25 in every part."
          facts={[["Right answers", `${all.filter(Boolean).length} of ${all.length}`]]}
          actions={<><button type="button" className="btn btn-main" onClick={() => open(null)}>Back to the mock exams</button><button type="button" className="btn" onClick={() => { clear(); setPhase("intro"); }}>Sit it again</button></>} />
      </Shell>
    );
  }
  if (phase === "work")
    return <Sitting units={units} title={title} part={part} a={a} setA={setA} onHand={() => {
      const total = units.reduce((k, x) => k + earned(x.q, a[x.id]), 0);
      saveMock(n, part, total, a);
      for (const x of units) x.q.forEach((q, i) => { if (a[x.id][i] !== q.a) put("redo", redoId(x.id, i), review(undefined, "good", today(), examDate(), Date.now())); });
      clear(); setPhase("results"); scrollTo(0, 0);
    }} />;
  return (
    <Intro title={title}>
      <Explain className="lede" en={listen ? "Three exercises, 25 points. You hear the first two recordings twice and the last three once. Read the questions before you press Start: there is no pause button." : "Three texts, 25 points, one hour. Give each about 20 minutes, and read the questions before the text. The clock starts when you do."}
        fr={listen ? "Trois exercices, 25 points. Vous entendez les deux premiers documents deux fois et les trois derniers une seule fois. Lisez les questions avant de lancer l’écoute : il n’y a pas de pause." : "Trois textes, 25 points, une heure. Comptez environ 20 minutes par texte et lisez les questions avant le texte. Le chronomètre part avec vous."} />
      <ol className="rows mt-8">{units.map((u, i) => <li key={u.id} className="rowbtn"><span className="big">{i + 1}</span><span><span className="ttl">Exercise {i + 1}</span><span className="meta block">{u.q.length} questions{listen && (u.q.length === 7 ? ", heard twice" : ", heard once")}</span></span></li>)}</ol>
      <div className="mt-7 flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={() => setPhase("work")}>Start</button><button type="button" className="btn btn-soft" onClick={() => open(null)}>Back</button></div>
    </Intro>
  );
}

function Sitting({ units, title, part, a, setA, onHand }: { units: Unit[]; title: string; part: "co" | "ce"; a: Answers; setA: (f: (m: Answers) => Answers) => void; onHand: () => void }) {
  const pack = usePack();
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0);
  const [plays, setPlays] = useState(1);
  const [ask, setAsk] = useState(false);
  const timer = useClock();
  const u = units[at];
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(u.track);
  const listen = part === "co";
  const allowed = u.q.length === 7 ? 2 : 1;
  const flat = units.flatMap((x) => a[x.id]);
  const blanks = flat.filter((v) => v === null).length;
  const last = at === units.length - 1;
  const heard = !listen || reached > at || (p.ended && plays >= allowed);
  const [begun, setBegun] = useState(false);
  if (!begun && !listen) { setBegun(true); timer.start(); }
  const goTo = (i: number) => {
    if (listen && i > at && !heard) return toast("Finish the recording first.");
    if (listen && i !== at) p.pause();
    setAt(i); setReached(Math.max(reached, i)); setPlays(1);
    requestAnimationFrame(() => document.querySelectorAll(".pane").forEach((x) => { x.scrollTop = 0; }));
  };
  const hand = () => { timer.stop(); p.pause(); onHand(); };
  const submit = () => (blanks ? setAsk(true) : hand());
  const questions = (
    <>
      {u.lead && <p lang="fr" className="mb-7 font-semibold">{u.lead}</p>}
      {u.q.map((q, i) => (
        <div key={u.id + i}>
          {listen && u.q.length === 6 && i % 2 === 0 && <div className="sect mb-5">Document {i / 2 + 1}</div>}
          <QuestionCard q={q} n={i + 1} id={questionId(i)} value={a[u.id][i]} shown={false} onPick={(v) => setA((m) => ({ ...m, [u.id]: m[u.id].map((y, j) => (j === i ? v : y)) }))} />
        </div>
      ))}
      <button type="button" className="btn btn-main w-full" disabled={!last && !heard} onClick={() => (last ? submit() : goTo(at + 1))}>{last ? "Submit" : heard ? "Next exercise" : "Next exercise, after the recording"}</button>
    </>
  );
  return (
    <>
      <Stage key={part} title={title} right={questions} names={["Text", "Questions"]}
        left={listen ? undefined : <><h2 lang="fr" className="h1 mb-6 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{u.title}</h2><FrenchText key={u.id} paras={u.p ?? []} english={false} />{u.src && <p lang="fr" className="meta mt-5">{u.src}</p>}</>}
        tabs={units.map((x, i) => ({ label: `Exercise ${i + 1}`, count: `${a[x.id].filter((v) => v !== null).length}/${x.q.length}`, on: i === at, off: listen && i > reached && !(i === at + 1 && heard), go: () => goTo(i) }))}
        strip={track && <PlayerBar p={p} exam note={reached > at ? "Already heard" : allowed === 2 ? `Listening ${plays} of 2` : "You hear it once"} extra={p.ended && plays < allowed && <button type="button" className="btn-small" onClick={() => { setPlays(plays + 1); p.seek(0); p.play(); }}>Second listening</button>} />}
        timer={!listen && <Clock secs={timer.secs} limit={3600} on={timer.on} />}
        action={<button type="button" className="btn btn-main" onClick={submit}>Submit</button>}
        bubbles={u.q.map((_, i) => ({ n: i + 1, s: a[u.id][i] === null ? undefined : "done", go: () => jumpTo(i) }))} status={`${flat.length - blanks} of ${flat.length} answered`}
        next={!last ? <button type="button" className="btn btn-soft" disabled={!heard} onClick={() => goTo(at + 1)}>Next</button> : undefined} />
      <Blanks open={ask} n={blanks} onClose={() => setAsk(false)} onGo={hand} />
    </>
  );
}
