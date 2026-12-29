import { emptyBin } from './fs.ts';
import { addMinutes, note, notify, type Pc } from './pc.ts';
import { closeFlyouts, isDirty } from './windows.ts';

/** Settings > Windows Update. */
export function checkUpdates(pc: Pc): void {
  note(pc, 'checked-updates');
  pc.system.update = pc.system.updates.length ? 'found' : 'current';
}
export const installUpdates = (pc: Pc): void => {
  pc.system.update = 'downloading';
};
export const updatesReady = (pc: Pc): void => {
  if (pc.system.update === 'downloading') pc.system.update = 'restart';
};
/** Start > Power > Restart. Windows waits when something is not saved. */
export function askRestart(pc: Pc): void {
  closeFlyouts(pc);
  if (pc.windows.some(isDirty)) pc.dialog = { kind: 'restart' };
  else restartPc(pc);
}

/** Restarting closes every app. Work that was not saved is lost. */
export function restartPc(pc: Pc): void {
  if (pc.windows.some((w) => !w.frozen && isDirty(w))) note(pc, 'lost-work');
  note(pc, 'restarted');
  pc.dialog = null;
  // What starts together with Windows is back after a restart.
  pc.system.load = pc.system.load.filter((p) => pc.system.startup.some((s) => s.id === p.id && s.on));
  if (pc.system.update === 'restart') Object.assign(pc.system, { update: 'done', updates: [] });
  pc.windows = [];
  pc.now = addMinutes(pc.now, 4);
  pc.shell.locked = true;
}

/** Settings > System > Storage. */
export function cleanStorage(pc: Pc): void {
  const { storage } = pc.system;
  if (storage.picked.includes('bin')) emptyBin(pc.fs);
  storage.items = storage.items.map((i) => (storage.picked.includes(i.id) ? { ...i, gb: 0 } : i));
  storage.picked = [];
}
export const usedStorage = (pc: Pc): number => Math.round((108 + pc.system.storage.items.reduce((sum, i) => sum + i.gb, 0)) * 10) / 10;

export function uninstall(pc: Pc, name: string): void {
  pc.system.installed = pc.system.installed.filter((n) => n !== name);
  for (const p of Object.values(pc.system.privacy)) delete p.apps[name];
  pc.system.startup = pc.system.startup.filter((s) => !s.name.startsWith(name));
  pc.system.load = pc.system.load.filter((p) => !p.name.startsWith(name));
  notify(pc, 'Settings', `${name} was uninstalled`, 'The app is no longer on this PC.');
}

/** Task Manager > End task. */
export function endTask(pc: Pc, id: string): void {
  const w = pc.windows.find((v) => v.id === id);
  if (w) {
    if (!w.frozen && isDirty(w)) note(pc, 'lost-work');
    note(pc, w.frozen ? `ended:${w.app}` : `ended-working:${w.app}`);
    pc.windows = pc.windows.filter((v) => v.id !== id);
  }
  if (pc.system.load.some((p) => p.id === id)) {
    note(pc, `ended:${id}`);
    pc.system.load = pc.system.load.filter((p) => p.id !== id);
  }
}

/** Windows Security > Virus & threat protection. */
export function startScan(pc: Pc): void {
  pc.security.scanning = true;
}
export function finishScan(pc: Pc): void {
  Object.assign(pc.security, { scanning: false, scanned: true });
}
export function removeThreat(pc: Pc): void {
  const { threat } = pc.security;
  if (threat) pc.security.threat = { ...threat, removed: true };
}
