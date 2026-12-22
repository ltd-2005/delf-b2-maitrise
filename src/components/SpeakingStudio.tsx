import { Mic, Pause, Play, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { clock } from "../lib/dates";
import { useClock } from "../lib/hooks";
import { cx } from "../lib/motion";
import { gridTotal } from "../lib/score";
import { getState, put, today } from "../lib/store";
import type { SpeakingTopic } from "../lib/types";
import { useSay, useVoice } from "../lib/voice";
import { FrenchText } from "./FrenchText";
import { AskClaude, Grid } from "./Marking";
import { PlayerBar } from "./PlayerBar";
import { Split } from "./Split";
import { Explain, Fold, Segmented } from "./ui";

type Phase = "prep" | "talk" | "debate" | "mark";
const LIMIT: Record<string, number> = { prep: 1800, talk: 600, debate: 600 };
const TEMPLATE = "Thème : \nProblématique : \n\nIntroduction : \n\n1. \n   – \n   – \n2. \n   – \n   – \n\nConclusion : ";

function Timer({ phase, t }: { phase: Phase; t: ReturnType<typeof useClock> }) {
  const left = LIMIT[phase] - t.secs;
  return <button type="button" className="btn btn-line" onClick={t.on ? t.stop : t.start}>{t.on ? <Pause size={14} /> : <Play size={14} />}<span className={cx("num", left < 60 && "text-pen")}>{left >= 0 ? clock(left) : `+${clock(-left)}`}</span></button>;
}

export function SpeakingStudio({ s, exam, onMark }: { s: SpeakingTopic; exam?: boolean; onMark?: (n: number) => void }) {
  const pack = usePack();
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
    <div>
      <h3 lang="fr" className="display mb-1 text-[19px] leading-snug font-semibold">{s.title}</h3>
      <p lang="fr" className="mb-4 text-[12px] text-muted">{s.src}</p>
      <FrenchText paras={s.p} english={help} />
      {help && (
        <div className="mt-6">
          <Fold title="Key words" open={phase !== "prep"}><p lang="fr" className="text-[14px] leading-relaxed">{s.words}</p></Fold>
          <Fold title="The question behind the text"><p lang="fr" className="text-[14px] leading-relaxed">{s.prob}</p></Fold>
          <Fold title="Arguments you could use"><ul lang="fr" className="space-y-2 text-[14px] leading-relaxed">{s.args.map((a) => <li key={a}>{a}</li>)}</ul></Fold>
          {track && <Fold title="A model presentation to listen to"><PlayerBar p={p} times={track.t} /><div className="mt-4"><FrenchText paras={track.p} player={p} times={track.t} /></div></Fold>}
          {s.model && <Fold title="A model presentation to read"><FrenchText paras={s.model} /></Fold>}
          <Fold title="Phrases for the oral">
            {pack.phrases.filter((d) => d.skill === "po").map((d) => <div key={d.fr} className="mb-3"><div className="label mb-1">{d.en}</div><ul lang="fr" className="space-y-0.5 text-[13.5px] text-ink-2">{d.items.map(([fr]) => <li key={fr}>{fr}</li>)}</ul></div>)}
          </Fold>
        </div>
      )}
    </div>
  );

  const recorder = (t: ReturnType<typeof useClock>) => (
    <div className="my-4">
      <button type="button" className={cx("btn", v.on ? "!bg-pen !text-white dark:!text-bg" : "btn-primary")} onClick={() => { if (v.on) { v.stop(); t.stop(); } else { t.start(); void v.start(); } }}>
        {v.on ? <Square size={13} fill="currentColor" /> : <Mic size={15} />}{v.on ? "Stop" : v.url ? "Record again" : "Record yourself"}
      </button>
      {v.err && <p className="mt-2 text-[13px] text-pen">{v.err}</p>}
      {v.url && !v.on && <audio controls src={v.url} className="mt-3 w-full" />}
      <p className="mt-2 text-[12px] text-muted">The recording stays in this tab and disappears when you close it.</p>
    </div>
  );
  const heard = v.canHear && (
    <Fold title="What the browser heard" note={v.heard ? `${v.heard.split(/\s+/).length} words` : undefined}><textarea lang="fr" rows={5} aria-label="Transcript of your talk" value={v.heard} onChange={(e) => v.setHeard(e.target.value)} placeholder="Your words appear here as you speak. You can also type them." className="field text-[14px] leading-relaxed" /></Fold>
  );
  const head = (title: string, en: string, fr: string, timer?: ReactNode) => <div className="mb-4"><div className="mb-2 flex items-center justify-between gap-3"><h3 className="display text-[20px] font-semibold">{title}</h3>{timer}</div><Explain en={en} fr={fr} /></div>;
  const work = (
    <div>
      <div className="mb-5"><Segmented label="Stage" value={phase} onChange={go} options={[{ value: "prep", label: "Prepare" }, { value: "talk", label: "Present" }, { value: "debate", label: "Debate" }, { value: "mark", label: "Mark" }]} /></div>
      {phase === "prep" && (
        <div>
          {head("Prepare", "You get 30 minutes at the exam. Find the theme and the question, then an outline in two or three parts. Notes only, no full sentences.", "Vous avez 30 minutes. Trouvez le thème et la problématique, puis un plan en deux ou trois parties. Des notes, pas de phrases complètes.", <Timer phase="prep" t={prep} />)}
          <textarea lang="fr" aria-label="Your notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="field ruled min-h-[420px] resize-y !px-4 !py-0 text-[15px]" />
          <button type="button" className="btn btn-primary mt-4 w-full justify-center" onClick={() => go("talk")}>I’m ready to present</button>
        </div>
      )}
      {phase === "talk" && (
        <div>
          {head("Present", "Speak for 5 to 7 minutes: introduce the text and your question, announce the outline, argue, conclude. Glance at your notes, don’t read them.", "Parlez 5 à 7 minutes : présentez le document et la problématique, annoncez le plan, argumentez, concluez. Regardez vos notes sans les lire.", <Timer phase="talk" t={talk} />)}
          {recorder(talk)}
          <Fold title="Your notes" open><p lang="fr" className="text-[14px] leading-relaxed whitespace-pre-line">{notes}</p></Fold>
          {heard}
          <button type="button" className="btn btn-primary mt-2 w-full justify-center" onClick={() => go("debate")}>On to the debate</button>
        </div>
      )}
      {phase === "debate" && (
        <div>
          {head("Debate", "The examiner now pushes back. Answer each question aloud in three or four sentences, defend your view, and concede a point when you should.", "L’examinateur réagit. Répondez à voix haute en trois ou quatre phrases, défendez votre point de vue et sachez concéder.", <Timer phase="debate" t={debate} />)}
          <ol className="space-y-2.5">
            {s.qs.slice(0, asked).map((q, i) => (
              <li key={q} className="rise card flex items-start gap-3 p-3.5"><span className="num mt-0.5 text-[12.5px] text-muted">{i + 1}</span><span lang="fr" className="min-w-0 flex-1 text-[15px] leading-snug">{q}</span>
                {say && <button type="button" aria-label="Hear the question" onClick={() => say(q)} className="press inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-2 hover:bg-hover"><Volume2 size={16} /></button>}</li>
            ))}
          </ol>
          {asked < s.qs.length && <button type="button" className="btn btn-line mt-3" onClick={() => { setAsked(asked + 1); if (!debate.on) debate.start(); }}>Next question</button>}
          <button type="button" className="btn btn-primary mt-5 w-full justify-center" onClick={() => go("mark")}>Finish and mark it</button>
        </div>
      )}
      {phase === "mark" && (
        <div>
          {head("Mark it", "Listen to yourself once, then fill in the official grid.", "Réécoutez-vous une fois, puis remplissez la grille officielle.")}
          {v.url && <audio controls src={v.url} className="mb-4 w-full" />}
          {heard}
          <AskClaude rows={pack.grid.po} kind="talk" subject={`${s.title}\n${s.p.flat().join(" ")}`} text={v.heard || (notes === TEMPLATE ? "" : `(Only the candidate's notes are available)\n${notes}`)} onScores={setGrid} />
          <Grid rows={pack.grid.po} value={grid} onChange={setGrid} />
          {onMark ? <button type="button" className="btn btn-primary mt-4 w-full justify-center" disabled={!marked} onClick={() => { save(true); onMark(gridTotal(grid, pack.grid.po)); }}>Save this mark</button>
            : <p className="mt-3 text-[12.5px] text-muted">{marked ? "Saved." : "It counts as done once you give it marks."}</p>}
        </div>
      )}
    </div>
  );
  return <Split left={material} right={work} names={["Text", "Speak"]} />;
}
