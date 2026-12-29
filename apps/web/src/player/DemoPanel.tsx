import type { Step } from '@lumen/content/types';
import { setPrefs, usePrefs } from '../lib/prefs.ts';
import { t } from '../text/en.ts';
import css from './bench.module.css';
import { KeyCaps, Tick, together } from './parts.tsx';
import type { Demo } from './useDemo.ts';

/** The steps as lines on a docket: done, now, and still to come. */
export function StepLines({ steps, index, only = 2 }: { steps: Step[]; index: number; only?: number }) {
  return (
    <ol className={css.lines}>
      {steps.slice(0, index + 1).map((s, i) =>
        i < index - only ? null : (
          <li key={s.say + i} data-now={i === index ? '' : undefined} aria-current={i === index ? 'step' : undefined}>
            <span className={css.tick}>{i < index && <Tick size={13} />}</span>
            <span>
              {together(s.say)}
              {i === index && s.act.do === 'press' && <><br /><KeyCaps keys={s.act.keys} /></>}
            </span>
          </li>
        ),
      )}
    </ol>
  );
}

export const Pointer = ({ demo }: { demo: Demo }) => (
  <div ref={demo.pointer} className={css.pointer} aria-hidden="true">
    <svg width="24" height="28" viewBox="0 0 24 28" aria-hidden="true"><path d="M2 2v20l5.2-4.8 3.6 8.3 4-1.7-3.6-8.200H18z" fill="#fff" stroke="#000" strokeWidth="1.6" strokeLinejoin="round" /></svg>
  </div>
);

export function DemoPanel({ steps, demo }: { steps: Step[]; demo: Demo }) {
  const { slow } = usePrefs();
  return (
    <>
      <p className={css.small} aria-live="polite">{t.bench.step(Math.min(demo.index + 1, steps.length), steps.length)}</p>
      <StepLines steps={steps} index={demo.index} />
      <div className={css.controls}>
        <button type="button" className={css.plain} onClick={demo.finished ? demo.restart : demo.playing ? demo.pause : demo.play}>{demo.finished ? t.demo.again : demo.playing ? t.demo.pause : t.demo.play}</button>
        <button type="button" className={css.plain} disabled={demo.index === 0} onClick={demo.back}>{t.demo.back}</button>
        <button type="button" className={css.plain} aria-pressed={slow} onClick={() => setPrefs({ slow: !slow })}>{t.demo.slow}: {slow ? 'on' : 'off'}</button>
      </div>
    </>
  );
}
