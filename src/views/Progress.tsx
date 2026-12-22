import { useRef, useState } from "react";
import { AddCourse } from "../components/AddCourse";
import { num } from "../components/Questions";
import { To } from "../components/Shell";
import { Confirm, Empty, Meter, Section, Segmented, toast } from "../components/ui";
import { CHAPTERS } from "../lib/chapters";
import { claudeDownloads } from "../lib/claude";
import { hasBook, hasFile, pickCourse, type CourseId } from "../lib/content";
import { removeCourse } from "../lib/course";
import { addDays, daysBetween, hours, iso, longDate, parse, shortDate } from "../lib/dates";
import { cx } from "../lib/motion";
import { mockName, mocksOf } from "../lib/mocks";
import { SKILL_NAME, streak } from "../lib/plan";
import { gridTotal } from "../lib/score";
import { useOpen } from "../lib/session";
import { estimate, share } from "../lib/stats";
import { exportState, importState, setSetting, today, useExplain, useSync, type Explain } from "../lib/store";
import type { Open, Skill } from "../lib/types";
import { usePlan } from "../lib/use-plan";

export function Progress() {
  const { pack, state, exam, items, done } = usePlan();
  const open = useOpen();
  const explain = useExplain();
  const sync = useSync();
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const [swap, setSwap] = useState(false);
  const [more, setMore] = useState(false);
  const t = today(), mocks = mocksOf(pack);
  const total = Object.values(state.days).reduce((n, d) => n + d.v, 0);
  const est = CHAPTERS.map((c) => estimate(pack, state, c.skill));
  const sum = est.every((e) => e !== null) ? est.reduce<number>((n, e) => n + (e ?? 0), 0) : null;
  const all = share(items, done);
  const run = streak(state.days, t);
  const start = String(state.settings.start?.v ?? t);
  const from = addDays(start, -((parse(start).getDay() + 6) % 7));
  const weeks = Math.min(20, Math.ceil((daysBetween(from, exam > t ? exam : t) + 1) / 7));

  const past: { at: number; title: string; skill: Skill; mark: [number, number]; open: Open }[] = [
    ...pack.units.flatMap((u) => { const r = state.units[u.id]; return r ? [{ at: r.at, title: u.en, skill: u.skill as Skill, mark: [r.right, r.of] as [number, number], open: { k: "unit", id: u.id } as Open }] : []; }),
    ...(["pe", "po"] as const).flatMap((k) => (k === "pe" ? pack.writing : pack.speaking).flatMap((w) => { const r = state.works[w.id]; return r?.grid && !w.id.startsWith("m") ? [{ at: r.at, title: w.en, skill: k as Skill, mark: [gridTotal(r.grid, pack.grid[k]), 25] as [number, number], open: { k: k === "pe" ? "write" : "speak", id: w.id } as Open }] : []; })),
    ...Object.entries(state.mocks).filter(([id]) => mocks.includes(+id[0])).map(([id, r]) => ({ at: r.at, title: mockName(+id[0]), skill: id.slice(2) as Skill, mark: [r.score, 25] as [number, number], open: { k: "mock", n: +id[0], part: id.slice(2) as Skill } as Open })),
  ].sort((a, b) => b.at - a.at);

  const save = async () => {
    const name = `delf-b2-progress-${t}.json`, data = exportState();
    const d = await Promise.race([claudeDownloads(), new Promise<null>((r) => setTimeout(() => r(null), 1500))]);
    try {
      if (d) await d.save({ filename: name, data });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      toast("Copy saved");
    } catch { setErr("The copy couldn’t be saved."); }
  };
  const load = async (f?: File) => { if (!f) return; setErr(""); try { importState(await f.text()); toast("Progress added"); } catch { setErr("That file isn’t a progress copy from this app."); } };

  return (
    <>
      <div className="grid items-center gap-x-14 gap-y-6 md:grid-cols-[auto_minmax(0,1fr)]">
        <div><div className="tnum text-[clamp(4.6rem,3rem+7vw,8rem)] leading-[.9] font-extrabold tracking-[-.05em]">{sum === null ? `${Math.round(all.frac * 100)}%` : num(sum)}</div><p className="meta mt-3 font-bold">{sum === null ? "of the course done" : "estimated mark out of 100"}</p></div>
        <div>
          <h1 className="h1 !text-[clamp(1.6rem,1.2rem+1.4vw,2.2rem)]">{sum === null ? "Your mark appears once each skill has one marked exercise." : sum >= 50 && est.every((e) => e! >= 5) ? "You’d pass today." : "Not a pass yet."}</h1>
          <p className="lede">It comes from your latest exercises, so it moves with you. A pass is 50, with at least 5 in every paper.</p>
          <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-1">{[...(sum === null ? [] : [["Course done", `${Math.round(all.frac * 100)}%`]]), ["Time studied", hours(total)], ["Days in a row", String(run)]].map(([k, v]) => <div key={k} className="flex gap-2"><dt className="text-muted">{k}</dt><dd className="tnum font-bold">{v}</dd></div>)}</dl>
        </div>
      </div>
      <div className="rows mt-9">{CHAPTERS.map((c, i) => { const s = share(items, done, c.skill), e = est[i]; return (
        <To key={c.skill} to={{ p: "chapter", skill: c.skill }} className="rowbtn"><span className="big">{c.n}</span><span className="min-w-0"><span className="ttl block">{c.en}</span><Meter value={s.frac} label={`${c.en} done`} className="mt-2 mb-1.5 max-w-[420px]" /><span className="meta tnum">{s.done} of {s.of} done</span></span>
          <span className="tnum text-[1.3rem] font-extrabold whitespace-nowrap">{e === null ? "–" : <span className={e < 12.5 ? "text-bad" : "text-good"}>{num(e)}</span>}<span className="meta text-[.92rem] font-medium"> / 25</span></span></To>); })}
      </div>

      <Section title="Past attempts">
        {past.length ? <><div className="rows small">{past.slice(0, more ? undefined : 6).map((x, i) => (
          <button key={i} type="button" className="rowbtn !grid-cols-[minmax(0,1fr)_auto]" onClick={() => open(x.open)}><span className="min-w-0"><span className="ttl block">{x.title}</span><span className="meta">{SKILL_NAME[x.skill]}, {shortDate(iso(new Date(x.at)))}</span></span><span className={cx("tnum font-bold", x.mark[0] / x.mark[1] >= 0.5 ? "text-good" : "text-bad")}>{num(x.mark[0])}/{x.mark[1]}</span></button>))}</div>
          {past.length > 6 && <button type="button" className="textbtn mt-4" onClick={() => setMore(!more)}>{more ? "Show fewer" : `Show all ${past.length}`}</button>}</>
          : <Empty>No attempts yet. Your marks will appear here after your first exam-style exercise.</Empty>}
      </Section>

      <Section title="Study days" sub="One column a week, Monday on top. Darker means longer. The red square is your exam.">
        <div className="overflow-x-auto pb-1"><div className="flex w-max gap-1" role="img" aria-label={`${Object.keys(state.days).length} days studied so far`}>
          {Array.from({ length: weeks }, (_, w) => <div key={w} className="flex flex-col gap-1">{Array.from({ length: 7 }, (_, d) => {
            const day = addDays(from, w * 7 + d), m = state.days[day]?.v ?? 0;
            return <span key={d} title={`${longDate(day)}${m ? `, ${hours(m)}` : ""}${day === exam ? ", exam" : ""}`} className="h-[18px] w-[18px] rounded-[4px]"
              style={{ background: day === exam ? "var(--bad)" : m ? `color-mix(in oklab, var(--accent) ${Math.min(100, 35 + m)}%, var(--surface))` : "var(--sunk)", boxShadow: day === t ? "inset 0 0 0 2px var(--ink)" : undefined, opacity: day > t && day !== exam ? 0.6 : 1 }} />;
          })}</div>)}
        </div></div>
      </Section>

      <Section title="Settings">
        <div className="rows">
          <Setting title="Explanations" text="Start with both. Switch to French only when it feels easy."><Segmented<Explain> label="Explanations in" value={explain} onChange={(v) => setSetting("explain", v)} options={[{ value: "both", label: "Both" }, { value: "en", label: "English" }, { value: "fr", label: "Français" }]} /></Setting>
          <Setting title="Your progress" text={{ device: "Kept in this browser. Save a copy to move it to another device.", saving: "Saving to your account…", account: "Kept with your Claude account, on every device.", error: "Kept in this browser. Your account copy will catch up later." }[sync]}>
            <button type="button" className="btn-small" onClick={() => void save()}>Save a copy</button><button type="button" className="btn-small" onClick={() => file.current?.click()}>Add from a copy</button>
          </Setting>
          {hasBook() && <Setting title="Course" text="Two courses share this app. Marks and ticks are kept apart, and cards you know stay known."><Segmented<CourseId> label="Course" value={pack.id} onChange={pickCourse} options={[{ value: "open", label: "Original" }, { value: "book", label: "Your book" }]} /></Setting>}
          {!hasBook() && <Setting title="Your own course file" text="Optional. If you have a delf-b2.course file, it opens here as a second course."><button type="button" className="btn-small" aria-expanded={swap} onClick={() => setSwap(!swap)}>Add it</button></Setting>}
          {hasFile() && <Setting title="Course file" text="Kept in this browser only. Changing it doesn’t touch your progress."><button type="button" className="btn-small" aria-expanded={swap} onClick={() => setSwap(!swap)}>Replace it</button><Confirm onConfirm={() => void removeCourse().then(() => { pickCourse("open"); location.reload(); })}>Remove it</Confirm></Setting>}
        </div>
        {swap && <AddCourse why={hasFile() ? "swap" : "add"} />}
        <input ref={file} type="file" aria-label="Progress copy" accept=".json,application/json" className="hidden" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
        {pack.id === "open" && <p className="meta mt-6 max-w-[75ch]">The original course was written for this app. Its people, places and articles are invented, and its recordings are read by computer-generated voices (Supertonic). It follows the public format of the exam and is not connected with France Éducation international, which runs the DELF.</p>}
        {err && <p role="alert" className="mt-3 font-semibold text-bad">{err}</p>}
      </Section>
    </>
  );
}

const Setting = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-1 py-4"><div className="min-w-0 flex-1 basis-[260px]"><h3 className="font-bold">{title}</h3><p className="meta">{text}</p></div><div className="flex flex-wrap gap-2">{children}</div></div>
);
