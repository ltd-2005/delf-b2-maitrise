import { useEffect, useRef, useState } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { useClock } from "../lib/hooks";
import { gridTotal } from "../lib/score";
import { useOpen } from "../lib/session";
import { getState, put, today } from "../lib/store";
import type { SpeakingTopic } from "../lib/types";
import { useSay, useVoice } from "../lib/voice";
import { FrenchText } from "./FrenchText";
import { AskClaude, Grid } from "./Marking";
import { PlayerBar } from "./PlayerBar";
import { Clock, Stage } from "./Stage";
import { Explain, Fold, toast } from "./ui";

type Phase = "prep" | "talk" | "debate" | "mark";
const LIMIT: Record<string, number> = { prep: 1800, talk: 600, debate: 600 };
const TEMPLATE = "Thème : \nProblématique : \n\nIntroduction : \n\n1. \n   – \n   – \n2. \n   – \n   – \n\nConclusion : ";

export function SpeakingStudio({ s, exam, onMark }: { s: SpeakingTopic; exam?: boolean; onMark?: (n: number) => void }) {
  const pack = usePack();
  const open = useOpen();
  const old = getState().works[s.id];
  const [phase, setPhase] = useState<Phase>("prep");
  const [notes, setNotes] = useState(old?.text || TEMPLATE);
  const [grid, setGrid] = useState<number[] | undefined>(old?.grid);
  const [asked, setAsked] = useState(1);
  const prep = useClock(), talk = useClock(), debate = useClock();
  const v = useVoice();
  const say = useSay();
  const track = s.track ? pack.tracks[s.track] : undefined;
  const p = useAudio(s.track ?? undefined);
  const live = useRef({ notes, grid, phase }); live.current = { notes, grid, phase };
  const marked = !!grid;

  const save = (finished = false) => {
    const was = getState().works[s.id], n = live.current;
    if (!finished && n.notes === TEMPLATE && !was) return;
    if (!finished && was && was.text === n.notes && JSON.stringify(was.grid) === JSON.stringify(n.grid)) return;
    put("works", s.id, { at: Date.now(), text: n.notes, secs: was?.secs ?? 0, grid: n.grid, on: was?.on ?? (n.grid || finished ? today() : undefined) });
  };
  useEffect(() => { const t = setTimeout(() => save(), 700); return () => clearTimeout(t); }, [notes, grid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => save(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (x: Phase) => { if (v.on) v.stop(); prep.stop(); talk.stop(); debate.stop(); setPhase(x); };
  const help = !exam || phase === "mark";
  const material = (
    <>
      <h2 lang="fr" className="h1 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{s.title}</h2>
      <p lang="fr" className="meta mt-2 mb-6">{s.src}</p>
      <FrenchText paras={s.p} english={help} />
      {help ? (
        <div className="mt-9">
          <Fold title="Key words"><p lang="fr" className="leading-relaxed">{s.words}</p></Fold>
          <Fold title="The question behind the text"><p lang="fr" className="leading-relaxed">{s.prob}</p></Fold>
          <Fold title="Arguments you could use"><ul lang="fr" className="list-disc space-y-2.5 pl-5">{s.args.map((a) => <li key={a}>{a}</li>)}</ul></Fold>
          {track && <Fold title="A model presentation to listen to"><PlayerBar p={p} times={track.t} /><div className="mt-5"><FrenchText paras={track.p} player={p} times={track.t} /></div></Fold>}
          {s.model && <Fold title="A model presentation to read"><FrenchText paras={s.model} /></Fold>}
          <Fold title="Phrases for the oral">{pack.phrases.filter((d) => d.skill === "po").map((d) => <div key={d.fr} className="mb-5"><h3 lang="fr" className="mb-1 font-bold">{d.fr}</h3><ul lang="fr" className="space-y-1 text-ink-2">{d.items.map(([fr]) => <li key={fr}>{fr}</li>)}</ul></div>)}</Fold>
        </div>
      ) : <p className="meta mt-6">The key words, the arguments and the model open once you mark yourself.</p>}
    </>
  );

  const recorder = (t: ReturnType<typeof useClock>) => (
    <div className="panel mb-6 p-5">
      <button type="button" className={v.on ? "btn !border-bad !bg-bad !text-surface" : "btn btn-main"} onClick={() => { if (v.on) { v.stop(); t.stop(); } else { t.start(); void v.start(); } }}>{v.on ? "Stop recording" : v.url ? "Record again" : "Record yourself"}</button>
      {v.err && <p role="alert" className="mt-3 font-semibold text-bad">{v.err}</p>}
      {v.url && !v.on && <audio controls src={v.url} className="mt-4 w-full" />}
      <p className="meta mt-3">The recording stays in this tab and disappears when you close it.</p>
    </div>
  );
  const heard = v.canHear && (
    <Fold title="What the browser heard" note={v.heard ? `${v.heard.split(/\s+/).length} words` : undefined}><textarea lang="fr" rows={5} aria-label="Transcript of your talk" value={v.heard} onChange={(e) => v.setHeard(e.target.value)} placeholder="Your words appear here as you speak. You can also type them." className="field leading-relaxed" /></Fold>
  );
  const head = (title: string, en: string, fr: string) => <div className="mb-6"><h2 className="h1 mb-3 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{title}</h2><Explain en={en} fr={fr} className="text-ink-2" /></div>;
  const work = (
    <>
      {phase === "prep" && (
        <>
          {head("Prepare", "You get 30 minutes at the exam. Find the theme and the question, then an outline in two or three parts. Notes only, no full sentences.", "Vous avez 30 minutes. Trouvez le thème et la problématique, puis un plan en deux ou trois parties. Des notes, pas de phrases complètes.")}
          <textarea lang="fr" aria-label="Your notes" value={notes} onChange={(e) => { setNotes(e.target.value); if (!prep.on) prep.start(); }} className="field essay" />
        </>
      )}
      {phase === "talk" && (
        <>
          {head("Present your view", "Speak for 5 to 7 minutes: introduce the text and your question, announce the outline, argue, conclude. Glance at your notes, don’t read them.", "Parlez 5 à 7 minutes : présentez le document et la problématique, annoncez le plan, argumentez, concluez. Regardez vos notes sans les lire.")}
          {recorder(talk)}
          <Fold title="Your notes" open><p lang="fr" className="leading-relaxed whitespace-pre-line">{notes}</p></Fold>
          {heard}
        </>
      )}
      {phase === "debate" && (
        <>
          {head("Debate", "The examiner now pushes back. Answer each question aloud in three or four sentences, defend your view, and concede a point when you should.", "L’examinateur réagit. Répondez à voix haute en trois ou quatre phrases, défendez votre point de vue et sachez concéder.")}
          <ol className="rows small">
            {s.qs.slice(0, asked).map((q, i) => (
              <li key={q} className="rowbtn rise"><span className="big">{i + 1}</span><span lang="fr" className="font-semibold">{q}</span>{say ? <button type="button" className="btn-small" aria-label={`Hear question ${i + 1}`} onClick={() => say(q)}>Hear it</button> : <span />}</li>
            ))}
          </ol>
          {asked < s.qs.length && <button type="button" className="btn mt-5" onClick={() => { setAsked(asked + 1); if (!debate.on) debate.start(); }}>Next question</button>}
        </>
      )}
      {phase === "mark" && (
        <>
          {head("Mark yourself", "Listen to yourself once, then fill in the official grid.", "Réécoutez-vous une fois, puis remplissez la grille officielle.")}
          {v.url && <audio controls src={v.url} className="mb-5 w-full" />}
          {heard}
          <div className="h-3" />
          <AskClaude rows={pack.grid.po} kind="talk" subject={`${s.title}\n${s.p.flat().join(" ")}`} text={v.heard || (notes === TEMPLATE ? "" : `(Only the candidate's notes are available)\n${notes}`)} onScores={setGrid} />
          <Grid rows={pack.grid.po} value={grid} onChange={setGrid} />
          <button type="button" className="btn btn-main mt-8 w-full" disabled={!marked} onClick={() => { save(true); if (onMark) onMark(gridTotal(grid, pack.grid.po)); else { toast("Mark saved"); open(null); } }}>Save this mark</button>
        </>
      )}
    </>
  );
  const PHASES: [Phase, string][] = [["prep", "Prepare"], ["talk", "Present"], ["debate", "Debate"], ["mark", "Mark it"]];
  const at = PHASES.findIndex(([x]) => x === phase);
  const t = phase === "prep" ? prep : phase === "talk" ? talk : debate;
  return (
    <Stage key={phase} title={s.en} left={material} right={work} names={["Text", "Your turn"]} start={phase === "prep" ? 0 : 1}
      tabs={PHASES.map(([x, label]) => ({ label, on: x === phase, go: () => go(x) }))}
      timer={phase !== "mark" && <Clock secs={t.secs} limit={LIMIT[phase]} on={t.on} onToggle={t.on ? t.stop : t.start} />}
      action={at < 3 && <button type="button" className="btn btn-main" onClick={() => go(PHASES[at + 1][0])}>Next</button>} />
  );
}
