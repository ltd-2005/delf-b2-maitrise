export type Skill = "co" | "ce" | "pe" | "po";

/** A paragraph is a list of sentences. Speaker turns start with "– "; **bold** marks headings and emphasis. */
export type Para = string[];

export interface Question {
  q: string;
  o: string[];
  /** Text that follows the chosen option, for gap sentences. */
  suf: string | null;
  a: number;
  /** Exam points as printed, for example "1,5". Only set in mock exams. */
  pts: string | null;
  doc: number | null;
  /** Which language the options are in, when it isn't French. */
  lang?: "en";
  /** A hint in French, if the course has one. */
  h: string;
  /** Indices of the sentences that prove the answer. */
  ev: number[];
  en: string;
  fr: string;
}

export interface Unit {
  id: string;
  skill: "co" | "ce";
  /** 0 = practice, otherwise the number of its mock exam. */
  mock: number;
  n: number;
  title: string;
  en: string;
  src: string;
  lead: string;
  gloss: [fr: string, def: string, en: string][];
  q: Question[];
  track?: string;
  p?: Para[];
}

interface StepBase { q: string; en: string; fr: string }
export type Step =
  | (StepBase & { t: "one"; o: string[]; a: number })
  | (StepBase & { t: "many"; o: string[]; a: number[] })
  | (StepBase & { t: "match"; l: string[]; r: string[]; a: number[] })
  | (StepBase & { t: "order"; items: string[] })
  | (StepBase & { t: "cloze"; text: string; bank: string[] | null })
  | (StepBase & { t: "open"; model: string });

export interface Activity {
  id: string;
  skill: Skill;
  n: number;
  fr: string;
  en: string;
  stage: string;
  tracks: string[];
  steps: Step[];
  docs: { title: string; src: string; p: Para[] }[];
}

export interface Track { p: Para[]; t: [number, number][]; two: boolean }

export interface WritingTask {
  id: string; fr: string; en: string; kind: string; subject: string;
  plan: string[]; tips: [en: string, fr: string][]; model: Para[]; words: number;
  doc: { title: string; src: string; p: Para[] } | null;
}

export interface SpeakingTopic {
  id: string; title: string; en: string; src: string; p: Para[];
  words: string; prob: string; args: string[]; qs: string[];
  track: string | null; model: Para[] | null;
}

export type GridRow = [name: string, max: number, fr: string, en: string];
export interface PhraseDeck { skill: Skill | "abr" | "voc"; fr: string; en: string; items: [fr: string, en: string][] }

/** Every string is a "French~English" pair. */
export interface Guide {
  intro: string; facts: [string, string][]; ex: [string, string][]; can: string[]; task: string; tips: string[];
  gram: string[]; culture: string[]; ready: string[]; before: string[]; day: string[];
}

/** A multiple-choice question that stands on its own. The right answer comes first; the app shuffles. */
export interface Quick { id: string; q: string; o: [string, string, string]; en: string; fr: string; title?: string; p?: Para[] }
export type QuizKind = "voc" | "gram" | "read";
export interface QuickSet { id: string; fr: string; en: string; cat: string; items: Quick[] }
/** What the flashcard and quiz pages share between courses. Reading questions about the same passage stay together. */
export interface Extra { sets: QuickSet[]; themes: PhraseDeck[]; bank: { voc: Quick[]; gram: Quick[]; read: Quick[][] } }

export interface Pack {
  /** "open" is the original course that comes with the app; "book" is a course file. */
  id: "open" | "book";
  extra: Extra;
  units: Unit[];
  acts: Activity[];
  tracks: Record<string, Track>;
  writing: WritingTask[];
  speaking: SpeakingTopic[];
  grid: { pe: GridRow[]; po: GridRow[] };
  /** "French~English" pairs. */
  self: Record<Skill, string[]>;
  strat: Record<Skill, string[]>;
  day: string[];
  phrases: PhraseDeck[];
  /** The opening and closing pages of each chapter. Missing from older course files. */
  guide?: Partial<Record<Skill, Guide>>;
  /** English names of the preparation stages. */
  stages?: Record<string, string>;
}

/** What is open on top of the page. */
export type Open =
  | { k: "unit"; id: string }
  | { k: "act"; id: string }
  | { k: "write"; id: string }
  | { k: "speak"; id: string }
  | { k: "mock"; n: number; part: Skill }
  | { k: "cards"; deck?: string }
  | { k: "redo" }
  | { k: "quiz" }
  | { k: "set"; id: string };
