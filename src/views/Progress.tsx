import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Confirm, Bar, COLOR, Dot, Ledger, Page, PageHeader, Roll, Section, Segmented, toast } from "../components/ui";
import { claudeDownloads } from "../lib/claude";
import { packSource } from "../lib/content";
import { removeCourse } from "../lib/course";
import { addDays, daysBetween, hours, longDate, parse } from "../lib/dates";
import { cx } from "../lib/motion";
import { SKILLS, SKILL_NAME, streak } from "../lib/plan";
import { fmt } from "../lib/score";
import { estimate, share } from "../lib/stats";
import { exportState, importState, setSetting, today, useExplain, useSync, type Explain } from "../lib/store";
import { usePlan } from "./Today";

export function Progress() {
  const { pack, state, exam, items, done } = usePlan();
  const explain = useExplain();
  const sync = useSync();
  const file = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");
  const t = today();
  const total = Object.values(state.days).reduce((n, d) => n + d.v, 0);
  const run = streak(state.days, t);
  const est = SKILLS.map((k) => estimate(pack, state, k));
  const sum = est.every((e) => e !== null) ? est.reduce<number>((n, e) => n + (e ?? 0), 0) : null;
  const all = share(items, done);
  const start = String(state.settings.start?.v ?? t);
  const from = addDays(start, -((parse(start).getDay() + 6) % 7));
  const weeks = Math.min(20, Math.ceil((daysBetween(from, exam > t ? exam : t) + 1) / 7));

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
    <Page>
      <PageHeader eyebrow="Progress" title="How far you’ve come" lede="Marks are estimated from your latest exercises, so they move with you. A pass is 50 out of 100." />
      <Ledger cells={[
        { label: "Course done", value: <><Roll text={Math.round(all.frac * 100)} /><span className="text-[16px] text-muted">%</span></>, sub: `${all.done} of ${all.of} exercises` },
        { label: "Time studied", value: hours(total), sub: "counted while you work" },
        { label: "Days in a row", value: <Roll text={run} />, sub: run ? "keep it going" : "today is a good day to start" },
        { label: "Estimated mark", value: sum === null ? "–" : <><Roll text={fmt(sum)} /><span className="text-[16px] text-muted">/100</span></>, tone: sum === null ? undefined : sum >= 50 && est.every((e) => (e ?? 0) >= 5) ? "good" : "pen", sub: sum === null ? "needs one marked exercise in each skill" : "from your latest work" },
      ]} />
      <div className="grid grid-cols-1 gap-x-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <Section title="By skill">
            {SKILLS.map((k, i) => { const s = share(items, done, k); return (
              <div key={k} className="grid grid-cols-[92px_minmax(0,1fr)_74px] items-center gap-3 py-2.5 text-[13.5px]">
                <span className="flex items-center gap-2"><Dot skill={k} />{SKILL_NAME[k]}</span>
                <span><Bar value={s.frac} color={COLOR[k]} label={`${SKILL_NAME[k]} done`} /><span className="num mt-1 block text-[11.5px] text-muted">{s.done} of {s.of} done</span></span>
                <span className="num text-right"><b className={cx("text-[16px] font-semibold", est[i] !== null && est[i]! < 12.5 && "text-pen")}>{est[i] === null ? "–" : fmt(est[i]!)}</b><span className="text-muted">/25</span></span>
              </div>); })}
          </Section>
          <Section title="Study days">
            <div className="overflow-x-auto pb-1"><div className="flex w-max gap-[3px]" role="img" aria-label={`${Object.keys(state.days).length} days studied so far`}>
              {Array.from({ length: weeks }, (_, w) => <div key={w} className="flex flex-col gap-[3px]">{Array.from({ length: 7 }, (_, d) => {
                const day = addDays(from, w * 7 + d), m = state.days[day]?.v ?? 0;
                return <span key={d} title={`${longDate(day)}${m ? ` · ${hours(m)}` : ""}${day === exam ? " · exam" : ""}`} className="h-[14px] w-[14px] rounded-[3px]"
                  style={{ background: day === exam ? "var(--pen)" : m ? `color-mix(in oklab, var(--accent) ${Math.min(100, 35 + m)}%, var(--surface))` : "var(--hover)", boxShadow: day === t ? "inset 0 0 0 1.5px var(--ink-2)" : undefined, opacity: day > t && day !== exam ? 0.5 : 1 }} />;
              })}</div>)}
            </div></div>
            <p className="mt-2 text-[12px] text-muted">One column a week, Monday on top. Darker means longer; the red square is your exam.</p>
          </Section>
        </div>
        <div>
          <Section title="Settings">
            <div className="mb-4"><div className="label mb-1.5">Explanations in</div><Segmented<Explain> label="Explanations in" value={explain} onChange={(v) => setSetting("explain", v)} options={[{ value: "both", label: "Both" }, { value: "en", label: "English" }, { value: "fr", label: "Français" }]} /><p className="mt-1.5 text-[12px] text-muted">Start with both. Switch to French only when it feels easy.</p></div>
            <div className="label mb-1.5">Your progress</div>
            <p className="mb-2 text-[13px] text-ink-2">{{ device: "Kept on this device.", saving: "Saving to your account…", account: "Kept with your Claude account, on every device.", error: "Kept on this device. Your account copy will catch up later." }[sync]}</p>
            <div className="flex flex-wrap gap-2"><button type="button" className="btn btn-line" onClick={() => void save()}><Download size={15} />Save a copy</button><button type="button" className="btn btn-ghost" onClick={() => file.current?.click()}><Upload size={15} />Add from a copy</button></div>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} />
            {packSource() === "device" && <div className="mt-5"><div className="label mb-1.5">Course file</div><p className="mb-1 text-[13px] text-ink-2">Kept in this browser only. Removing it doesn’t touch your progress.</p><Confirm className="-ml-2" onConfirm={() => void removeCourse().then(() => location.reload())}>Remove it from this browser</Confirm></div>}
            {err && <p className="mt-2 rounded-md bg-pen-soft px-2.5 py-1.5 text-[13px] text-pen">{err}</p>}
          </Section>
        </div>
      </div>
    </Page>
  );
}
