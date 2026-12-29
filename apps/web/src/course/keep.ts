import type { PcStore } from '../pc/store.ts';

const AFTER = 500;

/**
 * Saves what he does on a practice PC: a moment after each change, and at once when he leaves the page or closes the window.
 * The function that comes back ends this. With `false` it forgets what is not saved yet, because the task is over.
 */
export function keepSaved(store: PcStore, save: () => void): (last?: boolean) => void {
  let timer = 0;
  const forget = () => {
    window.clearTimeout(timer);
    timer = 0;
  };
  const saveNow = () => {
    if (!timer) return;
    forget();
    save();
  };
  const hidden = () => {
    if (document.hidden) saveNow();
  };
  const stop = store.subscribe(() => {
    forget();
    timer = window.setTimeout(saveNow, AFTER);
  });
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('pagehide', saveNow);
  return (last = true) => {
    if (last) saveNow();
    forget();
    stop();
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('pagehide', saveNow);
  };
}
