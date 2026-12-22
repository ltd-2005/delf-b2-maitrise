import { useEffect } from "react";

// Pace of the glide: 0.1 settles in about three quarters of a second; 0.15 in about half a second.
// It still starts moving on the very first frame. Applied by elapsed time.
const LERP = 0.15;

function isWheelNotch(e: WheelEvent): boolean {
  if (e.deltaMode !== 0) return true; // lines or pages: always a real wheel
  // Mouse wheels send big whole-number steps with no sideways part; trackpads send small fractional ones.
  return Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY) && e.deltaX === 0;
}

function canScroll(el: Element, dir: number): boolean {
  const root = el === document.scrollingElement;
  if (!root) {
    const oy = getComputedStyle(el).overflowY;
    if (oy !== "auto" && oy !== "scroll" && oy !== "overlay") return false;
  } else if (getComputedStyle(document.documentElement).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") {
    return false;
  }
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
}

// Pop-ups mark their backdrop with data-scroll-contain: the wheel scrolls inside them, but never
// leaks through to the page behind.
const CONTAINED = "contained";

function scrollerFor(target: EventTarget | null, dir: number): Element | typeof CONTAINED | null {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (canScroll(el, dir)) return el;
    if (el.hasAttribute("data-scroll-contain")) return CONTAINED;
    el = el.parentElement;
  }
  const root = document.scrollingElement;
  return root && canScroll(root, dir) ? root : null;
}

export function useSmoothWheel() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let el: Element | null = null;
    let pos = 0, to = 0, last = 0, lastPos = 0, raf = 0, lastWheel = 0, moved = false;

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      el = null;
    };

    const frame = (now: number) => {
      raf = 0;
      // The panel closed or was swapped out mid-glide: let go.
      if (!el || !el.isConnected) return stop();
      // Someone else moved it (scrollbar drag, keyboard, a jump): let go.
      if (Math.abs(el.scrollTop - lastPos) > 2) return stop();
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      pos += (to - pos) * (1 - Math.exp(-60 * LERP * dt));
      const done = Math.abs(to - pos) < 0.5;
      if (done) pos = to;
      el.scrollTo({ top: pos, behavior: "instant" });
      lastPos = el.scrollTop;
      if (done) stop();
      else raf = requestAnimationFrame(frame);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!isWheelNotch(e)) {
        // Trackpads scroll natively, except through a pop-up's backdrop to the page behind.
        if (e.deltaY && scrollerFor(e.target, Math.sign(e.deltaY)) === CONTAINED) e.preventDefault();
        return;
      }
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      const dir = Math.sign(delta);
      const now = performance.now();
      const found = scrollerFor(e.target, dir);
      if (found === CONTAINED) {
        e.preventDefault();
        return;
      }
      let target = found;
      // While you keep spinning with the mouse held still, keep scrolling what you started on.
      if (!moved && el && raf && now - lastWheel < 300 && Math.sign(to - pos) === dir && canScroll(el, dir)) target = el;
      lastWheel = now;
      moved = false;
      if (!target) return;
      e.preventDefault();

      const max = target.scrollHeight - target.clientHeight;
      if (el !== target || !raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        el = target;
        pos = to = target.scrollTop;
        // Count the first frame as a full frame, so the very next paint already moves.
        last = performance.now() - 1000 / 60;
      }
      // Mid-glide notches add onto where we're heading, not where we are.
      to = Math.max(0, Math.min(max, to + delta));
      lastPos = target.scrollTop;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const cancel = () => { if (el) stop(); };
    let mx = -1, my = -1;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) > 3) moved = true;
      mx = e.clientX;
      my = e.clientY;
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointerdown", cancel, true);
    window.addEventListener("pointermove", onMove, { passive: true, capture: true });
    window.addEventListener("touchstart", cancel, { passive: true, capture: true });
    window.addEventListener("keydown", cancel, true);
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointerdown", cancel, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("touchstart", cancel, true);
      window.removeEventListener("keydown", cancel, true);
    };
  }, []);
}
