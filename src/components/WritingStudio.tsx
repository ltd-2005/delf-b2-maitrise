import { Eye, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePack } from "../lib/content";
import { clock } from "../lib/dates";
import { useClock } from "../lib/hooks";
import { checkLetter } from "../lib/letter";
import { gridTotal } from "../lib/score";
import { cx } from "../lib/motion";
import { put, today, getState } from "../lib/store";
import { countWords } from "../lib/text";
import type { WritingTask } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { AskClaude, Grid } from "./Marking";
import { Split } from "./Split";
import { Chip, Explain, Fold, OkIcon, Reveal, toast } from "./ui";

const HOUR = 3600;

export function WritingStudio({ w, exam, onMark }: { w: WritingTask; exam?: boolean; onMark?: (score: number) => void }) {
  const pack = usePack();
  const old = getState().works[w.id];
  const [text, setText] = useState(old?.text ?? "");
  const [grid, setGrid] = useState<number[] | undefined>(old?.grid);
  const [done, setDone] = useState(!!old?.on);
  const [model, setModel] = useState(false);
  const timer = useClock(old?.secs ?? 0);
  const area = useRef<HTMLTextAreaElement>(null);
  const words = countWords(text);
  const checks = checkLetter(text, w.kind === "lettre");
  const left = HOUR - timer.secs;
  const live = useRef({ text, secs: timer.secs, grid, done });
  live.current = { text, secs: timer.secs, grid, done };

  const save = () => {
    const s = live.current, was = getState().works[w.id];
    if (!s.text && !was) return;
    if (was && was.text === s.text && Math.abs(was.secs - s.secs) < 1 && JSON.stringify(was.grid) === JSON.stringify(s.grid) && !!was.on === s.done) return;
    put("works", w.id, { at: Date.now(), text: s.text, secs: Math.round(s.secs), grid: s.grid, on: s.done ? was?.on ?? today() : undefined });
  };
  useEffect(() => { const t = setTimeout(save, 700); return () => clearTimeout(t); }, [text, grid, done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => save(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const insert = (s: string) => {
    const el = area.current;
    if (!el) return;
    const a = el.selectionStart, b = el.selectionEnd, pre = text.slice(0, a);
    const add = (pre && !/\s$/.test(pre) ? " " : "") + s.replace(/\s*\/.*$/, "").replace(/…/g, "").trim() + " ";
    setText(pre + add + text.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + add.length, a + add.length); });
  };
  const help = !exam || done;
  const decks = pack.phrases.filter((d) => d.skill === "pe");
  const [deck, setDeck] = useState(0);

  const material = (
    <div>
      <div className="label mb-1.5">The task</div>
      <p lang="fr" className="fr mb-5 font-medium">{w.subject}</p>
      {w.doc && <article className="mb-5 rounded-xl border border-line bg-surface p-4"><h3 lang="fr" className="display mb-2 text-[16px] font-semibold">{w.doc.title}</h3><FrenchText paras={w.doc.p} english={help} />{w.doc.src && <p lang="fr" className="mt-2 text-[12px] text-muted">{w.doc.src}</p>}</article>}
      {help && (
        <>
          {w.tips.length > 0 && <Fold title="What the task wants from you" open><ul className="space-y-2.5">{w.tips.map(([en, fr]) => <li key={en}><Explain en={en} fr={fr} /></li>)}</ul></Fold>}
          <Fold title="A plan that works" open={!old}><ol lang="fr" className="space-y-1.5 text-[14px]">{w.plan.map((p, i) => <li key={p} className="flex gap-2"><span className="num text-muted">{i + 1}</span>{p}</li>)}</ol></Fold>
          <Fold title="Phrases to borrow" note="tap to insert">
            <div className="mb-3 flex flex-wrap gap-1.5">{decks.map((d, i) => <Chip key={d.fr} on={i === deck} onClick={() => setDeck(i)}>{d.en}</Chip>)}</div>
            <ul>{decks[deck]?.items.map(([fr, en]) => <li key={fr}><button type="button" onClick={() => insert(fr)} className="row !mx-0 flex w-full flex-col py-1.5 text-left hover:bg-hover"><span lang="fr" className="text-[14px]">{fr}</span><span className="text-[12px] text-muted">{en}</span></button></li>)}</ul>
          </Fold>
          {model ? <div className="rise"><div className="label mb-2">Model answer · <span className="num">{w.words}</span> words</div><FrenchText paras={w.model} /></div>
            : <button type="button" className="btn btn-line" onClick={() => setModel(true)}><Eye size={15} />{done ? "Read the model answer" : "Show the model answer anyway"}</button>}
        </>
      )}
    </div>
  );
  const work = (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-line" onClick={timer.on ? timer.stop : timer.start}>{timer.on ? <Pause size={14} /> : <Play size={14} />}<span className={cx("num", left < 300 && "text-pen")}>{left >= 0 ? clock(left) : `+${clock(-left)}`}</span></button>
        <span className="text-[12px] text-muted">{timer.on ? "of one hour" : "Starts when you type"}</span>
        <span className={cx("num ml-auto text-[13px]", words >= 250 ? "font-semibold text-good" : "text-muted")}>{words} / 250 words</span>
      </div>
      <textarea ref={area} lang="fr" spellCheck={help} aria-label="Your text" value={text} onChange={(e) => { setText(e.target.value); if (!timer.on && !done) timer.start(); }} placeholder="Madame, Monsieur,…"
        className="field ruled min-h-[420px] resize-y !px-4 !py-0 text-[15.5px]" rows={14} />
      <ul className="mt-3 space-y-1.5">
        {checks.map((c, i) => <li key={i} className="flex items-start gap-2"><span className={cx("mt-[3px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-good-soft text-good" : "bg-hover text-muted")}>{c.ok ? <OkIcon size={10} /> : <span className="h-1 w-1 rounded-full bg-current" />}</span><Explain en={c.en} fr={c.fr} className="!space-y-0 !text-[12.5px]" /></li>)}
      </ul>
      {!done && <button type="button" className="btn btn-primary mt-4 w-full justify-center" disabled={words < 30} onClick={() => { setDone(true); timer.stop(); toast("Finished. Now mark it."); }}>Finish and mark it</button>}
      <Reveal show={done}>
        <div className="mt-6">
          <h3 className="display mb-3 text-[20px] font-semibold">Mark it on the official grid</h3>
          <AskClaude rows={pack.grid.pe} kind="letter" subject={w.subject} text={text} onScores={(g) => setGrid(g)} />
          <Grid rows={pack.grid.pe} value={grid} onChange={setGrid} note="Compare with the model answer first, then be strict: half points exist for a reason." />
          {onMark && <button type="button" className="btn btn-primary mt-4 w-full justify-center" onClick={() => { save(); onMark(gridTotal(grid, pack.grid.pe)); }}>Save this mark</button>}
        </div>
      </Reveal>
    </div>
  );
  return <Split left={material} right={work} names={["Task", "Write"]} />;
}
