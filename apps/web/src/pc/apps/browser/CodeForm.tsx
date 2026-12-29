import { codeIsRight, sendCode, useCode as spend, type Pc } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { usePcStore } from '../../store.ts';
import css from '../browser.module.css';

/** Sends a code to the phone beside the PC and asks for it. */
export function CodeForm({ service, button, done }: { service: string; button: string; done: (pc: Pc) => void }) {
  const store = usePcStore();
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    store.update((pc) => sendCode(pc, service));
  }, [store, service]);
  const check = () => {
    if (!codeIsRight(store.get(), code)) {
      setProblem('This code is not right. Look at the newest message on your phone.');
      return;
    }
    store.update((pc) => {
      spend(pc);
      done(pc);
    });
  };
  return (
    <form className={css.form} noValidate onSubmit={(e) => { e.preventDefault(); check(); }}>
      <p>We sent a code with six numbers to your phone.</p>
      <div className={css.formRow} data-wrong={problem ? '' : undefined}>
        <label htmlFor="web-code">Code</label>
        <input id="web-code" type="text" inputMode="numeric" autoComplete="off" data-t="field:code" value={code} onChange={(e) => setCode(e.target.value)} />
      </div>
      {problem && <p role="alert" className={css.wrong}>{problem}</p>}
      <button type="submit" className={css.webButton} data-t="submit">{button}</button>
      <button type="button" className={css.textLink} data-t="new-code" onClick={() => { setCode(''); store.update((pc) => sendCode(pc, service)); }}>Send a new code</button>
    </form>
  );
}
