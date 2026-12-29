import { Add16Regular, Copy16Regular, Eye16Regular, EyeOff16Regular, Globe16Regular, Key20Regular, Open16Regular, Warning16Filled } from '@fluentui/react-icons';
import { navigate, openApp, passwordProblem, proposePassword, savePassword, weakness, winOf, type VaultItem, type Weakness } from '@lumen/sim';
import { useState } from 'react';
import { useNotPart, usePc, usePcStore, useWinAct } from '../store.ts';
import { Button, Field } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './passwords.module.css';

const SAYS: Record<Weakness, { short: string; long: string }> = {
  leaked: { short: 'Leaked password', long: 'This password is on a list that thieves share. Somebody can use it at any time. Change it on the website today.' },
  reused: { short: 'Reused password', long: 'Another account has the same password. When one website loses it, a thief can open both. Give this account its own password.' },
  short: { short: 'Weak password', long: 'This password is short. A computer can guess it. Change it on the website.' },
};

function Detail({ item, weak }: { item: VaultItem; weak: Weakness | null }) {
  const store = usePcStore();
  const notPart = useNotPart();
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (what: string, text: string) => () => {
    store.update((pc) => { pc.clipboard = { kind: 'text', text }; });
    setCopied(what);
  };
  const open = () => store.update((pc) => {
    openApp(pc, 'browser', undefined, store.screen);
    const w = winOf(pc, 'browser');
    if (w) navigate(pc, w.data, `${item.site}/account`);
  });
  return (
    <div className={css.detail}>
      <h2>{item.name}</h2>
      {weak && <p className={css.warn}><Warning16Filled /> <span><b>{SAYS[weak].short}.</b> {SAYS[weak].long}</span></p>}
      <dl>
        <dt>User name</dt>
        <dd>{item.user} <button type="button" aria-label="Copy the user name" title="Copy" data-t="copy-user" onClick={copy('User name', item.user)}><Copy16Regular /></button></dd>
        <dt>Password</dt>
        <dd>
          {item.own ? 'You typed this one yourself. The practice PC does not keep it.' : (
            <>
              <span className={css.password}>{shown ? item.password : '••••••••••••'}</span>
              <button type="button" aria-label={shown ? 'Hide the password' : 'Show the password'} title={shown ? 'Hide' : 'Show'} data-t="show-password" onClick={() => setShown(!shown)}>{shown ? <EyeOff16Regular /> : <Eye16Regular />}</button>
              <button type="button" aria-label="Copy the password" title="Copy" data-t="copy-password" onClick={copy('Password', item.password)}><Copy16Regular /></button>
            </>
          )}
        </dd>
        {item.passkey && <><dt>Passkey</dt><dd>Saved on this PC. You sign in with your PIN.</dd></>}
        <dt>Website</dt>
        <dd>{item.site}</dd>
      </dl>
      <p role="status" className={css.copied}>{copied && `${copied} copied.`}</p>
      <div className={css.buttons}>
        <Button t="open-site" accent onClick={open}><Open16Regular /> Open website</Button>
        <Button t="edit-item" onClick={notPart('Edit')}>Edit</Button>
        <Button t="delete-item" onClick={notPart('Delete')}>Delete</Button>
      </div>
    </div>
  );
}

function Add({ done }: { done: (id: string | null) => void }) {
  const store = usePcStore();
  const [site, setSite] = useState('');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const save = () => {
    const host = site.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const why = !host || !user.trim() || !password ? 'Fill in all three fields.' : passwordProblem(store.get(), password);
    setProblem(why);
    if (why) return;
    store.update((pc) => savePassword(pc, { site: host, name: host, user: user.trim() }, password));
    done(store.get().vault.items.find((i) => i.site === host)?.id ?? null);
  };
  return (
    <form className={css.detail} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <h2>Add a login</h2>
      <div className={css.row}><span>Website</span><Field t="item-site" aria-label="Website" value={site} onChange={(e) => setSite(e.target.value)} /></div>
      <div className={css.row}><span>User name</span><Field t="item-user" aria-label="User name" value={user} onChange={(e) => setUser(e.target.value)} /></div>
      <div className={css.row}><span>Password</span><Field t="item-password" aria-label="Password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <div className={css.buttons}><Button t="generate" onClick={() => setPassword(proposePassword(store.get()))}><Key20Regular /> Make a strong password</Button></div>
      {problem && <p role="alert" className={css.warn}><Warning16Filled /> <span>{problem}</span></p>}
      <div className={css.buttons}><Button t="save-item" accent type="submit">Save</Button><Button t="cancel" onClick={() => done(null)}>Cancel</Button></div>
    </form>
  );
}

export default function Passwords({ id }: { id: string }) {
  const change = useWinAct(id, 'passwords');
  const data = usePc((pc) => winOf(pc, 'passwords')?.data);
  const items = usePc((pc) => pc.vault.items);
  const [query, setQuery] = useState('');
  if (!data) return null;
  const open = items.find((i) => i.id === data.open);
  const list = items.filter((i) => `${i.name} ${i.site} ${i.user}`.toLowerCase().includes(query.trim().toLowerCase()));
  const weak = items.filter((i) => weakness(items, i)).length;
  return (
    <>
      <TitleBar id={id} />
      <div className={css.layout}>
        <div className={css.side}>
          <div className={css.tools}>
            <Field t="vault-search" aria-label="Search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
            <Button t="add-item" aria-label="Add a login" title="Add a login" onClick={() => change((d) => Object.assign(d, { adding: true, open: null }))}><Add16Regular /></Button>
          </div>
          {weak > 0 && <p className={css.count}><Warning16Filled /> {weak === 1 ? '1 password needs' : `${weak} passwords need`} your attention</p>}
          <ul>
            {list.map((i) => {
              const why = weakness(items, i);
              return (
                <li key={i.id}>
                  <button type="button" data-t={`login:${i.name}`} aria-current={i.id === data.open || undefined} onClick={() => change((d) => Object.assign(d, { open: i.id, adding: false }))}>
                    <Globe16Regular /><span><b>{i.name}</b><small>{why ? SAYS[why].short : i.user}</small></span>{why && <Warning16Filled className={css.sign} />}
                  </button>
                </li>
              );
            })}
          </ul>
          {!list.length && <p className={css.count}>{items.length ? 'Nothing found.' : 'No logins yet.'}</p>}
        </div>
        {data.adding ? <Add done={(it) => change((d) => Object.assign(d, { adding: false, open: it }))} /> : open ? <Detail key={open.id} item={open} weak={weakness(items, open)} /> : <p className={css.empty}>Choose a login on the left.</p>}
      </div>
    </>
  );
}
