import { useSyncExternalStore } from 'react';

export interface Prefs {
  sound: boolean;
  slow: boolean;
}

const KEY = 'lumen-prefs';
const quiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function read(): Prefs {
  const start: Prefs = { sound: !quiet(), slow: false };
  const saved = localStorage.getItem(KEY);
  if (!saved) return start;
  const parsed: unknown = JSON.parse(saved);
  return typeof parsed === 'object' && parsed !== null ? { ...start, ...parsed } : start;
}

let prefs = read();
const listeners = new Set<() => void>();

export const getPrefs = (): Prefs => prefs;
export function setPrefs(change: Partial<Prefs>): void {
  prefs = { ...prefs, ...change };
  localStorage.setItem(KEY, JSON.stringify(prefs));
  for (const listener of listeners) listener();
}
export const usePrefs = (): Prefs =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getPrefs);
