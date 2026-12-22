import { useEffect, useMemo } from "react";
import { num } from "../components/Questions";
import { Explain, Fold, List, Pair, Section, Segmented, Tick } from "../components/ui";
import { STEPS, chapterOf, type StepId } from "../lib/chapters";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { go } from "../lib/route";
import { useOpen } from "../lib/session";
import { put, setSetting, useMode, useStore } from "../lib/store";
import { both } from "../lib/text";
import type { Skill } from "../lib/types";
import { chapterState, readyList, selfKey, tasks } from "../lib/work";

const mark = (id: string, v: number) => put("self", id, { at: Date.now(), v });

export function ChapterPage({ skill, step }: { skill: Skill; step?: StepId }) {
  const pack = usePack();
  const s = useStore((x) => x);
  const c = chapterOf(skill);
  const { count, now } = chapterState(pack, s, skill);
  const at = step ?? now;
  const pick = (id: StepId) => go({ p: "chapter", skill, step: id }, { replace: true });
  // The address names the step you land on, so Back returns to it.
  useEffect(() => { if (!step) go({ p: "chapter", skill, step: at }, { replace: true, keep: true }); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <p className="meta font-bold">Chapter {c.n}</p>
      <h1 lang="fr" className="h1 mt-1">{c.fr}</h1>
      <p className="lede">{c.lede}</p>
      <div role="tablist" aria-label="Steps" className="steps mt-8">
        {STEPS.map((x, i) => { const [d, of] = count[x.id]; return (
          <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={x.id === at} aria-controls="step" onClick={() => pick(x.id)} className="step">
            <span className="cnt tnum mb-1.5 flex w-full items-center justify-between text-[.86rem] font-bold"><span>{i + 1}</span><span>{x.id === "understand" ? (d ? "Read" : "") : of ? `${d}/${of}` : ""}</span></span>
            <span lang="fr" className="leading-tight font-extrabold">{x.fr}</span><span className="meta mt-0.5 leading-snug">{x.en}</span>
          </button>); })}
      </div>
      <div role="tabpanel" id="step" aria-labelledby={`tab-${at}`} key={at} className="rise">
        {at === "understand" ? <Understand skill={skill} onNext={() => { mark(`${selfKey(pack, skill)}.read`, 1); go({ p: "chapter", skill, step: "prepare" }); }} />
          : at === "prepare" ? <Prepare skill={skill} />
          : at === "practise" ? <Practise skill={skill} /> : <Ready skill={skill} />}
      </div>
    </>
  );
}

function Understand({ skill, onNext }: { skill: Skill; onNext: () => void }) {
  const pack = usePack();
  const c = chapterOf(skill), g = pack.guide?.[skill];
  return (
    <>
      <Section title="The paper at a glance" className="!mt-10">
        {g && <Pair s={g.intro} className="mb-5 max-w-[70ch]" />}
        <dl className="rows">{(g ? g.facts : c.facts).map(([k, v]) => <div key={k} className="grid gap-x-8 gap-y-0.5 px-1 py-3.5 sm:grid-cols-[240px_minmax(0,1fr)]"><dt className="font-bold"><Pair s={k} className="!space-y-0" /></dt><dd><Pair s={v} className="!space-y-0" /></dd></div>)}</dl>
      </Section>
      {g && (
        <>
          <Section title={skill === "po" ? "The two parts, and how you’re marked" : "What you’ll be given"}>
            <ol className="rows small">{g.ex.map(([k, v], i) => <li key={k} className="rowbtn !items-start"><span className="big">{i + 1}</span><span><span className="ttl"><Pair s={k} className="!space-y-0" /></span><Pair s={v} className="mt-2 max-w-[72ch] !space-y-0.5 text-ink-2" /></span></li>)}</ol>
          </Section>
          <Section title="The instructions"><div className="prompt"><Pair s={g.task} /></div></Section>
          <div className="grid gap-x-12 md:grid-cols-2"><Section title="What you learn to do"><List items={g.can} /></Section><Section title="Advice"><List items={g.tips} /></Section></div>
        </>
      )}
      {!g && <Section title="Advice"><List items={pack.strat[skill]} /></Section>}
      <button type="button" className="btn btn-main mt-12" onClick={onNext}>Next: build the skills</button>
    </>
  );
}

function Prepare({ skill }: { skill: Skill }) {
  const pack = usePack();
  const open = useOpen();
  const acts = useStore((s) => s.acts);
  const list = useMemo(() => pack.acts.filter((a) => a.skill === skill), [pack, skill]);
  const stages = useMemo(() => { const m = new Map<string, typeof list>(); for (const a of list) m.set(a.stage, [...(m.get(a.stage) ?? []), a]); return [...m]; }, [list]);
  const next = list.find((a) => !acts[a.id]);
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="btn btn-main" onClick={() => (next ? open({ k: "act", id: next.id }) : go({ p: "chapter", skill, step: "practise" }))}>{!next ? "Next: exam tasks" : next === list[0] ? "Start" : "Carry on"}</button>
        <span className="meta">{next ? next.en : "Every activity is done."}</span>
      </div>
      {stages.map(([stage, of], i) => (
        <Section key={stage} title={<span lang="fr">{i + 1}. {stage}</span>} sub={pack.stages?.[stage]} action={<span className="meta tnum font-bold">{of.filter((a) => acts[a.id]).length}/{of.length}</span>}>
          <div className="rows small">{of.map((a) => { const r = acts[a.id]; return (
            <button key={a.id} type="button" className="rowbtn" onClick={() => open({ k: "act", id: a.id })}>
              <span className="big">{a.n}</span>
              <span className="min-w-0"><span className="ttl block">{a.en}</span><span lang="fr" className="meta block">{a.fr}</span></span>
              <Score r={r && [r.ok, r.of]} next={a === next} />
            </button>); })}
          </div>
        </Section>
      ))}
    </>
  );
}

const Score = ({ r, next, draft }: { r?: [number, number]; next?: boolean; draft?: boolean }) => (
  <span className={cx("tnum text-right font-bold whitespace-nowrap", r ? (r[0] / r[1] >= 0.6 ? "text-good" : "text-bad") : next ? "text-accent" : "text-muted")}>{r ? `${num(r[0])}/${num(r[1])}` : draft ? "Draft" : next ? "Next" : ""}</span>
);

function Practise({ skill }: { skill: Skill }) {
  const pack = usePack();
  const open = useOpen();
  const s = useStore((x) => x);
  const guided = useMode() === "guided";
  const list = tasks(pack, s, skill);
  const next = list.find((t) => !t.done);
  const quiz = skill === "co" || skill === "ce";
  return (
    <>
      <div className="rows mt-9">{list.map((t, i) => (
        <button key={t.id} type="button" className="rowbtn" onClick={() => open(t.open)}>
          <span className="big">{i + 1}</span>
          <span className="min-w-0"><span className="ttl block">{t.title}</span><span lang="fr" className="meta block">{t.sub}</span><span className="meta block">{t.tag}</span></span>
          <Score r={t.mark} next={t === next} draft={t.draft} />
        </button>))}
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="btn btn-main" onClick={() => (next ? open(next.open) : go({ p: "chapter", skill, step: "ready" }))}>{next ? `Start exercise ${list.indexOf(next) + 1}` : "Next: am I ready?"}</button>
        <span className="meta max-w-[56ch]">{quiz ? "Allow about 30 minutes, then read the explanation of every mistake." : skill === "pe" ? "Allow one hour, then mark your text on the exam grid beside a model answer." : "Allow 50 minutes: prepare, present, debate, then mark yourself on the exam grid."}</span>
      </div>
      {quiz && <div className="mt-5 max-w-[520px]"><Tick on={guided} onChange={(v) => setSetting("mode", v ? "guided" : "exam")}><span className="block font-bold">Check each answer as I go</span><span className="meta">Off means exam conditions: a clock, no hints, and results at the end.</span></Tick></div>}
    </>
  );
}

function Ready({ skill }: { skill: Skill }) {
  const pack = usePack();
  const open = useOpen();
  const self = useStore((s) => s.self);
  const g = pack.guide?.[skill];
  const list = readyList(pack, skill);
  const yes = list.filter((x) => self[x.id]?.v === 2).length;
  const decks = pack.phrases.filter((d) => d.skill === skill || (skill === "co" && d.skill === "abr"));
  return (
    <>
      <Section title={<span lang="fr">Je suis prêt(e) ?</span>} sub="Answer honestly. What isn’t a yes yet is what to go back to." action={<span className="meta tnum font-bold">{yes} of {list.length} yes</span>} className="!mt-10">
        <ul className="rows">{list.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-1 py-4"><Pair s={x.s} className="min-w-0 flex-1 basis-[320px] !space-y-0.5 font-semibold" />
            <Segmented label={both(x.s)[1]} value={self[x.id]?.v ?? -1} onChange={(v) => mark(x.id, v)} options={[{ value: 0, label: "Not yet" }, { value: 1, label: "Sometimes" }, { value: 2, label: "Yes" }]} /></li>))}
        </ul>
      </Section>
      <Section title="Phrases to know" sub="Open a list to read it, or practise it as cards.">
        {decks.map((d) => <Fold key={d.fr} title={<span lang="fr">{d.fr}</span>} note={d.items.length}>
          <dl className="divide-y divide-line">{d.items.map(([fr, en]) => <div key={fr} className="grid gap-x-8 py-2.5 sm:grid-cols-2"><dt lang="fr" className="font-semibold">{fr}</dt><dd className="text-muted">{en}</dd></div>)}</dl>
          <button type="button" className="btn mt-4" onClick={() => open({ k: "cards", deck: `p:${d.skill}:${d.fr}` })}>Practise as cards</button>
        </Fold>)}
      </Section>
      {g && <div className="grid gap-x-12 md:grid-cols-2"><Section title={<span lang="fr">Grammaire</span>} sub="Points to revise"><List items={g.gram} /></Section><Section title={skill === "pe" || skill === "po" ? "How texts and talks work" : "Know the documents"}><List items={g.culture} /></Section></div>}
      <Section title={<span lang="fr">Stratégies</span>} sub="Habits that win points"><List items={pack.strat[skill]} /></Section>
      {g && <div className="grid gap-x-12 md:grid-cols-2">
        <Section title={<span lang="fr">Avant l’examen</span>} sub="Tick off what you’ve done"><div className="space-y-2">{g.before.map((x, i) => { const id = `${selfKey(pack, skill)}.b${i}`, [fr, en] = both(x); return <Tick key={id} on={self[id]?.v === 1} onChange={(v) => mark(id, v ? 1 : 0)}><Explain fr={fr} en={en} className="!space-y-0.5" /></Tick>; })}</div></Section>
        <Section title={<span lang="fr">Le jour de l’examen</span>} sub="On the day"><List items={g.day} /></Section>
      </div>}
      <button type="button" className="btn btn-main mt-12" onClick={() => go(skill === "po" ? { p: "mocks" } : { p: "chapter", skill: ({ co: "ce", ce: "pe", pe: "po" } as const)[skill] })}>{skill === "po" ? "Next: the mock exams" : `Next: chapter ${chapterOf(skill).n + 1}`}</button>
    </>
  );
}
