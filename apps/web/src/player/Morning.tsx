import { FINAL, FINAL_END, FINAL_TASKS, LAST_DAY, startMorning } from '@lumen/content';
import { useEffect, useRef, useState } from 'react';
import { dropThing, putThing } from '../course/db.ts';
import { ownLooks } from '../course/own.ts';
import { record } from '../course/store.ts';
import { MORNING, type Saved } from '../pages/Assessment.tsx';
import { createPcStore, type PcStore } from '../pc/store.ts';
import { t } from '../text/en.ts';
import css from './bench.module.css';
import { Asks, Box, Tick } from './parts.tsx';
import { startOf } from './start.ts';
import { Workbench } from './Workbench.tsx';

const SAVE_AFTER = 800;

/** The final assessment: all requests on one practice PC, no hints, and one check at the end. */
export default function Morning({ from, leave, finished }: { from: Saved | null; leave: () => void; finished: () => void }) {
  const [store, setStore] = useState<PcStore | null>(null);
  const [ticked, setTicked] = useState<string[]>(from?.ticked ?? []);
  const [seconds, setSeconds] = useState(from?.seconds ?? 0);
  const [asking, setAsking] = useState(false);
  const now = useRef({ ticked, seconds });
  now.current = { ticked, seconds };

  useEffect(() => {
    let live = true;
    void ownLooks().then((looks) => {
      if (live) setStore(createPcStore(from?.pc ?? startOf({ start: startMorning }, LAST_DAY, looks)));
    });
    return () => { live = false; };
  }, [from]);

  useEffect(() => {
    if (!store) return;
    const save = () => putThing(MORNING, { pc: store.get(), ...now.current } satisfies Saved);
    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void save(), SAVE_AFTER);
    };
    const stop = store.subscribe(later);
    const clock = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(clock);
      stop();
    };
  }, [store]);

  if (!store) return null;
  const tick = (id: string, on: boolean) => {
    const next = on ? [...ticked, id] : ticked.filter((x) => x !== id);
    setTicked(next);
    void putThing(MORNING, { pc: store.get(), ticked: next, seconds } satisfies Saved);
  };
  const stopHere = async () => {
    await putThing(MORNING, { pc: store.get(), ticked, seconds } satisfies Saved);
    leave();
  };
  const finish = async () => {
    const pc = store.get();
    for (const task of FINAL_TASKS) {
      const result = task.goal(pc);
      await record({ kind: 'task', task: task.id, mode: 'final', done: result.ok, help: 0, tries: 1, seconds, why: result.ok ? result.said : result.why });
    }
    await record({ kind: 'task', task: FINAL_END, mode: 'final', done: true, help: 0, tries: 1, seconds });
    await dropThing(MORNING);
    finished();
  };
  const open = FINAL.length - ticked.length;
  return (
    <Workbench store={store} mode={t.modes.final} title={t.final.title} leave={() => void stopHere()}>
      <p className={css.small}>{t.final.ofTicked(ticked.length, FINAL.length)}, {t.final.minutes(Math.floor(seconds / 60))}</p>
      <div className={css.requests}>
        {FINAL.map((r) => (
          <details key={r.id} data-request={r.id} data-ticked={ticked.includes(r.id) ? '' : undefined}>
            <summary>{r.title}{ticked.includes(r.id) && <Tick size={18} />}</summary>
            <Asks from={r.from} text={r.ask} />
            <label className={css.tickLine}><input type="checkbox" checked={ticked.includes(r.id)} onChange={(e) => tick(r.id, e.target.checked)} />{t.final.tick}</label>
          </details>
        ))}
      </div>
      {asking ? (
        <Box tone="plain" title={t.final.finish}>
          <p>{open ? t.final.sure(open) : t.final.sureAll}</p>
          <button type="button" className={css.main} data-yes="" onClick={() => void finish()}>{t.final.yes}</button>
          <button type="button" className={css.plain} onClick={() => setAsking(false)}>{t.final.no}</button>
        </Box>
      ) : (
        <button type="button" className={open ? css.plain : css.main} data-finish="" onClick={() => setAsking(true)}>{t.final.finish}</button>
      )}
    </Workbench>
  );
}
