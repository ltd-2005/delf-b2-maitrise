import { useEffect, useRef, useState, type ReactNode } from "react";
import { clock } from "../lib/dates";
import { useMedia } from "../lib/hooks";
import { cx } from "../lib/motion";
import { useOpen } from "../lib/session";
import { ThemeButton } from "./Shell";

export interface Tab { label: string; count?: string; on: boolean; off?: boolean; go: () => void }
export interface Bubble { n: number | string; s?: "done" | "ok" | "bad" | "skip"; go: () => void }

const SIZES = [0.9, 1, 1.12, 1.25, 1.4];
const KEY = "delf-b2.size";
function useSize(): [number, (d: number) => void] {
  const [i, set] = useState(() => { try { const v = SIZES.indexOf(+(localStorage.getItem(KEY) ?? 1)); return v < 0 ? 1 : v; } catch { return 1; } });
  useEffect(() => { document.documentElement.style.setProperty("--size", String(SIZES[i])); try { localStorage.setItem(KEY, String(SIZES[i])); } catch { /* fine */ } }, [i]);
  return [i, (d) => set((x) => Math.max(0, Math.min(SIZES.length - 1, x + d)))];
}

/** Time left of a limit, or time over it. Tapping it pauses, where pausing is allowed. */
export function Clock({ secs, limit, on, onToggle }: { secs: number; limit: number; on: boolean; onToggle?: () => void }) {
  const left = limit - secs;
  const body = <><span className="max-sm:hidden">{left < 0 ? "over" : onToggle && !on ? (secs ? "paused" : "start") : "left"}</span><b className={cx(left < 60 && "text-bad")}>{left >= 0 ? clock(left) : `+${clock(-left)}`}</b></>;
  return onToggle ? <button type="button" className="clock hover:border-ink" aria-label={on ? "Pause the clock" : "Start the clock"} onClick={onToggle}>{body}</button> : <div className="clock" role="timer">{body}</div>;
}

/**
 * The exercise screen: a bar on top, the recording under it, the text beside the questions, and the question numbers along the bottom.
 * On a phone the two panes become tabs. Both stay mounted, so nothing typed is lost.
 */
export function Stage({ title, tabs, timer, action, strip, left, right, names = ["Text", "Questions"], start = 0, jump, bubbles, status, next }: {
  title: string; tabs?: Tab[]; timer?: ReactNode; action?: ReactNode; strip?: ReactNode; left?: ReactNode; right: ReactNode; names?: [string, string];
  start?: 0 | 1; /** A new value brings the left pane into view on a phone. */ jump?: number; bubbles?: Bubble[]; status?: ReactNode; next?: ReactNode;
}) {
  const open = useOpen();
  const wide = useMedia("(min-width: 900px), (min-width: 640px) and (max-height: 500px)");
  const [pane, setPane] = useState<0 | 1>(start);
  const [size, bump] = useSize();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (jump !== undefined) setPane(0); }, [jump]);
  useEffect(() => { box.current?.focus({ preventScroll: true }); document.title = `${title} · DELF B2`; return () => { document.title = "Maîtrise DELF B2"; }; }, [title]);
  const two = !!left;
  return (
    <div className="stage" ref={box} tabIndex={-1} style={{ outline: "none" }}>
      <h1 className="sr-only">{title}</h1>
      <div className="tbar">
        <button type="button" className="btn btn-soft" onClick={() => open(null)}>Back</button>
        {tabs ? <div role="tablist" aria-label="Parts" className="tabs">{tabs.map((t) => <button key={t.label} type="button" role="tab" aria-selected={t.on} disabled={t.off} onClick={t.go} className="tab">{t.label}{t.count && <span>{t.count}</span>}</button>)}</div>
          : <p className="min-w-0 flex-1 truncate px-2 font-bold stage-title">{title}</p>}
        <div className="ml-auto flex items-center gap-1.5">
          <span className="contents max-sm:hidden"><button type="button" aria-label="Smaller text" className="btn-small max-sm:!hidden" disabled={size === 0} onClick={() => bump(-1)}>A-</button><button type="button" aria-label="Larger text" className="btn-small max-sm:!hidden" disabled={size === SIZES.length - 1} onClick={() => bump(1)}>A+</button></span>
          <span className="contents max-[359px]:[&>*]:!hidden"><ThemeButton /></span>
        </div>
        {timer}
        {action}
      </div>
      {strip && <div className="strip">{strip}</div>}
      {two && !wide && <div role="tablist" aria-label="View" className="grid flex-none grid-cols-2 border-b border-line bg-surface">{names.map((n, i) => <button key={n} type="button" role="tab" aria-selected={pane === i} onClick={() => setPane(i as 0 | 1)} className="tab min-h-[46px] justify-center">{n}</button>)}</div>}
      <div className={cx("panes", two && wide ? "two" : "one")}>
        {two && <div className="pane" tabIndex={0} aria-label={names[0]} role="region" hidden={!wide && pane !== 0} style={{ outline: "none", background: wide ? undefined : "var(--surface)" }}><div className="pane-in">{left}</div></div>}
        <div className="pane" id="work" hidden={two && !wide && pane !== 1}><div className="pane-in">{right}</div></div>
      </div>
      {(bubbles || status || next) && (
        <div className="nav">
          {bubbles && <div className="bubbles">{bubbles.map((b, i) => <button key={i} type="button" className="bub" data-s={b.s} aria-label={`Question ${b.n}${b.s === "ok" ? ", right" : b.s === "bad" ? ", wrong" : b.s ? ", answered" : ""}`} onClick={() => { if (!wide) setPane(1); requestAnimationFrame(b.go); }}>{b.n}</button>)}</div>}
          <div className="ml-auto flex shrink-0 items-center gap-4">{status && <span className={cx("tnum text-[.9rem] font-bold text-ink-2", !!(next || bubbles) && "max-sm:hidden")}>{status}</span>}{next}</div>
        </div>
      )}
    </div>
  );
}
