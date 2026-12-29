import { active, childByName, find, pathOf, winOf, type AppId, type FsNode, type Pc, type Win } from '@lumen/sim';
import type { Action, Step, Verdict } from './types.ts';

type Until = (pc: Pc) => boolean;
const step = (say: string, act: Action, until?: Until): Step => ({ say, act, ...(until && { until }) });

export const click = (t: string, say: string, until?: Until): Step => step(say, { do: 'click', t }, until);
export const double = (t: string, say: string, until?: Until): Step => step(say, { do: 'double', t }, until);
export const right = (t: string, say: string, until?: Until): Step => step(say, { do: 'right', t }, until);
export const hover = (t: string, say: string, until: Until): Step => step(say, { do: 'hover', t }, until);
export const type = (t: string, text: string, say: string, until?: Until): Step => step(say, { do: 'type', t, text }, until);
export const typeEnter = (t: string, text: string, say: string, until?: Until): Step => step(say, { do: 'type', t, text, enter: true }, until);
export const write = (t: string, text: string, say: string, until?: Until): Step => step(say, { do: 'write', t, text }, until);
export const press = (keys: string, say: string, until?: Until, t?: string): Step => step(say, { do: 'press', keys, ...(t && { t }) }, until);
export const drag = (t: string, to: string, say: string, until: Until): Step => step(say, { do: 'drag', t, to }, until);
export const select = (t: string, text: string, say: string, until?: Until): Step => step(say, { do: 'select', t, text }, until);

/** Short forms for the routes that only the tests play. */
export const go = {
  click: (t: string): Action => ({ do: 'click', t }),
  ctrlClick: (t: string): Action => ({ do: 'click', t, ctrl: true }),
  shiftClick: (t: string): Action => ({ do: 'click', t, shift: true }),
  double: (t: string): Action => ({ do: 'double', t }),
  right: (t: string): Action => ({ do: 'right', t }),
  hover: (t: string): Action => ({ do: 'hover', t }),
  type: (t: string, text: string): Action => ({ do: 'type', t, text }),
  typeEnter: (t: string, text: string): Action => ({ do: 'type', t, text, enter: true }),
  write: (t: string, text: string): Action => ({ do: 'write', t, text }),
  press: (keys: string, t?: string): Action => ({ do: 'press', keys, ...(t && { t }) }),
  drag: (t: string, to: string): Action => ({ do: 'drag', t, to }),
  select: (t: string, text: string): Action => ({ do: 'select', t, text }),
  slide: (t: string, value: number): Action => ({ do: 'slide', t, value }),
  wait: (ms: number): Action => ({ do: 'wait', ms }),
};

/** The first test that fails gives the answer. When all pass, `said` names what he did. */
export function judge(said: string, ...tests: [passed: boolean, why: string][]): Verdict {
  const failed = tests.find(([passed]) => !passed);
  return failed ? { ok: false, why: failed[1] } : { ok: true, said };
}

/** The first problem gives the answer of the check. */
export const verdict = (said: string, ...problems: (string | null | false | undefined)[]): Verdict => {
  const why = problems.find((p) => p);
  return why ? { ok: false, why } : { ok: true, said };
};

export const has = (pc: Pc, path: string): boolean => Boolean(find(pc.fs, path));
export const at = (pc: Pc, path: string): FsNode | undefined => find(pc.fs, path);

/** Finds a file by its name wherever it is now. */
export const whereIs = (pc: Pc, name: string): FsNode | undefined =>
  Object.values(pc.fs.nodes).find((n) => n.name.toLowerCase() === name.toLowerCase());

export const placeText = (pc: Pc, node: FsNode | undefined): string => {
  if (!node?.parent) return 'nowhere';
  return pathOf(pc.fs, node.parent).replaceAll('/', ' > ') || 'This PC';
};

export const inFolder = (pc: Pc, folder: string, name: string): boolean => {
  const f = find(pc.fs, folder);
  return Boolean(f && childByName(pc.fs, f.id, name));
};

export const inFront = (app: AppId) => (pc: Pc): boolean => active(pc)?.app === app;
/** A new, empty document of the same program does not count. */
export const documentInFront = (app: 'word' | 'sheet' | 'notepad') => (pc: Pc): boolean => {
  const w = active(pc);
  return w?.app === app && 'file' in w.data && w.data.file !== null;
};
export const openOn = (pc: Pc, app: AppId): boolean => Boolean(winOf(pc, app));
export const explorerAt = (folder: string) => (pc: Pc): boolean => winOf(pc, 'explorer')?.data.folder === find(pc.fs, folder)?.id;
export const selected = (name: string) => (pc: Pc): boolean => {
  const w = winOf(pc, 'explorer');
  return Boolean(w?.data.selected.some((id) => pc.fs.nodes[id]?.name === name) || pc.desktop.selected.some((id) => pc.fs.nodes[id]?.name === name));
};
export const fileOpen = (pc: Pc, name: string): Win | undefined =>
  pc.windows.find((w) => 'file' in w.data && w.data.file !== null && pc.fs.nodes[w.data.file]?.name === name);
export const fileInFront = (name: string) => (pc: Pc): boolean => {
  const w = active(pc);
  return w !== undefined && w === fileOpen(pc, name);
};
