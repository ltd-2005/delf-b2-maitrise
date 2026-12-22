import type { CSSProperties } from "react";
import type { Player } from "../lib/audio";
import { clock } from "../lib/dates";

const RATES = [0.7, 0.85, 1, 1.15];

/** The recording. `exam` leaves only a start button: no pausing, no going back, as on the day. */
export function PlayerBar({ p, times, exam, note, extra }: { p: Player; times?: [number, number][]; exam?: boolean; note?: string; extra?: React.ReactNode }) {
  if (p.failed) return <div className="flex flex-wrap items-center gap-3 font-bold text-bad">The recording didn’t load. <button type="button" className="btn-small" onClick={p.retry}>Try again</button></div>;
  const pct = p.duration ? (p.time / p.duration) * 100 : 0;
  const now = times?.findIndex(([a, b]) => p.time >= a - 0.15 && p.time < b + 0.4) ?? -1;
  const time = <span className="tnum text-[.9rem] font-bold whitespace-nowrap text-ink-2">{clock(p.time)} / {clock(p.duration)}</span>;
  const main = "btn btn-main !min-h-10 min-w-[92px] !px-4 !text-[.92rem]";
  if (exam)
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" className={main} disabled={!p.ready || p.playing || p.time > 0} onClick={p.play}>{p.ended ? "Finished" : p.playing ? "Playing" : p.ready ? "Start" : "Loading"}</button>
        {extra}
        <div className="meter min-w-24 flex-1"><i style={{ width: `${pct}%`, transition: "none" }} /></div>
        {time}{note && <span className="meta">{note}</span>}
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={main} disabled={!p.ready} onClick={p.toggle}>{!p.ready ? "Loading" : p.playing ? "Pause" : "Play"}</button>
      <button type="button" className="btn-small" aria-label="Back 5 seconds" onClick={() => p.seek(p.time - 5)}>-5s</button>
      <button type="button" className="btn-small" aria-label="Forward 5 seconds" onClick={() => p.seek(p.time + 5)}>+5s</button>
      <div className="flex min-w-[200px] flex-1 items-center gap-3 max-sm:order-5">
        <input type="range" className="seek" aria-label="Position" aria-valuetext={clock(p.time)} min={0} max={Math.max(1, p.duration)} step={0.1} value={p.time} disabled={!p.ready} style={{ "--p": `${pct}%` } as CSSProperties} onChange={(e) => p.seek(+e.target.value)} />
        {time}
      </div>
      {times && <button type="button" aria-pressed={!!p.loop} title="Repeat the sentence being read" disabled={!p.loop && now < 0} onClick={() => p.setLoop(p.loop ? null : [Math.max(0, times[now][0] - 0.15), times[now][1] + 0.25])} className="btn-small">Repeat</button>}
      <button type="button" aria-label={`Speed ${p.rate}. Tap to change`} onClick={() => p.setRate(RATES[(RATES.indexOf(p.rate) + 1) % RATES.length])} className="btn-small tnum">{p.rate}×</button>
      {extra && <span className="contents max-sm:[&>*]:order-6">{extra}</span>}
    </div>
  );
}
