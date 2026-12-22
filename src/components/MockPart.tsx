import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { clock } from "../lib/dates";
import { useClock, useDraft } from "../lib/hooks";
import { cx } from "../lib/motion";
import { scrollTo0 } from "../lib/scroll-in";
import { earned, fmt, maxPoints } from "../lib/score";
import { redoId } from "../lib/session";
import { review } from "../lib/srs";
import { examDate, getState, put, today } from "../lib/store";
import type { Skill, SpeakingTopic, Unit } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { QuestionCard } from "./Questions";
import { SpeakingStudio } from "./SpeakingStudio";
import { Single, Split } from "./Split";
import { Result } from "./UnitView";
import { Chip, Confirm, Empty, Explain, toast } from "./ui";
import { WritingStudio } from "./WritingStudio";

const saveMock = (n: number, part: Skill, score: number, a?: Record<string, (number | null)[]>) => {
  put("mocks", `${n}:${part}`, { at: Date.now(), score, of: 25, on: getState().mocks[`${n}:${part}`]?.on ?? today(), a });
  toast(`Saved: ${fmt(score)} out of 25`);
};

export function MockPart({ n, part, onClose }: { n: 1 | 2; part: Skill; onClose: () => void }) {
  const pack = usePack();
  const [topic, setTopic] = useState<SpeakingTopic | null>(null);
  if (part === "pe") {
    const w = pack.writing.find((x) => x.id === `m${n}`);
    return w ? <WritingStudio w={w} exam onMark={(s) => { saveMock(n, "pe", s); onClose(); }} /> : <Single><Empty>This part isn’t in the content pack.</Empty></Single>;
  }
  if (part === "po") {
    if (topic) return <SpeakingStudio s={topic} exam onMark={(s) => { saveMock(n, "po", s); onClose(); }} />;
    return (
      <Single>
        <h3 className="display mb-2 text-[22px] font-semibold">Pick one of two topics</h3>
        <Explain className="mb-5" en="At the exam you draw two topics and keep one. Read both headlines and take the one that gives you ideas fastest." fr="À l’examen, vous tirez deux sujets et vous en gardez un. Choisissez celui qui vous donne des idées le plus vite." />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{pack.speaking.filter((s) => s.id.startsWith(`m${n}`)).map((s) => <button key={s.id} type="button" onClick={() => setTopic(s)} className="card p-4 text-left"><div lang="fr" className="text-[16px] leading-snug font-semibold">{s.title}</div><p lang="fr" className="mt-2 line-clamp-3 text-[13.5px] text-ink-2">{s.p.flat()[0].replace(/\*\*/g, "")}</p></button>)}</div>
      </Single>
    );
  }
  return <Answers key={`${n}${part}`} units={pack.units.filter((u) => u.mock === n && u.skill === part)} n={n} part={part} />;
}

function Answers({ units, n, part }: { units: Unit[]; n: number; part: "co" | "ce" }) {
  const pack = usePack();
  const [a, setA, clear] = useDraft<Record<string, (number | null)[]>>(`mock.${n}.${part}`, Object.fromEntries(units.map((u) => [u.id, u.q.map(() => null)])));
  const [begun, setBegun] = useState(false);
  const [done, setDone] = useState(false);
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0);
  const [focus, setFocus] = useState<{ i: number; key: number; q: number } | null>(null);
  const timer = useClock();
  const u = units[at];
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(begun ? u.track : undefined);
  const limit = part === "co" ? 1800 : 3600;
  const left = limit - timer.secs;
  const blanks = units.reduce((k, x) => k + a[x.id].filter((v) => v === null).length, 0);
  const total = units.reduce((k, x) => k + earned(x.q, a[x.id]), 0);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (top.current) scrollTo0(top.current); }, [at]);

  const hand = () => {
    timer.stop(); p.pause(); setDone(true); setAt(0); setReached(units.length - 1);
    saveMock(n, part, total, a);
    for (const x of units) x.q.forEach((q, i) => { if (a[x.id][i] !== q.a) put("redo", redoId(x.id, i), review(undefined, "good", today(), examDate(), Date.now())); });
  };
  if (!begun)
    return (
      <Single>
        <h3 className="display mb-2 text-[24px] font-semibold">{part === "co" ? "Listening, about 30 minutes" : "Reading, one hour"}</h3>
        <Explain className="mb-5 !text-[14.5px]" en={part === "co" ? "Three exercises, 25 points. You hear the first two documents twice and the last three short ones once. The recording doesn’t stop, so use the pauses to read the questions." : "Three texts, 25 points. Plan about 20 minutes each. You can move between texts and change your answers until you hand in."}
          fr={part === "co" ? "Trois exercices, 25 points. Vous entendez les deux premiers documents deux fois et les trois derniers une fois. L’enregistrement ne s’arrête pas : profitez des pauses pour lire les questions." : "Trois textes, 25 points. Prévoyez environ 20 minutes par texte. Vous pouvez passer de l’un à l’autre et changer vos réponses."} />
        <button type="button" className="btn btn-primary" onClick={() => { setBegun(true); if (part === "ce") timer.start(); }}>Begin<ArrowRight size={15} /></button>
      </Single>
    );
  const player = track && <div>{done ? <PlayerBar p={p} times={track.t} /> : <PlayerBar p={p} exam note={at < 2 ? "Heard twice, with pauses in between" : "Three short documents, heard once"} />}</div>;
  const material = (
    <div>
      <div ref={top} />
      <h3 lang="fr" className="display mb-3 text-[19px] leading-snug font-semibold">{!track || done ? u.title : `Exercice ${at + 1}`}</h3>
      {u.lead && <p lang="fr" className="mb-4 text-[15px] leading-relaxed font-medium">{u.lead}</p>}
      {(!track || done) ? <FrenchText paras={u.p ?? track!.p} english={done} player={track ? p : undefined} times={track?.t} ev={focus ? u.q[focus.q]?.ev : undefined} focus={focus} />
        : <p className="text-[13.5px] text-muted">Read the questions now, then start the recording. It plays straight through.</p>}
      {u.src && !track && <p lang="fr" className="mt-4 text-[12px] text-muted">{u.src}</p>}
    </div>
  );
  const right = (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {units.map((x, i) => <span key={x.id} className={cx(part === "co" && !done && i > reached && "pointer-events-none opacity-40")}><Chip on={i === at} onClick={() => { if (part === "co" && !done && i !== at && p.playing) return toast("Let the recording finish first."); setAt(i); setFocus(null); }}>Exercise {i + 1}{done && ` · ${fmt(earned(x.q, a[x.id]))}/${fmt(maxPoints(x.q))}`}</Chip></span>)}
        {!done && part === "ce" && <span className={cx("num ml-auto text-[13px]", left < 300 ? "font-semibold text-pen" : "text-muted")}>{left >= 0 ? clock(left) : `+${clock(-left)}`}</span>}
      </div>
      {done && <Result right={total} of={25} onAgain={() => { clear(); setDone(false); setBegun(false); setAt(0); setReached(0); setFocus(null); timer.reset(); }} />}
      {u.q.map((q, i) => (
        <div key={u.id + i}>
          {u.q.length === 6 && i % 2 === 0 && <div className="label mt-4 mb-2">Document {i / 2 + 1}</div>}
          <QuestionCard q={q} n={i + 1} value={a[u.id][i]} shown={done} onPick={(v) => setA((m) => ({ ...m, [u.id]: m[u.id].map((y, j) => (j === i ? v : y)) }))}
            onEvidence={() => { setFocus({ i: q.ev[0], key: Date.now(), q: i }); if (track) p.playRange(Math.max(0, track.t[q.ev[0]][0] - 0.2), track.t[q.ev[q.ev.length - 1]][1] + 0.3); }} />
        </div>
      ))}
      {!done && (at < units.length - 1
        ? <button type="button" className="btn btn-primary mt-3 w-full justify-center" disabled={part === "co" && !p.ended && reached <= at} onClick={() => { setAt(at + 1); setReached(Math.max(reached, at + 1)); }}>{part === "co" && !p.ended && reached <= at ? "Next exercise after the recording" : "Next exercise"}<ArrowRight size={15} /></button>
        : blanks ? <Confirm className="mt-3 w-full justify-center !border !border-line-strong" onConfirm={hand}>{`Hand in with ${blanks} blank${blanks === 1 ? "" : "s"}`}</Confirm>
          : <button type="button" className="btn btn-primary mt-3 w-full justify-center" onClick={hand}>Hand in</button>)}
    </div>
  );
  return <Split left={material} right={right} names={[track ? "Recording" : "Text", "Questions"]} jump={focus?.key} top={player || undefined} />;
}
