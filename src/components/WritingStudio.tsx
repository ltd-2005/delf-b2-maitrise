import { useEffect, useRef, useState } from "react";
import { usePack } from "../lib/content";
import { useClock } from "../lib/hooks";
import { checkLetter } from "../lib/letter";
import { cx } from "../lib/motion";
import { gridTotal } from "../lib/score";
import { useOpen } from "../lib/session";
import { getState, put, today } from "../lib/store";
import { countWords } from "../lib/text";
import type { WritingTask } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { AskClaude, Grid } from "./Marking";
import { Clock, Stage } from "./Stage";
import { Check, Explain, Fold, Segmented, toast } from "./ui";

const HOUR = 3600;

export function WritingStudio({ w, exam, onMark }: { w: WritingTask; exam?: boolean; onMark?: (score: number) => void }) {
  const pack = usePack();
  const open = useOpen();
  const old = getState().works[w.id];
  const [text, setText] = useState(old?.text ?? "");
  const [grid, setGrid] = useState<number[] | undefined>(old?.grid);
  const [done, setDone] = useState(!!old?.on);
  const [tab, setTab] = useState<"write" | "mark">("write");
  const [read, setRead] = useState<"mine" | "model">("mine");
  const [deck, setDeck] = useState(0);
  const timer = useClock(old?.secs ?? 0);
  const area = useRef<HTMLTextAreaElement>(null);
  const words = countWords(text);
  const checks = checkLetter(text, w.kind === "lettre");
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
    const add0 = s.replace(/\s*\/.*$/, "").replace(/…/g, "").trim() + " ";
    const el = area.current, a = el?.selectionStart ?? text.length, b = el?.selectionEnd ?? text.length, pre = text.slice(0, a);
    const add = (pre && !/\s$/.test(pre) ? " " : "") + add0;
    setText(pre + add + text.slice(b));
    toast("Added to your text");
    requestAnimationFrame(() => el?.setSelectionRange(a + add.length, a + add.length));
  };
  const help = !exam || done;
  const decks = pack.phrases.filter((d) => d.skill === "pe");
  const finish = () => { setDone(true); timer.stop(); setRead("mine"); setTab("mark"); };

  const task = (
    <>
      <div className="prompt mb-7"><p lang="fr" className="fr font-semibold">{w.subject}</p></div>
      {w.doc && <article className="mb-7"><h2 lang="fr" className="h2 mb-3">{w.doc.title}</h2><FrenchText paras={w.doc.p} english={help} />{w.doc.src && <p lang="fr" className="meta mt-3">{w.doc.src}</p>}</article>}
      {help && (
        <>
          {w.tips.length > 0 && <Fold title="What the task wants from you" open={!old}><ul className="space-y-4">{w.tips.map(([en, fr]) => <li key={en}><Explain en={en} fr={fr} /></li>)}</ul></Fold>}
          <Fold title="A plan that works"><ol lang="fr" className="space-y-2.5">{w.plan.map((p, i) => <li key={p} className="flex gap-3"><span className="tnum font-bold text-muted">{i + 1}</span>{p}</li>)}</ol></Fold>
          <Fold title="Phrases to borrow" note="tap one to add it">
            <select aria-label="Kind of phrase" className="field mb-3" value={deck} onChange={(e) => setDeck(+e.target.value)}>{decks.map((d, i) => <option key={d.fr} value={i}>{d.fr} · {d.en}</option>)}</select>
            <ul className="divide-y divide-line">{decks[deck]?.items.map(([fr, en]) => <li key={fr}><button type="button" onClick={() => insert(fr)} className="block w-full rounded-md px-2 py-2.5 text-left hover:bg-sunk"><span lang="fr" className="block font-semibold">{fr}</span><span className="meta">{en}</span></button></li>)}</ul>
          </Fold>
        </>
      )}
      {!help && <p className="meta">The plan, the phrases and the model answer open once you finish, as in a real exam.</p>}
    </>
  );
  const write = (
    <>
      <div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="h2">Your text</h2><span className={cx("tnum font-bold", words >= 250 ? "text-good" : "text-muted")}>{words} / 250 words</span></div>
      <textarea ref={area} lang="fr" spellCheck={help} aria-label="Your text" value={text} onChange={(e) => { setText(e.target.value); if (!timer.on && !done) timer.start(); }} placeholder="Écrivez ici…" className="field essay" />
      <h3 className="mt-7 mb-3 font-bold">Before you finish</h3>
      <ul className="space-y-3">{checks.map((c, i) => <li key={i} className="flex items-start gap-3"><span className="tick !h-[22px] !w-[22px]" data-on={c.ok || undefined}>{c.ok && <Check size={12} />}</span><Explain en={c.en} fr={c.fr} className="!space-y-0" /></li>)}</ul>
    </>
  );
  const compare = (
    <>
      <div className="mb-5"><Segmented label="Read" value={read} onChange={setRead} options={[{ value: "mine", label: "Your text" }, { value: "model", label: "Model answer" }]} /></div>
      {read === "mine" ? <p lang="fr" className="fr whitespace-pre-line">{text || "Nothing written yet."}</p> : <><p className="meta tnum mb-3">{w.words} words</p><FrenchText paras={w.model} /></>}
    </>
  );
  const marks = (
    <>
      <h2 className="h1 mb-2 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">Mark it on the official grid</h2>
      <p className="mb-6 text-ink-2">Read the model answer beside your own text, then be strict. Half points exist for a reason.</p>
      <AskClaude rows={pack.grid.pe} kind="letter" subject={w.subject} text={text} onScores={setGrid} />
      <Grid rows={pack.grid.pe} value={grid} onChange={setGrid} />
      <button type="button" className="btn btn-main mt-8 w-full" disabled={!grid} onClick={() => { save(); if (onMark) onMark(gridTotal(grid, pack.grid.pe)); else { toast("Mark saved"); open(null); } }}>Save this mark</button>
    </>
  );
  return (
    <Stage key={tab} title={w.en} left={tab === "write" ? task : compare} right={tab === "write" ? write : marks} names={tab === "write" ? ["Task", "Your text"] : ["Compare", "Grid"]} start={tab === "mark" ? 1 : 0}
      tabs={[{ label: "Write", on: tab === "write", go: () => setTab("write") }, { label: "Mark it", on: tab === "mark", off: !done, go: () => { timer.stop(); setTab("mark"); } }]}
      timer={<Clock secs={timer.secs} limit={HOUR} on={timer.on} onToggle={timer.on ? timer.stop : timer.start} />}
      action={tab === "write" && <button type="button" className="btn btn-main" disabled={words < 30} onClick={finish}>Finish</button>} />
  );
}
