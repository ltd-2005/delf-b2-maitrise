import { useMemo } from "react";
import { usePack } from "./content";
import { schedule, sequence } from "./plan";
import { doneOn, today, useExam, usePerWeek, useStore } from "./store";

/** The course spread over the days left, and what is done so far. */
export function usePlan() {
  const pack = usePack();
  const state = useStore((s) => s);
  const exam = useExam();
  const week = usePerWeek();
  const items = useMemo(() => sequence(pack), [pack]);
  const done = doneOn(state);
  const plan = useMemo(() => schedule(items, done, today(), exam, week), [items, state.acts, state.units, state.works, state.mocks, exam, week]); // eslint-disable-line react-hooks/exhaustive-deps
  return { pack, state, exam, week, items, done, plan };
}
