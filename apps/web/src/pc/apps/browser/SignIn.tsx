import { Key16Regular } from '@fluentui/react-icons';
import { navigate, note, owner, readAddress, signInFrom, winOf, type Pc, type WebBlock, type WebPage } from '@lumen/sim';
import { useState } from 'react';
import { usePc, usePcStore } from '../../store.ts';
import css from '../browser.module.css';
import { CodeForm } from './CodeForm.tsx';

/**
 * A sign-in form of an invented service. The password stays in this component and is compared or thrown away.
 * It is never written to the state of the practice PC, so it cannot be saved or sent.
 */
export function SignIn({ block, page, go }: { block: Extract<WebBlock, { kind: 'signin' }>; page: WebPage; go: (url: string) => void }) {
  const store = usePcStore();
  const mine = usePc((pc) => pc.vault.items.find((i) => i.site === owner(page.url)));
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const { host } = readAddress(page.url);
  const enter = (how: 'password' | 'passkey') => {
    if (how === 'password' && (!user.trim() || !password)) {
      setProblem('Enter your user name and your password.');
      return;
    }
    if (block.fake) {
      store.update((pc) => note(pc, `gave-password:${host}`));
      go(block.next);
      return;
    }
    const answer = signInFrom(mine, how, user, password);
    if (answer) {
      setProblem(answer);
      return;
    }
    if (how === 'password' && store.get().accounts[block.site]?.twoStep) setAsking(true);
    else store.update((pc) => letIn(pc, how));
  };
  const letIn = (pc: Pc, how: 'password' | 'passkey' | 'code') => {
    if (!pc.web.signedIn.includes(block.site)) pc.web.signedIn.push(block.site);
    note(pc, `signed-in:${block.site}:${how}`);
    const w = winOf(pc, 'browser');
    if (w) navigate(pc, w.data, block.next);
  };
  if (asking) return <CodeForm service={block.service} button="Sign in" done={(pc) => letIn(pc, 'code')} />;
  return (
    <form className={css.form} noValidate onSubmit={(e) => { e.preventDefault(); enter('password'); }}>
      {mine && !block.fake && (
        <div className={css.fill}>
          <Key16Regular /> <span>Password manager: <b>{mine.name}</b></span>
          {(mine.password || mine.own) && <button type="button" data-t="fill" onClick={() => { setUser(mine.user); setPassword(mine.password || '************'); setProblem(null); }}>Fill in</button>}
          {mine.passkey && <button type="button" data-t="use-passkey" onClick={() => enter('passkey')}>Use passkey</button>}
        </div>
      )}
      <div className={css.formRow}><label htmlFor="web-user">User name or email</label><input id="web-user" type="text" autoComplete="off" data-t="field:user" value={user} onChange={(e) => setUser(e.target.value)} /></div>
      <div className={css.formRow}><label htmlFor="web-password">Password</label><input id="web-password" type="password" autoComplete="off" data-t="field:password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      {problem && <p role="alert" className={css.wrong}>{problem}</p>}
      <button type="submit" className={css.webButton} data-t="submit">Sign in to {block.service}</button>
    </form>
  );
}
