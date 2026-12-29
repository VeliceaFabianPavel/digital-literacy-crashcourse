import type { Pc } from '@lumen/sim';
import type { Colleague } from './company.ts';

/**
 * One thing to do on the practice PC. `t` is the name that the thing carries in its data-t attribute.
 * "maximize@notepad" means the maximize button of the Notepad window.
 */
export type Action =
  | { do: 'click' | 'double' | 'right' | 'hover'; t: string; ctrl?: boolean; shift?: boolean }
  /** Types into a box. What was in the box before is replaced, unless `add` is set. On a line of a document the text goes to its end. */
  | { do: 'type'; t: string; text: string; add?: boolean; enter?: boolean }
  /** Types where the cursor is, over the selected words, without a click. */
  | { do: 'write'; t: string; text: string }
  /** Presses keys, written as "Ctrl+C". `t` is the thing to click first, when the keys need one. */
  | { do: 'press'; keys: string; t?: string }
  | { do: 'drag'; t: string; to: string }
  /** Selects words inside a text. */
  | { do: 'select'; t: string; text: string }
  | { do: 'slide'; t: string; value: number }
  | { do: 'wait'; ms: number };

export interface Step {
  /** The instruction that he reads. */
  say: string;
  act: Action;
  /** The step is finished when this is true. Without it, the step is finished when he did the action. */
  until?: (pc: Pc) => boolean;
}

export type Verdict = { ok: true; said: string } | { ok: false; why: string };

/** A mistake that has a result in real life. The learner reads what happened and can go back. */
export interface Mishap {
  when: (pc: Pc) => boolean;
  say: string;
}

export interface Task {
  id: string;
  title: string;
  minutes: number;
  competences: string[];
  /** Who asks, and in which words. */
  from: Colleague;
  ask: string;
  start: (pc: Pc) => void;
  goal: (pc: Pc) => Verdict;
  /** The way that the demonstration and the guided exercise take. */
  guide: Step[];
  /** A second correct way, played by the tests. */
  other?: Action[];
  /** A believable wrong result, played by the tests, and a part of what the check then says. */
  wrong: { act: Action[]; expect: string };
  hints: { question: string; area: string };
  mishaps?: Mishap[];
  /** What the colleague writes back. */
  reply: string;
  /** The file that he keeps on his own practice PC. */
  keep?: string;
}

/** One result that the final assessment looks at. Nobody helps him with it, and he reads the verdict only at the end. */
export interface FinalTask {
  id: string;
  title: string;
  competences: string[];
  /** What he should repeat when this did not work. */
  skills: string[];
  goal: (pc: Pc) => Verdict;
  /** One correct way, played by the tests. */
  way: Action[];
  wrong: { act: Action[]; expect: string };
}

/** A request on the morning of the assessment. The three emails are one request with three results. */
export interface FinalRequest {
  id: string;
  title: string;
  from: Colleague;
  ask: string;
  start: (pc: Pc) => void;
  tasks: FinalTask[];
}

export interface Question {
  id: string;
  competence: string;
  ask: string;
  options: { text: string; right?: boolean; because: string }[];
}

export interface Screen {
  title: string;
  /** Paragraphs. [[word]] or [[word|as written here]] opens the meaning of a word. */
  text: string[];
  keys?: { keys: string; does: string }[];
}

export interface Skill {
  id: string;
  day: number;
  title: string;
  minutes: number;
  /** For when he has time. The day can end without it. */
  extra?: true;
  competences: string[];
  /** "This morning you could not do this. Now you can": the end of that sentence. */
  can: string;
  lesson: Screen[];
  questions: Question[];
  /** The task for "See it" and "Do it with help". */
  practice: Task;
  alone: Task;
  /** The task that comes back days later. */
  again: Task;
}

/** A file that he brings back. `parts` holds the files inside a zip, a Word or an Excel file by their path. */
export interface HandedIn {
  name: string;
  bytes: Uint8Array;
  parts: Record<string, Uint8Array>;
}
/** One thing that the check looked at, with an exact answer. */
export interface Point {
  ok: boolean;
  text: string;
}

/** Work on his own PC. */
export interface RealTask {
  id: string;
  day: number;
  title: string;
  minutes: number;
  extra?: true;
  competences: string[];
  skills: string[];
  why: string;
  steps: string[];
  /** The practice file to download, by its name in the materials folder. */
  file?: string;
  /** Checks the file that he brings back. */
  check?: { accept: 'docx' | 'xlsx' | 'zip'; run: (files: HandedIn) => Point[] };
  /** Without a file to check, he ticks what he sees on his own screen. */
  confirm?: string[];
}

export interface Day {
  n: number;
  title: string;
  goal: string;
  /** Lines for the cheat sheet of the day. */
  sheet: { heading: string; lines: string[] }[];
}

export interface Term {
  word: string;
  meaning: string;
}
