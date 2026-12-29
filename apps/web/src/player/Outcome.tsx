import { PEOPLE } from '@lumen/content/company';
import { COMMON_MISHAPS } from '@lumen/content/mishaps';
import type { Mishap, Task } from '@lumen/content/types';
import { useEffect, useRef, useState } from 'react';
import { play } from '../lib/sound.ts';
import { clock, t } from '../text/en.ts';
import type { Bench } from './bench.ts';
import css from './bench.module.css';
import { Box, Tick, together } from './parts.tsx';

/** Watches for accidents. He reads what happened, and can go back to the moment before. */
export function useMishap(bench: Bench, active: boolean): { mishap: Mishap | null; goBack: () => void; stay: () => void; count: number } {
  const [mishap, setMishap] = useState<Mishap | null>(null);
  const [seen, setSeen] = useState<Mishap[]>([]);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    const all = [...(bench.task.mishaps ?? []), ...COMMON_MISHAPS];
    return bench.store.subscribe(() => {
      const pc = bench.store.get();
      setSeen((old) => old.filter((m) => m.when(pc)));
      setMishap((now) => {
        if (now) return now.when(pc) ? now : null;
        return all.find((m) => m.when(pc) && !seen.includes(m)) ?? null;
      });
    });
  }, [bench, active, seen]);
  useEffect(() => {
    if (!mishap) return;
    play('look');
    setCount((n) => n + 1);
  }, [mishap]);
  return {
    mishap,
    count,
    goBack: () => {
      if (mishap) bench.backTo((pc) => !mishap.when(pc));
      setMishap(null);
    },
    stay: () => {
      if (mishap) setSeen((old) => [...old, mishap]);
      setMishap(null);
    },
  };
}

export const MishapBox = ({ say, goBack, stay }: { say: string; goBack: () => void; stay: () => void }) => (
  <Box tone="red" title={t.bench.happened}>
    <p>{say}</p>
    <button type="button" className={css.main} onClick={goBack}>{t.bench.goBack}</button>
    <button type="button" className={css.plain} onClick={stay}>{t.bench.stay}</button>
  </Box>
);

/** The name of a kept file without its extension, and the folder on the left of File Explorer where it is. */
const placeOf = (path: string): [name: string, folder: string] => {
  const parts = path.split('/');
  return [(parts.at(-1) ?? '').replace(/\.\w+$/, ''), parts[0] ?? ''];
};

export function DoneBox({ task, said, seconds, best, next, label = t.bench.next }: { task: Task; said: string; seconds?: number; best?: number | null; next: () => void; label?: string }) {
  const button = useRef<HTMLButtonElement>(null);
  // After a long request the button would stand below the edge of the panel.
  useEffect(() => { button.current?.scrollIntoView({ block: 'nearest' }); }, []);
  return (
    <>
      <Box tone="green" title={<><Tick /> {t.bench.done}</>}>
        <p>{together(said)}</p>
        <div className={css.quote}>
          <p className={css.who}>{t.bench.writesBack(PEOPLE[task.from].name)}</p>
          <p>{together(task.reply)}</p>
        </div>
        {seconds !== undefined && (
          <p className={css.small}>
            {t.bench.time(clock(seconds))}
            {best !== null && best !== undefined && <><br />{seconds < best ? t.bench.faster(best - seconds) : t.bench.best(clock(best))}</>}
          </p>
        )}
        {task.keep && <p className={css.small}>{t.bench.keep(...placeOf(task.keep))}</p>}
      </Box>
      <button ref={button} type="button" className={css.main} data-next="" onClick={next}>{label}</button>
    </>
  );
}
