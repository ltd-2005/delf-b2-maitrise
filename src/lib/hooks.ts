import { useCallback, useEffect, useRef, useState } from "react";

/** State that survives a reload of this tab, so a half-finished exam isn't lost. */
export function useDraft<T>(key: string, initial: T): [T, (v: T | ((x: T) => T)) => void, () => void] {
  const k = `delf-b2.draft.${key}`;
  const [v, set] = useState<T>(() => { try { const s = sessionStorage.getItem(k); return s ? (JSON.parse(s) as T) : initial; } catch { return initial; } });
  useEffect(() => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fine without */ } }, [k, v]);
  const clear = useCallback(() => { set(initial); try { sessionStorage.removeItem(k); } catch { /* fine */ } }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, set, clear];
}

/** A clock in seconds that runs by the wall clock, so a sleeping tab doesn't slow it down. */
export function useClock(initial = 0) {
  const [secs, set] = useState(initial);
  const [on, setOn] = useState(false);
  const base = useRef({ at: 0, from: initial });
  const cur = useRef(initial);
  cur.current = secs;
  useEffect(() => {
    if (!on) return;
    base.current = { at: Date.now(), from: cur.current };
    const t = window.setInterval(() => set(base.current.from + (Date.now() - base.current.at) / 1000), 500);
    return () => { clearInterval(t); set(base.current.from + (Date.now() - base.current.at) / 1000); };
  }, [on]);
  return { secs, on, start: () => setOn(true), stop: () => setOn(false), reset: (n = 0) => { setOn(false); base.current = { at: Date.now(), from: n }; set(n); } };
}

export function useMedia(q: string) {
  const [m, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const l = matchMedia(q); const f = () => set(l.matches); f(); l.addEventListener("change", f); return () => l.removeEventListener("change", f); }, [q]);
  return m;
}
