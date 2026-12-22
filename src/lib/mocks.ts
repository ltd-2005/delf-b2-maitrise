import type { Pack } from "./types";

/** The mock exams of the open course. The original course's are stored as 3 and 4, so their marks never mix with a course file's 1 and 2. */
export const mocksOf = (pack: Pack): number[] => [...new Set(pack.units.map((u) => u.mock))].filter(Boolean).sort();
export const mockName = (n: number): string => `Mock exam ${n > 2 ? n - 2 : n}`;
