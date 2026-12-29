import { Key16Regular } from '@fluentui/react-icons';
import { passwordProblem, proposePassword, savePassword, SHORTEST, type Pc } from '@lumen/sim';
import { useState } from 'react';
import { usePc, usePcStore } from '../../store.ts';
import css from '../browser.module.css';

/**
 * A field for a new password. What he types stays in this component: it is judged here and then thrown away.
 * Only a password that the password manager proposed is kept on the practice PC.
 */
export function NewPassword({ site, name, user, button, done }: { site: string; name: string; user: string | (() => string | null); button: string; done: (pc: Pc) => void }) {
  const store = usePcStore();
  const [proposal] = useState(() => proposePassword(store.get()));
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const proposed = usePc((pc) => pc.apps.includes('passwords'));
  const save = () => {
    const who = typeof user === 'string' ? user : user();
    const why = who === null ? 'Fill in your email first.' : password ? passwordProblem(store.get(), password) : 'Choose a password.';
    setProblem(why);
    if (why || who === null) return;
    store.update((pc) => {
      savePassword(pc, { site, name, user: who }, password);
      done(pc);
    });
  };
  return (
    <form className={css.form} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      {proposed && (
        <div className={css.fill}>
          <Key16Regular /> <span>Password manager: <b>{proposal}</b></span>
          <button type="button" data-t="use-strong" onClick={() => { setPassword(proposal); setProblem(null); }}>Use strong password</button>
        </div>
      )}
      <div className={css.formRow} data-wrong={problem ? '' : undefined}>
        <label htmlFor="new-password">New password</label>
        <small id="new-password-hint">At least {SHORTEST} letters. Do not use one that you have already.</small>
        <input id="new-password" type="password" autoComplete="off" aria-describedby="new-password-hint" data-t="field:new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {problem && <p role="alert" className={css.wrong}>{problem}</p>}
      <button type="submit" className={css.webButton} data-t="save-password">{button}</button>
    </form>
  );
}
