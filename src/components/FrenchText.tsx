import { useEffect, useMemo, useRef, useState } from "react";
import type { Player } from "../lib/audio";
import { useTranslate } from "../lib/content";
import { cx } from "../lib/motion";
import { scrollIn } from "../lib/scroll-in";
import { layout, plain } from "../lib/text";
import type { Para } from "../lib/types";

const from = (t: [number, number]) => Math.max(0, t[0] - 0.12);

/**
 * French text you can point at. Tap a sentence to hear it (when there is a recording) and see it in English.
 * `ev` highlights the sentences that prove an answer, `clues` numbers them by question, `focus` scrolls to one of them.
 */
export function FrenchText({ paras, player, times, ev, clues, focus, english = true }: {
  paras: Para[]; player?: Player; times?: [number, number][]; ev?: number[]; clues?: Record<number, number[]>; focus?: { i: number; key: number } | null; english?: boolean;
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

  const say = (i: number) => { if (player && times?.[i]) player.playRange(from(times[i]), times[i][1] + 0.25); };
  const touch = english || !!player;
  const pick = (i: number) => { if (getSelection()?.toString()) return; if (english) setOpen(open === i ? null : i); say(i); };

  return (
    <div ref={box}>
      {english && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="meta">{times ? "Tap a sentence to hear it and see it in English." : "Tap a sentence to see it in English."}</span>
          <button type="button" aria-pressed={all} onClick={() => setAll(!all)} className="btn-small">All in English</button>
        </div>
      )}
      <div lang="fr" className="fr space-y-5">
        {blocks.map((b, k) => (
          <div key={k}>
            {b.label && <div className="sect mb-2">{b.label}</div>}
            <p className={cx(b.turn && "relative pl-5 before:absolute before:left-0 before:text-muted before:content-['–']")}>
              {b.s.map((s) => {
                const mark = ev?.includes(s.i) || !!clues?.[s.i];
                return (
                  <span key={s.i}>
                    {clues?.[s.i]?.map((n) => <span key={n} className="clue" title={`Question ${n}`}>{n}</span>)}
                    <span role={touch ? "button" : undefined} tabIndex={touch ? 0 : undefined} data-i={s.i} data-on={now === s.i || undefined} data-ev={mark ? (focus?.i === s.i ? 2 : 1) : undefined}
                      onClick={touch ? () => pick(s.i) : undefined} onKeyDown={(e) => { if (touch && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(s.i); } }}
                      className={cx(touch && "sent", s.bold && "font-bold")}>{s.text}</span>{" "}
                    {english && open === s.i && !all && <span lang="en" className="rise my-1.5 block rounded-[10px] bg-accent-soft px-4 py-2.5 text-[.95rem] leading-snug">{tr(s.text) ?? "No translation for this one."}</span>}
                  </span>
                );
              })}
            </p>
            {all && <p lang="en" className="mt-2 border-l-2 border-line-strong pl-4 text-[.95rem] leading-relaxed text-muted">{b.s.map((s) => tr(s.text) ?? "").join(" ")}</p>}
          </div>
        ))}
      </div>
      {english && (all || open !== null) && <p className="meta mt-4">The English is a machine translation, there to help you along.</p>}
    </div>
  );
}

/** The sentences that prove an answer, quoted on their own. */
export function Proof({ paras, ev, player, times, skill }: { paras: Para[]; ev: number[]; player?: Player; times?: [number, number][]; skill: "co" | "ce" }) {
  const tr = useTranslate();
  const flat = useMemo(() => paras.flat(), [paras]);
  if (!ev.length) return null;
  const first = times?.[ev[0]], last = times?.[ev[ev.length - 1]];
  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between gap-3"><span className="meta font-bold">{skill === "co" ? "In the recording" : "In the text"}</span>{player && first && last && <button type="button" className="btn-small" disabled={!player.ready} onClick={() => player.playRange(from(first), last[1] + 0.3)}>Listen to it</button>}</div>
      <p lang="fr" className="leading-relaxed"><mark className="box-decoration-clone rounded bg-sun-soft px-1 text-ink">{ev.map((i) => plain(flat[i] ?? "").replace(/\[\.\.\.\]/g, "[…]")).join(" ")}</mark></p>
      <p lang="en" className="meta mt-1.5">{ev.map((i) => tr(plain(flat[i] ?? "")) ?? "").join(" ")}</p>
    </div>
  );
}
