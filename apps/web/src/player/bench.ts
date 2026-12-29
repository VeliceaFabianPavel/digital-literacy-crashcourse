import type { Task } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import type { Patch } from 'immer';
import { createPcStore, type PcStore } from '../pc/store.ts';
import { startOf } from './start.ts';

/** One moment of a recording: what changed on the screen, and where he clicked. */
export interface Frame {
  at: number;
  patches?: Patch[];
  x?: number;
  y?: number;
}
export interface Recording {
  task: string;
  day: number;
  looks?: Pc['system'] | undefined;
  frames: Frame[];
}

const HISTORY = 400;
const LONGEST_RECORDING = 3000;

/** The practice PC during one task: its state, everything that happened, and the way back. */
export interface Bench {
  store: PcStore;
  task: Task;
  day: number;
  start: Pc;
  past: { pc: Pc; frames: number }[];
  recording: Recording;
  startedAt: number;
  reset: () => void;
  /** Goes on where he left the task. His time goes on too, and a replay begins at this place. */
  goOn: (pc: Pc, seconds: number) => void;
  /** Goes back to the last moment when this was not true. */
  backTo: (wasFine: (pc: Pc) => boolean) => void;
  click: (at: { x: number; y: number }) => void;
}

export function createBench(task: Task, day: number, looks?: Pc['system']): Bench {
  const start = startOf(task, day, looks);
  const store = createPcStore(start);
  const now = () => performance.now();
  const bench: Bench = {
    store,
    task,
    day,
    start: store.get(),
    past: [{ pc: store.get(), frames: 0 }],
    recording: { task: task.id, day, looks, frames: [] },
    startedAt: now(),
    reset() {
      bench.past = [{ pc: bench.start, frames: 0 }];
      bench.recording = { ...bench.recording, frames: [] };
      bench.startedAt = now();
      store.set(bench.start);
    },
    goOn(pc, seconds) {
      bench.startedAt = now() - seconds * 1000;
      bench.recording.frames.push({ at: seconds * 1000, patches: [{ op: 'replace', path: [], value: pc }] });
      store.set(pc);
    },
    backTo(wasFine) {
      const at = bench.past.findLastIndex(({ pc }) => wasFine(pc));
      bench.past = bench.past.slice(0, Math.max(1, at + 1));
      const last = bench.past.at(-1);
      bench.recording.frames.length = last?.frames ?? 0;
      store.set(last?.pc ?? bench.start);
    },
    click({ x, y }) {
      if (bench.recording.frames.length < LONGEST_RECORDING) bench.recording.frames.push({ at: now() - bench.startedAt, x, y });
    },
  };
  store.onPatch = (patches) => {
    if (bench.recording.frames.length >= LONGEST_RECORDING) return;
    // The undo lists hold whole copies of the disk. A replay does not need them.
    const shown = patches.filter((p) => !p.path.includes('undo') && !p.path.includes('redo'));
    if (shown.length) bench.recording.frames.push({ at: now() - bench.startedAt, patches: shown });
  };
  store.subscribe(() => {
    const pc = store.get();
    if (bench.past.at(-1)?.pc === pc) return;
    bench.past.push({ pc, frames: bench.recording.frames.length });
    if (bench.past.length > HISTORY) bench.past.shift();
  });
  return bench;
}

export const secondsOn = (bench: Bench): number => Math.round((performance.now() - bench.startedAt) / 1000);
