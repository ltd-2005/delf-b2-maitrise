import { useCallback, useEffect, useRef, useState } from "react";
import { audioUrl } from "./content";

const cache = new Map<string, Promise<string>>();
/** The whole file is fetched first and played from memory, so jumping to a sentence is instant and always works. */
function blobUrl(track: string): Promise<string> {
  let p = cache.get(track);
  if (!p) {
    p = fetch(audioUrl(track)).then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      const b = await r.blob();
      return URL.createObjectURL(b.type.startsWith("audio") ? b : new Blob([b], { type: "audio/mpeg" }));
    });
    p.catch(() => cache.delete(track));
    cache.set(track, p);
    if (cache.size > 8) {
      const [old, url] = cache.entries().next().value!;
      cache.delete(old);
      void url.then((u) => URL.revokeObjectURL(u)).catch(() => {});
    }
  }
  return p;
}

let current: HTMLAudioElement | null = null;

export interface Player {
  ready: boolean; failed: boolean; playing: boolean; ended: boolean;
  time: number; duration: number; rate: number;
  loop: [number, number] | null;
  play(): void; pause(): void; toggle(): void; seek(t: number): void;
  setRate(r: number): void; setLoop(l: [number, number] | null): void;
  playRange(a: number, b: number): void; retry(): void;
}

export function useAudio(track: string | undefined): Player {
  const el = useRef<HTMLAudioElement | null>(null);
  const stopAt = useRef<number | null>(null);
  const loopRef = useRef<[number, number] | null>(null);
  const [s, set] = useState({ ready: false, failed: false, playing: false, ended: false, time: 0, duration: 0 });
  const [rate, setRateState] = useState(1);
  const [loop, setLoopState] = useState<[number, number] | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    set({ ready: false, failed: false, playing: false, ended: false, time: 0, duration: 0 });
    loopRef.current = null; setLoopState(null); stopAt.current = null;
    if (!track) return;
    let live = true, raf = 0, shown = -1;
    const a = new Audio();
    a.preload = "auto";
    a.preservesPitch = true;
    el.current = a;
    const tick = () => {
      raf = 0;
      if (!live) return;
      const t = a.currentTime;
      const l = loopRef.current;
      if (l && t >= l[1]) a.currentTime = l[0];
      else if (stopAt.current !== null && t >= stopAt.current) { stopAt.current = null; a.pause(); }
      if (Math.abs(t - shown) > 0.08) { shown = t; set((x) => ({ ...x, time: t })); }
      if (!a.paused) raf = requestAnimationFrame(tick);
    };
    const on = () => { if (live) set((x) => ({ ...x, playing: !a.paused, ended: a.ended, time: a.currentTime, duration: a.duration || x.duration })); };
    const onPlay = () => { if (current && current !== a) current.pause(); current = a; on(); if (!raf) raf = requestAnimationFrame(tick); };
    a.addEventListener("play", onPlay);
    // The frame loop sleeps in a background tab; timeupdate keeps loops and stops honest there.
    a.addEventListener("timeupdate", () => { if (document.hidden) tick(); });
    for (const e of ["pause", "ended", "seeked", "durationchange"]) a.addEventListener(e, on);
    a.addEventListener("canplay", () => live && set((x) => ({ ...x, ready: true, duration: a.duration || 0 })));
    a.addEventListener("error", () => live && set((x) => ({ ...x, failed: true })));
    blobUrl(track).then((u) => { if (live) a.src = u; }).catch(() => live && set((x) => ({ ...x, failed: true })));
    return () => { live = false; cancelAnimationFrame(raf); a.pause(); a.removeAttribute("src"); if (current === a) current = null; el.current = null; };
  }, [track, tries]);

  useEffect(() => { if (el.current) { el.current.playbackRate = rate; el.current.defaultPlaybackRate = rate; } }, [rate, s.ready]);

  const play = useCallback(() => { stopAt.current = null; void el.current?.play().catch(() => {}); }, []);
  const pause = useCallback(() => el.current?.pause(), []);
  const seek = useCallback((t: number) => { const a = el.current; if (a) { stopAt.current = null; a.currentTime = Math.max(0, Math.min(a.duration || 0, t)); } }, []);
  const setLoop = useCallback((l: [number, number] | null) => { loopRef.current = l; setLoopState(l); }, []);
  return {
    ...s, rate, loop, play, pause, seek, setLoop,
    toggle: () => (el.current?.paused ? play() : pause()),
    setRate: setRateState,
    playRange: (a, b) => { setLoop(null); seek(a); play(); stopAt.current = b; },
    retry: () => setTries((n) => n + 1),
  };
}
