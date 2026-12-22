import { Pause, Play, Repeat, RotateCcw, RotateCw } from "lucide-react";
import { useRef } from "react";
import type { Player } from "../lib/audio";
import { clock } from "../lib/dates";
import { cx } from "../lib/motion";

const RATES = [0.7, 0.85, 1, 1.15];

/** The audio dock. `exam` leaves only a start button: no pausing, no going back, as on the day. */
export function PlayerBar({ p, times, exam, note, label }: { p: Player; times?: [number, number][]; exam?: boolean; note?: string; label?: string }) {
  const bar = useRef<HTMLDivElement>(null);
  if (p.failed)
    return <div className="flex flex-wrap items-center gap-3 rounded-lg bg-pen-soft px-3 py-2 text-[13px] text-pen">The recording didn’t load. <button type="button" className="font-semibold underline" onClick={p.retry}>Try again</button></div>;
  const pct = p.duration ? (p.time / p.duration) * 100 : 0;
  const at = (x: number) => { const r = bar.current!.getBoundingClientRect(); p.seek(((x - r.left) / r.width) * p.duration); };
  const now = times?.findIndex(([a, b]) => p.time >= a - 0.15 && p.time < b + 0.4) ?? -1;
  const round = "press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-hover hover:text-ink";
  if (exam)
    return (
      <div className="card flex items-center gap-3 p-3">
        <button type="button" disabled={!p.ready || p.playing || p.ended || p.time > 0} onClick={p.play} aria-label="Start the recording" className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-bg disabled:opacity-60">
          {p.playing ? <span className="flex h-4 items-end gap-[3px]">{[0, 1, 2].map((i) => <span key={i} className="music-bar w-[3px] rounded-full bg-bg" style={{ animationDelay: `${i * 0.15}s` }} />)}</span> : <Play size={18} fill="currentColor" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-medium">{p.ended ? "Recording finished" : p.playing ? "Listening…" : p.ready ? "Start when you’re ready" : "Loading the recording…"}</div>
          <div className="text-[12px] text-muted">{note}</div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-hover"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
        </div>
        <span className="num text-[12px] text-muted">{clock(p.time)} / {clock(p.duration)}</span>
      </div>
    );
  return (
    <div className="card p-3">
      <div className="flex items-center gap-1.5">
        <button type="button" disabled={!p.ready} onClick={p.toggle} aria-label={p.playing ? "Pause" : `Play${label ? ` ${label}` : ""}`} className="press mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-bg">
          {p.playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="translate-x-[1px]" />}
        </button>
        <button type="button" aria-label="Back 5 seconds" onClick={() => p.seek(p.time - 5)} className={round}><RotateCcw size={17} /></button>
        <button type="button" aria-label="Forward 5 seconds" onClick={() => p.seek(p.time + 5)} className={round}><RotateCw size={17} /></button>
        {times && (
          <button type="button" aria-pressed={!!p.loop} aria-label="Repeat this sentence" title="Repeat this sentence" disabled={!p.loop && now < 0} onClick={() => p.setLoop(p.loop ? null : [Math.max(0, times[now][0] - 0.15), times[now][1] + 0.25])}
            className={cx(round, p.loop && "!bg-accent-soft !text-accent")}><Repeat size={17} /></button>
        )}
        <span className="num ml-auto text-[12px] whitespace-nowrap text-muted">{clock(p.time)} / {clock(p.duration)}</span>
        <div role="group" aria-label="Speed" className="ml-1 hidden rounded-[8px] bg-hover p-[2px] sm:flex">
          {RATES.map((r) => <button key={r} type="button" aria-pressed={p.rate === r} onClick={() => p.setRate(r)} className={cx("num rounded-[6px] px-1.5 py-0.5 text-[12px]", p.rate === r ? "bg-surface font-medium text-ink shadow-card" : "text-muted hover:text-ink")}>{r}×</button>)}
        </div>
        <button type="button" aria-label={`Speed ${p.rate}. Tap to change`} onClick={() => p.setRate(RATES[(RATES.indexOf(p.rate) + 1) % RATES.length])} className="num rounded-[8px] bg-hover px-2 py-1 text-[12px] sm:hidden">{p.rate}×</button>
      </div>
      <div ref={bar} role="slider" tabIndex={0} aria-label="Position" aria-valuemin={0} aria-valuemax={Math.round(p.duration)} aria-valuenow={Math.round(p.time)} aria-valuetext={clock(p.time)}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e.clientX); }} onPointerMove={(e) => { if (e.buttons) at(e.clientX); }}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") p.seek(p.time - 5); if (e.key === "ArrowRight") p.seek(p.time + 5); }}
        className="group mt-2 cursor-pointer touch-none py-2">
        <div className="relative h-1.5 rounded-full bg-hover group-hover:h-2">
          <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
