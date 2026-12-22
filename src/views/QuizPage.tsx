import { useState } from "react";
import { dueRedo } from "../components/RedoSession";
import { Meter, Section, Segmented } from "../components/ui";
import { usePack } from "../lib/content";
import { shortDate } from "../lib/dates";
import { cx } from "../lib/motion";
import { KIND_NAME, SIZES, bankSize, getRun, minutes, newRun, setRun, type Mix } from "../lib/quiz";
import { useOpen } from "../lib/session";
import { setSetting, useStore } from "../lib/store";

const CATS: [string[], string][] = [[["gram"], "Grammar"], [["voc"], "Vocabulary"], [["link", "reg"], "Linking ideas and tone"], [["exam"], "Exam know-how"]];

export function QuizPage() {
  const pack = usePack();
  const open = useOpen();
  const acts = useStore((s) => s.acts), redo = useStore((s) => s.redo), set = useStore((s) => s.settings);
  const kind = (set.quizkind?.v as Mix) ?? "mix", size = (set.quizsize?.v as number) ?? 10, check = set.quizcheck?.v !== "end";
  const [run] = useState(getRun);
  const going = run && run.n < run.qs.length ? run : null;
  const again = dueRedo(pack, redo).length;
  const was = acts[`quiz:${kind}`];
  const start = () => { setRun(newRun(pack, kind, size, check)); open({ k: "quiz" }); };
  return (
    <>
      <h1 className="h1">Quiz</h1>
      <p className="lede">Questions with one right answer out of three, any time you have a few minutes. Every quiz is shuffled, and what you got wrong comes back sooner.</p>
      <section className="panel mt-8 px-5 py-6 sm:px-8 sm:py-8">
        <h2 className="h2">Random quiz</h2>
        <div className="mt-5 flex flex-wrap gap-x-10 gap-y-5">
          <div className="min-w-0 max-w-full max-sm:w-full max-sm:[&_.seg]:grid max-sm:[&_.seg]:grid-cols-2"><p className="mb-1.5 font-bold">About</p><Segmented<Mix> label="What the quiz is about" value={kind} onChange={(v) => setSetting("quizkind", v)} options={(["mix", "voc", "gram", "read"] as const).map((k) => ({ value: k, label: KIND_NAME[k] }))} /></div>
          <div className="min-w-0 max-w-full"><p className="mb-1.5 font-bold">Questions</p><Segmented<number> label="How many questions" value={size} onChange={(v) => setSetting("quizsize", v)} options={SIZES.map((n) => ({ value: n, label: String(n) }))} /></div>
          <div className="min-w-0 max-w-full"><p className="mb-1.5 font-bold">Answers</p><Segmented label="When to see the answers" value={check ? "each" : "end"} onChange={(v) => setSetting("quizcheck", v)} options={[{ value: "each", label: "After each" }, { value: "end", label: "At the end" }]} /></div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" className="btn btn-main" onClick={start}>Start the quiz</button>
          {going && <button type="button" className="btn" onClick={() => open({ k: "quiz" })}>Carry on at {going.n + 1} of {going.qs.length}</button>}
          <span className="meta tnum">About {minutes(kind, size)} minutes, drawn from {bankSize(pack, kind)} questions.{was && ` Last time ${was.ok}/${was.of}, ${shortDate(was.on)}.`}</span>
        </div>
      </section>

      {again > 0 && <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-accent bg-accent-soft px-6 py-5"><div className="min-w-0 flex-1 basis-[280px]"><h2 className="h2">Second chances</h2><p className="mt-1 text-ink-2">{again === 1 ? "One question" : `${again} questions`} you missed in an exercise {again === 1 ? "is" : "are"} back.</p></div><button type="button" className="btn btn-main" onClick={() => open({ k: "redo" })}>Try {again === 1 ? "it" : "them"} again</button></div>}

      <Section title="Quick exercises" sub="Eight questions on one point, two or three minutes each. You see the explanation after every answer.">
        {CATS.map(([c, name]) => {
          const l = pack.extra.sets.filter((s) => c.includes(s.cat)), done = l.filter((s) => acts[s.id]).length;
          return l.length > 0 && (
            <div key={name} className="mt-8 first:mt-0">
              <div className="mb-3 flex items-center gap-4"><h3 className="text-[1.15rem] font-extrabold">{name}</h3><Meter value={done / l.length} label={`${name} done`} className="max-w-[160px] flex-1" /><span className="meta tnum font-bold">{done}/{l.length}</span></div>
              <div className="rows small md:grid md:grid-cols-2 md:gap-x-10">{l.map((s, i) => { const r = acts[s.id]; return (
                <button key={s.id} type="button" className="rowbtn" onClick={() => open({ k: "set", id: s.id })}><span className="big">{i + 1}</span><span className="min-w-0"><span className="ttl block">{s.en}</span><span lang="fr" className="meta block">{s.fr}</span></span>
                  <span className={cx("tnum font-bold", r && (r.ok / r.of >= 0.6 ? "text-good" : "text-bad"))}>{r ? `${r.ok}/${r.of}` : ""}</span></button>); })}</div>
            </div>);
        })}
      </Section>
    </>
  );
}
