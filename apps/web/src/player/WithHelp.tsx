import type { Pc } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { play } from '../lib/sound.ts';
import { t } from '../text/en.ts';
import type { Bench } from './bench.ts';
import css from './bench.module.css';
import { StepLines } from './DemoPanel.tsx';
import { isReserved, perform } from './dom.ts';
import { DoneBox, MishapBox, useMishap } from './Outcome.tsx';
import { Asks, Box, Ring } from './parts.tsx';
import { targetOf } from './tracker.ts';
import { useGuide } from './useGuide.ts';
import { Workbench } from './Workbench.tsx';

/** "Do it with help": one instruction at a time, with a frame around the thing to use. */
export function WithHelp({ bench, leave, finish, next }: { bench: Bench; leave: () => void; finish: (pc: Pc) => void; next: () => void }) {
  const { store, task } = bench;
  const [said, setSaid] = useState<string | null>(null);
  const guide = useGuide(store, task.guide, said === null);
  const accident = useMishap(bench, said === null);
  const step = task.guide[guide.index];
  const finished = useRef(false);

  useEffect(() => {
    const look = () => {
      const verdict = task.goal(store.get());
      if (!verdict.ok || finished.current) return;
      finished.current = true;
      play('done');
      setSaid(verdict.said);
      finish(store.get());
    };
    return store.subscribe(look);
  }, [store, task, finish]);

  const reset = () => {
    finished.current = false;
    setSaid(null);
    bench.reset();
    guide.restart();
  };
  const press = step?.act.do === 'press' ? step.act : null;
  const doIt = () => {
    if (step && store.el) void perform(step.act, store.el, document, 60, () => undefined);
  };
  return (
    <Workbench store={store} mode={t.modes.help} title={task.title} reset={reset} leave={leave} clicked={bench.click}>
      <Asks from={task.from} text={task.ask} />
      {said !== null && <DoneBox task={task} said={said} next={next} />}
      {said === null && accident.mishap && <MishapBox say={accident.mishap.say} goBack={accident.goBack} stay={accident.stay} />}
      {said === null && !accident.mishap && (
        <>
          <p className={css.small} aria-live="polite">{t.bench.step(Math.min(guide.index + 1, task.guide.length), task.guide.length)}</p>
          <div aria-live="polite"><StepLines steps={task.guide} index={guide.index} /></div>
          {guide.lost && (
            <Box tone="plain" title={t.bench.lost}>
              <button type="button" className={css.plain} onClick={guide.putBack}>{t.bench.lostBack}</button>
            </Box>
          )}
          {press && (
            <div>
              {isReserved(press.keys) && <p className={css.small}>{t.bench.reserved}</p>}
              <button type="button" className={css.link} data-do-step="" onClick={doIt}>{t.bench.pressForMe}</button>
            </div>
          )}
          {step && !press && <button type="button" className={css.link} data-do-step="" onClick={doIt}>{t.bench.doForMe}</button>}
        </>
      )}
      {said === null && !accident.mishap && !guide.lost && <Ring target={step && targetOf(step)} screen={store} />}
    </Workbench>
  );
}
