import type { Task } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { useEffect, useState, type ReactNode } from 'react';
import { createPcStore } from '../pc/store.ts';
import { t } from '../text/en.ts';
import css from './bench.module.css';
import { DemoPanel, Pointer } from './DemoPanel.tsx';
import { Asks, Ring } from './parts.tsx';
import { startOf } from './start.ts';
import { targetOf } from './tracker.ts';
import { useDemo } from './useDemo.ts';
import { Workbench } from './Workbench.tsx';

/** A demonstration of one task. `children` is what he can do next. */
export function SeeIt({ task, day, looks, mode, leave, finished, children }: { task: Task; day: number; looks: Pc['system'] | undefined; mode: string; leave: () => void; finished?: (pc: Pc) => void; children: (finished: boolean) => ReactNode }) {
  const [start] = useState(() => startOf(task, day, looks));
  const [store] = useState(() => createPcStore(start));
  const demo = useDemo(store, start, task.guide);
  const step = task.guide[demo.index];
  useEffect(() => {
    if (demo.finished) finished?.(store.get());
  }, [demo.finished, finished, store]);
  return (
    <Workbench store={store} mode={mode} title={task.title} watch leave={leave}>
      <Asks from={task.from} text={task.ask} />
      <DemoPanel steps={task.guide} demo={demo} />
      {children(demo.finished)}
      {demo.finished || <p className={css.small}>{t.demo.ready}</p>}
      <Ring target={step && targetOf(step)} screen={store} />
      <Pointer demo={demo} />
    </Workbench>
  );
}
