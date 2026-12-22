import { Languages, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslate } from "../lib/content";
import { cx } from "../lib/motion";
import { scrollIn } from "../lib/scroll-in";
import { layout } from "../lib/text";
import type { Para } from "../lib/types";
import type { Player } from "../lib/audio";

/**
 * French text you can point at. Click a sentence to hear it (when there is a recording) and see it in English.
 * `ev` marks the sentences that prove an answer; `focus` scrolls to one of them.
 */
export function FrenchText({ paras, player, times, ev, focus, english = true, className }: {
  paras: Para[]; player?: Player; times?: [number, number][]; ev?: number[]; focus?: { i: number; key: number } | null; english?: boolean; className?: string;
}) {
  const tr = useTranslate();
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const blocks = useMemo(() => layout(paras), [paras]);
  const t = player?.time ?? 0;
  const live = !!player && (player.playing || t > 0);
  const now = live && times ? times.findIndex(([a, b], i) => t >= a - 0.05 && t < Math.max(b + 0.1, Math.min(times[i + 1]?.[0] ?? b, b + 0.8))) : -1;

  useEffect(() => {
    if (!focus) return;
    // Two frames, so a transcript that has just been revealed (or a tab that has just switched) is laid out first.
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => { const el = box.current?.querySelector(`[data-i="${focus.i}"]`); if (el) scrollIn(el); })));
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [focus]);

  const pick = (i: number) => {
    if (getSelection()?.toString()) return;
    if (english) setOpen(open === i ? null : i);
    if (player && times?.[i]) player.playRange(Math.max(0, times[i][0] - 0.12), times[i][1] + 0.25);
  };

  return (
    <div ref={box} className={className}>
      {english && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-muted">{times ? "Click a sentence to hear it and see it in English." : "Click a sentence to see it in English."}</span>
          <button type="button" aria-pressed={all} onClick={() => setAll(!all)} className="btn btn-ghost !px-2 !py-1 !text-[12.5px]"><Languages size={14} />{all ? "Hide English" : "All in English"}</button>
        </div>
      )}
      <div lang="fr" className="fr space-y-3.5">
        {blocks.map((b, k) => (
          <div key={k}>
            {b.label && <div className="label mb-1">{b.label}</div>}
            <p className={cx(b.turn && "relative pl-4 before:absolute before:left-0 before:text-muted before:content-['–']")}>
              {b.s.map((s) => {
                const mark = ev?.includes(s.i);
                return (
                  <span key={s.i}>
                    <span role="button" tabIndex={0} data-i={s.i} data-on={now === s.i ? 1 : undefined} data-ev={mark ? (focus?.i === s.i ? 2 : 1) : undefined}
                      onClick={() => pick(s.i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(s.i); } }}
                      className={cx("sent", s.bold && "font-semibold")}>{s.text}</span>{" "}
                    {english && open === s.i && !all && (
                      <span lang="en" className="rise my-1 flex items-start gap-2 rounded-lg bg-accent-soft px-3 py-1.5 text-[13.5px] leading-snug text-ink-2">
                        {times && <button type="button" aria-label="Play this sentence" onClick={() => player?.playRange(Math.max(0, times[s.i][0] - 0.12), times[s.i][1] + 0.25)} className="mt-[2px] text-accent"><Play size={13} fill="currentColor" /></button>}
                        <span>{tr(s.text) ?? "No translation for this one."}</span>
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
            {all && <p lang="en" className="mt-1 border-l-2 border-line pl-3 text-[13.5px] leading-relaxed text-muted">{b.s.map((s) => tr(s.text) ?? "").join(" ")}</p>}
          </div>
        ))}
      </div>
      {english && (all || open !== null) && <p className="mt-3 text-[11.5px] text-muted">English here is a machine translation, there to help you along.</p>}
    </div>
  );
}
