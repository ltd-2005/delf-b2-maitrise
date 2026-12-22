/** What the page can use when it runs as a Claude artifact. Everywhere else each of these is null and the app copes. */
export interface Snap { exists: boolean; data(): Record<string, unknown> | undefined; metadata?: { fromCache?: boolean } }
export interface DocRef { get(): Promise<Snap>; set(v: unknown): Promise<unknown>; onSnapshot(cb: (s: Snap) => void, err?: (e: unknown) => void): () => void }
interface Db { doc(path: string): DocRef }
interface User { id(): Promise<string> }
interface Downloads { save(f: { filename: string; data: string | Blob }): Promise<unknown> }
export interface SampleOpts { onText?: (e: { text: string }) => void; signal?: AbortSignal; modelTier?: "quick" | "default" | "complex"; cache?: boolean }
export interface Sample {
  (input: string, opts?: SampleOpts): Promise<{ text: string; truncated?: boolean }>;
  json<T>(input: string, opts?: SampleOpts): Promise<T>;
}
interface Hot { ready?: (start: (data: unknown) => void) => void; snapshot?: (fn: () => unknown) => void; data?: unknown }
interface Runtime { use(name: string): Promise<unknown>; hot?: Hot }

declare global { interface Window { claude?: Runtime } }

async function use<T>(name: string): Promise<T | null> {
  try { return ((await window.claude?.use(name)) as T) ?? null; } catch { return null; }
}
export const claudeDb = () => use<Db>("db");
export const claudeUser = () => use<User>("user");
export const claudeDownloads = () => use<Downloads>("downloads");
export const claudeSample = () => use<Sample>("sample");
export const hot = (): Hot | undefined => window.claude?.hot;

export function sampleError(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === "not_granted") return "Claude isn’t allowed on this page yet. Reload it and allow Claude when asked.";
  if (code === "rate_limited") return "Claude has reached your usage limit for now. Try again later.";
  if ((e as Error | null)?.name === "AbortError") return "Stopped.";
  return "Claude couldn’t answer. Your text is safe; try again in a moment.";
}
