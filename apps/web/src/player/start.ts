import { basePc } from '@lumen/content/base';
import type { Task } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';

/** The practice PC as a task begins. */
export function startOf(task: Pick<Task, 'start'>, day: number, looks?: Pc['system']): Pc {
  const pc = basePc(day);
  if (looks) {
    // What he set for himself, such as bigger text, stays with him in every task.
    const { textSize, contrast, pointer, nightLight } = looks;
    Object.assign(pc.system, { textSize, contrast, pointer, nightLight });
  }
  task.start(pc);
  return pc;
}
