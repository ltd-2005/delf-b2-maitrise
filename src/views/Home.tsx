import { useMemo } from "react";
import { AddCourse } from "../components/AddCourse";
import { newToday } from "../components/CardsSession";
import { dueRedo } from "../components/RedoSession";
import { To } from "../components/Shell";
import { Fold, Meter, Section } from "../components/ui";
import { CHAPTERS, STEPS } from "../lib/chapters";
import { hasBook, pickCourse } from "../lib/content";
import { addDays, daysBetween, hours, longDate } from "../lib/dates";
import { deal, decks } from "../lib/decks";
import { mocksOf } from "../lib/mocks";
import { SKILLS, SKILL_NAME, isStudyDay } from "../lib/plan";
import { useOpen } from "../lib/session";
import type { Route } from "../lib/route";
import { queue } from "../lib/srs";
import { setSetting, today } from "../lib/store";
import { usePlan } from "../lib/use-plan";
import { chapterState } from "../lib/work";

export function Home() {
  const { pack, state, exam, week, done, plan, items } = usePlan();
  const open = useOpen();
  const t = today();
  const left = daysBetween(t, exam);
  const mine = plan[0]?.date === t ? plan[0].items : [];
  const list = [...mine, ...items.filter((i) => done(i.id) === t && !mine.includes(i))];
  const todo = list.filter((i) => !done(i.id));
  const next = todo[0] ?? plan.flatMap((d) => d.items).find((i) => !done(i.id));
  const deck = useMemo(() => deal(decks(pack, state.units)).map((f) => f.id), [pack, state.units]);
  const cards = queue(deck, state.cards, t, newToday()).length;
  const redo = dueRedo(pack, state.redo).length;
  const mins = todo.reduce((n, i) => n + i.min, 0);
  const rest = !isStudyDay(t, week);
  const mocks = mocksOf(pack), nMocks = mocks.length;
  const sat = mocks.reduce((m, n) => m + SKILLS.filter((k) => state.mocks[`${n}:${k}`]).length, 0);
  const quick = pack.extra.sets.find((s) => !state.acts[s.id]);

  return (
    <>
      <h1 className="h1">{left > 1 ? `${left} days to the exam` : left === 1 ? "The exam is tomorrow" : left === 0 ? "It’s exam day" : "Set your next exam date"}</h1>
      <p className="lede">{left < 0 ? "The last date has passed. Change it below and the plan starts again." : left <= 2 ? "Rest, look over your cards and sleep well. The work is done." : "Work through the five chapters, or follow today’s plan. Your progress is saved on this device."}</p>
      {hasBook() && <button type="button" className="textbtn mt-3" onClick={() => pickCourse(pack.id === "book" ? "open" : "book")}>{pack.id === "book" ? "You’re in your book. Open the original course" : "You’re in the original course. Open your book"}</button>}
      {!pack.guide && <AddCourse why="old" />}

      {next && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[12px] border border-accent bg-accent-soft px-6 py-5">
          <div className="min-w-0 flex-1 basis-[300px]">
            <p className="meta">{todo.length ? "Next for today" : list.length ? "Today’s list is done. If you want more" : rest ? "Rest day. If you want to work anyway" : "Next"}</p>
            <p className="mt-0.5 text-[1.25rem] leading-snug font-extrabold tracking-tight">{next.title}</p>
            <p className="meta tnum mt-0.5">{next.kind === "mock" ? "" : `${SKILL_NAME[next.skill]}, `}{next.min} min</p>
          </div>
          <button type="button" className="btn btn-main" onClick={() => open(next.open)}>{state.settings.seen ? "Carry on" : "Start"}</button>
        </div>
      )}
      {list.length > 0 && (
        <Fold id="today" title="Today’s plan" note={todo.length ? `${todo.length} left, ${hours(mins)}` : "done"} className="mt-3">
          <div className="rows small">{list.map((x, i) => (
            <button key={x.id} type="button" className="rowbtn" onClick={() => open(x.open)}><span className="big">{i + 1}</span><span className="min-w-0"><span className="ttl block">{x.title}</span><span className="meta tnum">{SKILL_NAME[x.skill]}, {x.min} min</span></span><span className="font-bold text-good">{done(x.id) ? "Done" : ""}</span></button>))}
          </div>
        </Fold>
      )}

      <h2 className="h2 mt-10 mb-3">Got a few minutes?</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Short to={{ p: "review" }} title="Flashcards" text={cards ? `${cards} for today` : "Nothing due today"} />
        <Short to={{ p: "quiz" }} title="Random quiz" text="10 to 75 questions, always shuffled" />
        {redo ? <Short to={{ p: "work", o: { k: "redo" } }} title="Second chances" text={`${redo} missed question${redo === 1 ? "" : "s"} back`} />
          : quick && <Short to={{ p: "work", o: { k: "set", id: quick.id } }} title="Quick exercise" text={quick.en} />}
      </div>

      <h2 className="h2 mt-10 mb-3">The course</h2>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {CHAPTERS.map((c) => {
          const st = chapterState(pack, state, c.skill), step = STEPS.find((x) => x.id === st.now)!;
          return (
            <section key={c.skill} className="tile">
              <p className="meta tnum mb-2 font-bold">Chapter {c.n}</p>
              <h2 lang="fr">{c.fr}</h2>
              <p className="tnum mt-3 mb-2.5 text-ink-2">{st.done ? <>{st.done} of {st.of} exercises. Now: <span lang="fr" className="font-semibold">{step.fr}</span></> : st.of ? `${st.of} exercise${st.of === 1 ? "" : "s"}, not started` : "Not in this course"}</p>
              <Meter value={st.of ? st.done / st.of : 0} label={`${c.en} done`} className="mb-6" />
              <To to={{ p: "chapter", skill: c.skill }} className="btn btn-main mt-auto self-start">Go to {c.en}</To>
            </section>
          );
        })}
        <section className="tile md:col-span-2">
          <p className="meta tnum mb-2 font-bold">Chapter 5</p>
          <h2 lang="fr">Épreuves blanches</h2>
          <p className="tnum mt-3 mb-2.5 text-ink-2">{sat ? `${sat} of ${4 * nMocks} papers sat` : "Two complete exams, not started"}</p>
          <Meter value={sat / (4 * nMocks || 1)} label="Mock exams done" className="mb-6" />
          <To to={{ p: "mocks" }} className="btn btn-main mt-auto self-start">Go to Mock exams</To>
        </section>
      </div>

      <Section title="Your exam" sub={state.settings.exam ? `${longDate(exam)}. The plan reshapes itself around this date, and around any day you skip.` : "I guessed three months from your first visit. Put in the real date and the plan reshapes itself."}>
        <div className="grid max-w-[640px] gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-1.5 block font-bold">Exam date</span><input type="date" className="field tnum" value={exam} min={addDays(t, 1)} onChange={(e) => e.target.value && setSetting("exam", e.target.value)} /></label>
          <label className="block"><span className="mb-1.5 block font-bold">Study days</span><select className="field" value={week} onChange={(e) => setSetting("week", +e.target.value)}><option value={5}>5 a week, weekends off</option><option value={6}>6 a week, Sundays off</option><option value={7}>Every day</option></select></label>
        </div>
      </Section>
    </>
  );
}

const Short = ({ to, title, text }: { to: Route; title: string; text: string }) => (
  <To to={to} className="panel block px-5 py-4 transition-colors hover:border-ink"><span className="block text-[1.1rem] font-extrabold tracking-tight">{title}</span><span className="meta tnum">{text}</span></To>
);
