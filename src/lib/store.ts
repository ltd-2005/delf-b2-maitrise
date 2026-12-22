import { useSyncExternalStore } from "react";
import { claudeDb, claudeUser, type DocRef } from "./claude";
import { iso } from "./dates";
import { defaultExam } from "./plan";
import type { Card } from "./srs";

export interface UnitRec { at: number; a: (number | null)[]; right: number; best: number; of: number; n: number; on: string }
export interface ActRec { at: number; ok: number; of: number; on: string }
export interface WorkRec { at: number; text: string; secs: number; grid?: number[]; on?: string }
export interface MockRec { at: number; score: number; of: number; on: string; a?: Record<string, (number | null)[]> }
export interface Val<T> { at: number; v: T }

export interface State {
  settings: Record<string, Val<string | number>>;
  units: Record<string, UnitRec>;
  acts: Record<string, ActRec>;
  cards: Record<string, Card>;
  redo: Record<string, Card>;
  works: Record<string, WorkRec>;
  mocks: Record<string, MockRec>;
  self: Record<string, Val<number>>;
  days: Record<string, Val<number>>;
}
export type Slice = keyof State;

export const EMPTY: State = { settings: {}, units: {}, acts: {}, cards: {}, redo: {}, works: {}, mocks: {}, self: {}, days: {} };
const SLICES = Object.keys(EMPTY) as Slice[];
const KEY = "delf-b2.progress";

/** Two copies of your progress, joined entry by entry; the newer entry wins, so two devices never wipe each other. */
export function merge(a: State, b: Partial<State> | undefined): State {
  const out = {} as Record<Slice, Record<string, { at: number }>>;
  for (const k of SLICES) {
    out[k] = { ...(a[k] as Record<string, { at: number }>) };
    const theirs = b?.[k];
    if (theirs && typeof theirs === "object")
      for (const [id, v] of Object.entries(theirs as Record<string, { at: number }>))
        if (v && typeof v === "object" && (!out[k][id] || (v.at ?? 0) > (out[k][id].at ?? 0))) out[k][id] = v;
  }
  return out as unknown as State;
}

function readLocal(): State {
  try { return merge(EMPTY, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { return EMPTY; }
}

let state: State = readLocal();
export type Sync = "device" | "saving" | "account" | "error";
let sync: Sync = "device";
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const getState = () => state;
export const useStore = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state));
export const useSync = () => useSyncExternalStore(subscribe, () => sync);

const remote: Partial<Record<Slice, DocRef>> = {};
const dirty = new Set<Slice>();
let localTimer = 0, remoteTimer = 0, writing = false;

function saveLocal() {
  clearTimeout(localTimer);
  localTimer = 0;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode or full: the account copy still works */ }
}

async function push() {
  if (writing) return;
  writing = true;
  try {
    for (const k of [...dirty]) {
      const ref = remote[k];
      if (!ref) continue;
      dirty.delete(k);
      try { await ref.set(JSON.parse(JSON.stringify({ v: state[k] }))); /* drops undefined fields, which the database refuses */ } catch (e) { dirty.add(k); throw e; }
    }
    sync = "account";
  } catch {
    sync = "error";
    remoteTimer = window.setTimeout(push, 15000);
  }
  writing = false;
  tell();
  if (sync === "account" && [...dirty].some((k) => remote[k])) remoteTimer = window.setTimeout(push, 800);
}

function changed(k: Slice) {
  if (!localTimer) localTimer = window.setTimeout(saveLocal, 250);
  dirty.add(k);
  if (remote[k]) {
    if (sync !== "saving") sync = "saving";
    clearTimeout(remoteTimer);
    remoteTimer = window.setTimeout(push, 1200);
  }
  tell();
}

export function put<K extends Slice>(slice: K, id: string, value: State[K][string]) {
  state = { ...state, [slice]: { ...state[slice], [id]: value } };
  changed(slice);
}

export function importState(json: string) {
  const data = JSON.parse(json) as Partial<State>;
  if (!data || typeof data !== "object" || !SLICES.some((k) => k in data)) throw new Error("not a progress file");
  state = merge(state, data);
  SLICES.forEach(changed);
}
export const exportState = () => JSON.stringify(state, null, 1);

/** Joins the copy kept with your Claude account, when the page has one. Nothing is written before that copy has been read. */
export async function connect() {
  const [db, user] = await Promise.all([claudeDb(), claudeUser()]);
  if (!db || !user) return;
  let id: string;
  try { id = await user.id(); } catch { return; }
  if (!id) return;
  for (const k of SLICES) {
    const ref = db.doc(`data/users/${id}/${k}`);
    ref.onSnapshot((snap) => {
      const theirs = snap.exists ? (snap.data()?.v as State[Slice] | undefined) : undefined;
      const before = state[k];
      const next = merge(state, { [k]: theirs } as Partial<State>)[k];
      if (JSON.stringify(next) !== JSON.stringify(before)) {
        state = { ...state, [k]: next };
        if (!localTimer) localTimer = window.setTimeout(saveLocal, 250);
      }
      if (snap.metadata?.fromCache) return tell();
      const first = !remote[k];
      remote[k] = ref;
      // This device knew something the account didn't.
      if (first && JSON.stringify(next) !== JSON.stringify(theirs ?? {})) { dirty.add(k); clearTimeout(remoteTimer); remoteTimer = window.setTimeout(push, 600); }
      else if (first && sync === "device") sync = "account";
      tell();
    }, () => { if (sync !== "account") sync = "error"; tell(); });
  }
}

window.addEventListener("pagehide", saveLocal);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { saveLocal(); if (dirty.size) void push(); } });

// ——— Settings and small helpers ———

export const today = () => iso(new Date());
export type Explain = "both" | "en" | "fr";
const setting = <T extends string | number>(s: State, k: string, d: T): T => (s.settings[k]?.v as T) ?? d;
export const useExam = () => useStore((s) => setting(s, "exam", defaultExam(START)));
export const useExplain = () => useStore((s) => setting<Explain>(s, "explain", "both"));
export const usePerWeek = () => useStore((s) => setting<number>(s, "week", 6));
export const useMode = () => useStore((s) => setting<"guided" | "exam">(s, "mode", "guided"));
export const setSetting = (k: string, v: string | number) => put("settings", k, { at: Date.now(), v });
export const examDate = () => setting(state, "exam", defaultExam(START));

/** The first day the app was opened: the default exam date counts from it, so it doesn't slide forward every day. */
const START = (state.settings.start?.v as string) ?? today();
if (!state.settings.start) put("settings", "start", { at: 1, v: START });

/** Adds study time to today. */
export function logTime(min: number) {
  const d = today();
  put("days", d, { at: Date.now(), v: Math.round(((state.days[d]?.v ?? 0) + min) * 100) / 100 });
}

export const doneOn = (s: State) => (id: string): string | undefined =>
  s.acts[id]?.on ?? s.units[id]?.on ?? s.works[id]?.on ?? (id.startsWith("mock") ? s.mocks[`${id[4]}:${id.slice(5)}`]?.on : undefined);
