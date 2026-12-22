/** One dial for how fast everything moves. 1 = original pace; 1.5 = 50% faster. Keep equal to CSS --speed. */
export const SPEED = 1.5;
/** Seconds, scaled by SPEED. */
export const sec = (seconds: number): number => seconds / SPEED;
/** Milliseconds, scaled by SPEED. */
export const ms = (millis: number): number => Math.round(millis / SPEED);
export const EASE = [0.65, 0, 0.35, 1] as const;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
