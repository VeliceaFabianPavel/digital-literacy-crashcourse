import { COMPANY } from '@lumen/content/company';
import { removeDevice, setTwoStep, signOut, type WebBlock, type WebPage } from '@lumen/sim';
import { useState } from 'react';
import { usePc, usePcStore } from '../../store.ts';
import css from '../browser.module.css';
import { CodeForm } from './CodeForm.tsx';
import { NewPassword } from './NewPassword.tsx';
import { SignIn } from './SignIn.tsx';

type Of<K extends WebBlock['kind']> = Extract<WebBlock, { kind: K }>;

/** The security page of an account at an invented service. */
export function Account({ block, page, go }: { block: Of<'account'>; page: WebPage; go: (url: string) => void }) {
  const store = usePcStore();
  const { site, service } = block;
  const inside = usePc((pc) => pc.web.signedIn.includes(site));
  const account = usePc((pc) => pc.accounts[site]);
  const passkey = usePc((pc) => pc.vault.items.find((i) => i.site === site)?.passkey ?? false);
  const [open, setOpen] = useState<'password' | 'code' | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  if (!inside) return <SignIn block={{ kind: 'signin', site, service, fake: false, next: page.url }} page={page} go={go} />;
  if (!account) return <p>There is no account here yet.</p>;
  return (
    <div className={css.account}>
      <p>Signed in as <b>{account.user}</b> <button type="button" className={css.textLink} data-t="sign-out" onClick={() => store.update((pc) => signOut(pc, site))}>Sign out</button></p>
      {said && <p role="status" className={css.said}>{said}</p>}
      <section>
        <h2>Password</h2>
        {open === 'password' ? (
          <NewPassword site={site} name={service} user={account.user} button="Save the new password" done={() => { setOpen(null); setSaid('Your password is changed. The password manager has the new one.'); }} />
        ) : <button type="button" className={css.webButton} data-quiet="" data-t="change-password" onClick={() => { setOpen('password'); setSaid(null); }}>Change password</button>}
      </section>
      <section>
        <h2>Two-step sign-in</h2>
        <p>{account.twoStep ? 'On. After the password, we ask for a code from your phone.' : 'Off. A thief needs only your password.'}</p>
        {open === 'code' ? <CodeForm service={service} button="Turn on" done={(pc) => { setTwoStep(pc, site); setOpen(null); setSaid('Two-step sign-in is on.'); }} />
          : !account.twoStep && <button type="button" className={css.webButton} data-quiet="" data-t="two-step" onClick={() => { setOpen('code'); setSaid(null); }}>Turn on</button>}
      </section>
      <section>
        <h2>Passkey</h2>
        <p>{passkey ? 'You have a passkey on this PC. You sign in with your PIN.' : 'Sign in with the PIN of this PC, without a password. A passkey works only on the real website.'}</p>
        {!passkey && <button type="button" className={css.webButton} data-quiet="" data-t="create-passkey" onClick={() => store.update((pc) => { pc.dialog = { kind: 'passkey', site }; })}>Create a passkey</button>}
      </section>
      <section>
        <h2>Where you are signed in</h2>
        <table>
          <thead><tr><th>Device</th><th>Place</th><th>Last used</th><th>Action</th></tr></thead>
          <tbody>
            {account.devices.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td><td>{d.place}</td><td>{d.seen}</td>
                <td>{d.here ? 'This device' : <button type="button" className={css.textLink} data-t={`remove:${d.name}`} onClick={() => store.update((pc) => removeDevice(pc, site, d.id))}>Sign out</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

/** A form for a new account. */
export function SignUp({ block, go }: { block: Of<'signup'>; go: (url: string) => void }) {
  const [user, setUser] = useState('');
  const { site, service, next } = block;
  const store = usePcStore();
  return (
    <>
      <div className={css.form}>
        <div className={css.formRow}>
          <label htmlFor="new-user">Email</label>
          <small id="new-user-hint">For your work, use the address of the office, {COMPANY.email}.</small>
          <input id="new-user" type="text" autoComplete="off" aria-describedby="new-user-hint" data-t="field:user" value={user} onChange={(e) => setUser(e.target.value)} />
        </div>
      </div>
      <NewPassword
        site={site}
        name={service}
        user={() => (/^\S+@\S+\.\S+$/.test(user.trim()) ? user.trim() : null)}
        button="Create the account"
        done={(pc) => {
          pc.accounts[site] = { service, user: user.trim(), twoStep: false, devices: [{ id: 'here', name: 'Office PC', place: 'Millbrook', seen: 'now', here: true }] };
          pc.web.signedIn.push(site);
          window.setTimeout(() => { if (store.el) go(next); });
        }}
      />
    </>
  );
}
