import { useState } from "react";

/** A list of answers that remembers its earlier states. Changes that share a tag, like letters typed in one gap, undo as one step. */
export function useUndo<T>(empty: T[]) {
  const [h, setH] = useState<{ v: T[]; past: T[][]; tag?: string }>({ v: empty, past: [] });
  return {
    v: h.v,
    canUndo: h.past.length > 0,
    canClear: h.v.length !== empty.length || h.v.some((x, i) => x !== empty[i]),
    set: (v: T[], tag?: string) => setH((o) => (tag && tag === o.tag ? { ...o, v } : { v, past: [...o.past, o.v], tag })),
    undo: () => setH((o) => (o.past.length ? { v: o.past[o.past.length - 1], past: o.past.slice(0, -1) } : o)),
    clear: () => setH((o) => ({ v: empty, past: [...o.past, o.v] })),
    /** Start again from here, with nothing to undo. */
    reset: (v: T[]) => setH({ v, past: [] }),
  };
}
