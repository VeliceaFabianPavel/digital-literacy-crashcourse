import { bestTime, type Task, type TaskMode } from '@lumen/content';
import type { Pc } from '@lumen/sim';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dropThing, getThing, putThing } from '../course/db.ts';
import { keepSaved } from '../course/keep.ts';
import { ownLooks, sendToOwnPc } from '../course/own.ts';
import { courseState, record } from '../course/store.ts';
import { Alone, type Result } from '../player/Alone.tsx';
import { createBench, secondsOn, type Bench } from '../player/bench.ts';
import css from '../player/bench.module.css';
import { SeeIt } from '../player/SeeIt.tsx';
import { WithHelp } from '../player/WithHelp.tsx';
import { TooSmall, useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';

export type PracticeMode = 'see' | Exclude<TaskMode, 'final'>;

interface Props {
  task: Task;
  day: number;
  mode: PracticeMode;
  leave: () => void;
  next: () => void;
  skip?: () => void;
  nextLabel?: string;
  /** Stands in the bar at the top in place of the name of the mode. */
  heading?: string;
}

/** The task that he left in the middle, so that he can go on at the same place. */
interface Paused { task: string; mode: PracticeMode; pc: Pc; seconds: number }
const REPLAYS = 'replays';

interface Ready {
  bench: Bench;
  looks: Pc['system'] | undefined;
  /** The task is over: nothing of it is kept for the next time. */
  over: () => Promise<void>;
}

function usePausedBench(task: Task, day: number, mode: PracticeMode): Ready | null {
  const [ready, setReady] = useState<Ready | null>(null);
  useEffect(() => {
    let live = true;
    let end: (last?: boolean) => void = () => {};
    void Promise.all([ownLooks(), getThing<Paused>('paused')]).then(([looks, paused]) => {
      if (!live) return;
      const bench = createBench(task, day, looks);
      if (paused?.task === task.id && paused.mode === mode) bench.goOn(paused.pc, paused.seconds);
      end = keepSaved(bench.store, () => void putThing('paused', { task: task.id, mode, pc: bench.store.get(), seconds: secondsOn(bench) } satisfies Paused));
      const over = () => {
        end(false);
        return dropThing('paused');
      };
      setReady({ bench, looks, over });
    });
    return () => {
      live = false;
      end();
    };
  }, [task, day, mode]);
  return ready;
}

export default function Practice({ task, day, mode, leave, next, skip, nextLabel, heading = t.modes[mode] }: Props) {
  const wide = useWide();
  const ready = usePausedBench(task, day, mode);
  const [best] = useState(() => bestTime(courseState(), task.id));
  const counted = useRef(false);

  const finish = useCallback(
    async ({ bench, over }: Ready, pc: Pc, result: Result) => {
      await over();
      if (counted.current) return;
      counted.current = true;
      if (mode === 'alone' || mode === 'again') {
        const replays = (await getThing<Record<string, Bench['recording']>>(REPLAYS)) ?? {};
        await putThing(REPLAYS, { ...replays, [task.id]: structuredClone(bench.recording) });
        await sendToOwnPc(task, pc);
      }
      if (mode !== 'see') await record({ kind: 'task', task: task.id, mode, ...result });
    },
    [mode, task],
  );
  const bench = ready?.bench;
  const guided = useCallback((pc: Pc) => ready && void finish(ready, pc, { done: true, help: 0, tries: 1, seconds: 0 }), [ready, finish]);

  if (!wide) return <TooSmall><button type="button" className={css.plain} onClick={leave}>{t.learn.toDay}</button></TooSmall>;
  if (!bench) return null;
  if (mode === 'see') {
    const seen = () => {
      const skill = task.id.split('.')[0] ?? '';
      if (!courseState().skills[skill]?.see) void record({ kind: 'step', skill, step: 'see' });
      next();
    };
    return (
      <SeeIt task={task} day={day} looks={ready.looks} mode={t.modes.see} leave={leave}>
        {(done) => (done ? <button type="button" className={css.main} data-next="" onClick={seen}>{t.demo.now}</button> : <button type="button" className={css.link} data-enough="" onClick={seen}>{t.learn.skipDemo}</button>)}
      </SeeIt>
    );
  }
  if (mode === 'help') return <WithHelp bench={bench} leave={leave} finish={guided} next={next} />;
  return <Alone bench={bench} mode={heading} best={best} leave={leave} finish={(pc, result) => void finish(ready, pc, result)} next={next} skip={skip} {...(nextLabel && { nextLabel })} />;
}
