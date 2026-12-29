import type { Verdict } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { play } from '../lib/sound.ts';
import { t } from '../text/en.ts';
import { secondsOn, type Bench } from './bench.ts';
import css from './bench.module.css';
import { DoneBox, MishapBox, useMishap } from './Outcome.tsx';
import { Asks, Box, KeyCaps, Ring, together } from './parts.tsx';
import { SeeIt } from './SeeIt.tsx';
import { targetOf } from './tracker.ts';
import { useGuide } from './useGuide.ts';
import { Workbench } from './Workbench.tsx';

export interface Result { done: boolean; help: number; tries: number; seconds: number }

interface Props {
  bench: Bench;
  mode: string;
  best: number | null;
  leave: () => void;
  finish: (pc: Pc, result: Result) => void;
  next: () => void;
  /** On the hands-on check of the first day he can say that he does not know this yet. */
  skip?: (() => void) | undefined;
  nextLabel?: string;
}

/** "Do it alone": only the request of a colleague. Help comes in four stages when he asks for it. */
export function Alone({ bench, mode, best, leave, finish, next, skip, nextLabel }: Props) {
  const { store, task } = bench;
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [help, setHelp] = useState(0);
  const [open, setOpen] = useState(false);
  const [tries, setTries] = useState(0);
  const [watching, setWatching] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const done = verdict?.ok ?? false;
  const accident = useMishap(bench, !done);
  const guide = useGuide(store, task.guide, !done && !watching);
  const step = task.guide[guide.index];
  // On a small screen the end of the help would be below the edge of the panel.
  const helpEnd = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (help > 0) helpEnd.current?.scrollIntoView({ block: 'nearest' }); }, [help]);

  if (watching) {
    return (
      <SeeIt task={task} day={bench.day} looks={store.get().system} mode={t.bench.helpTitles[3] ?? mode} leave={leave}>
        {() => <button type="button" className={css.main} onClick={() => setWatching(false)}>{t.bench.backToWork}</button>}
      </SeeIt>
    );
  }

  const check = () => {
    const now = task.goal(store.get());
    const count = tries + 1;
    setTries(count);
    setVerdict(now);
    play(now.ok ? 'done' : 'look');
    if (!now.ok) return;
    const time = secondsOn(bench);
    setSeconds(time);
    finish(store.get(), { done: true, help, tries: count + accident.count, seconds: time });
  };
  const more = () => {
    setOpen(true);
    if (help < 3) setHelp(help + 1);
    else {
      setHelp(4);
      setWatching(true);
    }
  };
  const reset = () => {
    setVerdict(null);
    bench.reset();
    guide.restart();
  };

  return (
    <Workbench store={store} mode={mode} title={task.title} reset={reset} leave={leave} clicked={bench.click}>
      <Asks from={task.from} text={task.ask} />
      {done && verdict?.ok && <DoneBox task={task} said={verdict.said} seconds={seconds} best={best} next={next} {...(nextLabel && { label: nextLabel })} />}
      {!done && accident.mishap && <MishapBox say={accident.mishap.say} goBack={accident.goBack} stay={accident.stay} />}
      {!done && !accident.mishap && (
        <>
          {verdict && !verdict.ok && <Box tone="red" title={t.bench.notYet}><p>{together(verdict.why)}</p></Box>}
          <button type="button" className={css.main} data-check="" onClick={check}>{t.bench.check}</button>
          {open && help > 0 && (
            <Box tone="plain" title={t.bench.helpTitles[Math.min(help, 3) - 1]}>
              {help === 1 && <p>{together(task.hints.question)}</p>}
              {help === 2 && <p>{together(task.hints.area)}</p>}
              {help >= 3 && <p>{step ? together(step.say) : t.bench.readyToCheck}</p>}
              {help >= 3 && step?.act.do === 'press' && <KeyCaps keys={step.act.keys} />}
              <button type="button" className={css.link} data-stuck="" onClick={more}>{help < 3 ? t.bench.more : t.bench.watch}</button>
            </Box>
          )}
          {!(open && help > 0) && <button type="button" className={css.plain} data-stuck="" onClick={more}>{t.bench.stuck}</button>}
          {skip && <button type="button" className={css.link} data-skip="" onClick={skip}>{t.bench.skip}</button>}
          {open && <p ref={helpEnd} className={css.small}>{t.bench.helpFree}</p>}
          {open && help >= 3 && <Ring target={step && targetOf(step)} screen={store} />}
        </>
      )}
    </Workbench>
  );
}
