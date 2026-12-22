import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { NAV, sectionOf } from "./nav";
import { ms } from "./motion";

let active: string = NAV[0].id;
const listeners = new Set<() => void>();

export function setActiveSection(id: string) {
  if (id === active) return;
  active = id;
  listeners.forEach((l) => l());
}

export function useActiveSection(): string {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => active,
  );
}

/** Height of the sticky top bar, if one is showing (0 on desktop), so a section lands just below it. */
export function topbarHeight(): number {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar"));
  const bar = document.querySelector<HTMLElement>("header.material");
  return bar && getComputedStyle(bar).display !== "none" && Number.isFinite(v) ? v : 0;
}

/** Where the page has to be scrolled to for a section to sit at the top. */
export function sectionTop(id: string): number {
  const el = document.getElementById(id);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (!el || id === NAV[0].id) return 0;
  return Math.max(0, Math.min(max, window.scrollY + el.getBoundingClientRect().top - topbarHeight()));
}

// The app's one curve, cubic-bezier(0.65, 0, 0.35, 1), solved for y at time x.
export function ease(x: number): number {
  const [x1, y1, x2, y2] = [0.65, 0, 0.35, 1];
  const bx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) {
    t = (lo + hi) / 2;
    if (bx(t) < x) lo = t;
    else hi = t;
  }
  return by(t);
}

/** While a menu jump is gliding, the highlight stays on where you're going instead of flickering past. */
export let jumping: string | null = null;
let raf = 0;
let stopJump: (() => void) | null = null;

export function scrollToSection(id: string, opts: { instant?: boolean } = {}) {
  stopJump?.();
  setActiveSection(id);
  const from = window.scrollY;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (opts.instant || reduced || Math.abs(sectionTop(id) - from) < 2) {
    window.scrollTo({ top: sectionTop(id), behavior: "instant" });
    return;
  }
  // Longer trips take a little longer, but never drag: 0.45s to 0.8s at 1x, through the speed dial.
  const dist = Math.abs(sectionTop(id) - from);
  const dur = ms(Math.min(800, 450 + dist * 0.05));
  const start = performance.now();
  jumping = id;
  const end = () => {
    cancelAnimationFrame(raf);
    jumping = null;
    stopJump = null;
    window.removeEventListener("wheel", end);
    window.removeEventListener("touchstart", end);
    window.removeEventListener("keydown", end);
    window.dispatchEvent(new Event("daybook:jumped"));
  };
  stopJump = end;
  // Any wheel, touch or key from you takes over straight away.
  window.addEventListener("wheel", end, { passive: true });
  window.addEventListener("touchstart", end, { passive: true });
  window.addEventListener("keydown", end);
  const frame = (now: number) => {
    const p = Math.max(0, Math.min(1, (now - start) / dur));
    // Re-measure every frame, in case something above the section is still settling in.
    const to = sectionTop(id);
    window.scrollTo({ top: from + (to - from) * ease(p), behavior: "instant" });
    if (p < 1) raf = requestAnimationFrame(frame);
    else end();
  };
  raf = requestAnimationFrame(frame);
}

/** Keeps the menu highlight and the address in step with the section on screen, and makes section links glide. */
export function useScrollSpy() {
  useEffect(() => {
    let frame = 0;
    let hash = location.hash.replace(/^#/, "");
    const spy = () => {
      frame = 0;
      if (jumping) return;
      const top = topbarHeight();
      const line = top + (window.innerHeight - top) * 0.35;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      let id = NAV[0].id;
      for (const n of NAV) {
        const el = document.getElementById(n.id);
        if (el && el.getBoundingClientRect().top <= line) id = n.id;
      }
      if (window.scrollY < 4) id = NAV[0].id;
      else if (atEnd) id = NAV[NAV.length - 1].id;
      setActiveSection(id);
      const want = id === NAV[0].id ? "" : id;
      if (want !== hash) {
        hash = want;
        history.replaceState(history.state, "", want ? `#${want}` : location.pathname + location.search);
      }
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(spy); };
    spy();
    const ro = new ResizeObserver(on);
    ro.observe(document.body);
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    window.addEventListener("daybook:jumped", on);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      window.removeEventListener("daybook:jumped", on);
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target")) return;
      const id = sectionOf(a.getAttribute("href"));
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      (a as HTMLElement).blur();
      scrollToSection(id);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useLayoutEffect(() => {
    const onHash = () => { const id = sectionOf(location.hash); if (id) scrollToSection(id); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
}
