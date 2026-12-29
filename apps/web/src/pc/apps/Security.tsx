import { AppsListDetail20Regular, CheckmarkCircle16Filled, Globe20Regular, HeartPulse20Regular, History20Regular, Home20Regular, Laptop20Regular, People20Regular, Person20Regular, Shield20Regular, Warning16Filled } from '@fluentui/react-icons';
import { finishScan, removeThreat, startScan, winOf, type Pc, type SecurityData } from '@lumen/sim';
import { useEffect, type ReactNode } from 'react';
import { useNotPart, usePc, usePcStore, useWinAct } from '../store.ts';
import { Button } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './security.module.css';

type PageId = SecurityData['page'];
interface Entry { id: PageId | null; name: string; icon: ReactNode; note: string }
const AREAS: Entry[] = [
  { id: 'virus', name: 'Virus & threat protection', icon: <Shield20Regular />, note: 'No action needed.' },
  { id: 'account', name: 'Account protection', icon: <Person20Regular />, note: 'No action needed.' },
  { id: 'firewall', name: 'Firewall & network protection', icon: <Globe20Regular />, note: 'No action needed.' },
  { id: 'browser', name: 'App & browser control', icon: <AppsListDetail20Regular />, note: 'No action needed.' },
  { id: null, name: 'Device security', icon: <Laptop20Regular />, note: 'View status and manage hardware security features.' },
  { id: null, name: 'Device performance & health', icon: <HeartPulse20Regular />, note: 'No action needed.' },
  { id: null, name: 'Family options', icon: <People20Regular />, note: 'Manage how your family uses their devices.' },
];
const SCAN_TIME = 2600;
/** A threat is known after a scan has found it. */
const found = (pc: Pc) => (pc.security.scanned && pc.security.threat && !pc.security.threat.removed ? pc.security.threat : null);

const State = ({ bad, children }: { bad?: boolean; children: ReactNode }) => (
  <p className={css.state} data-bad={bad || undefined}>{bad ? <Warning16Filled /> : <CheckmarkCircle16Filled />} {children}</p>
);

function Virus() {
  const store = usePcStore();
  const notPart = useNotPart();
  const { scanning, scanned, threat } = usePc((pc) => pc.security);
  const bad = usePc(found);
  const now = usePc((pc) => pc.now);
  useEffect(() => {
    if (!scanning) return;
    const timer = window.setTimeout(() => store.update(finishScan), SCAN_TIME);
    return () => window.clearTimeout(timer);
  }, [scanning, store]);
  return (
    <>
      <h1>Virus & threat protection</h1>
      <p>Protection for your device against threats.</p>
      <h2>Current threats</h2>
      {scanning ? (
        <div role="status"><p>Quick scan running…</p><div className={css.meter}><i /></div><p>You can keep working while we scan your device.</p></div>
      ) : bad ? (
        <div role="status">
          <State bad>Threats found. Start the recommended actions.</State>
          <div className={css.threat}><b>{bad.name}</b><small>{bad.file}</small><span>Severe</span></div>
          <Button t="start-actions" accent onClick={() => store.update(removeThreat)}>Start actions</Button>
        </div>
      ) : (
        <div role="status">
          <State>No current threats.</State>
          {scanned && <p>Last scan: {now.slice(0, 10).split('-').reverse().join('/')} {now.slice(11, 16)} (quick scan)<br />{threat ? '1 threat found and removed.' : '0 threats found.'}<br />Scan lasted 21 seconds<br />28411 files scanned.</p>}
        </div>
      )}
      <p><Button t="quick-scan" disabled={scanning} onClick={() => store.update(startScan)}>Quick scan</Button></p>
      <p><button type="button" className={css.link} data-t="scan-options" onClick={notPart('Scan options')}>Scan options</button></p>
      <p><button type="button" className={css.link} data-t="protection-history" onClick={notPart('Protection history')}>Protection history</button></p>
      <h2>Virus & threat protection updates</h2>
      <State>Security intelligence is up to date.</State>
    </>
  );
}

const PAGES: Record<Exclude<PageId, 'home'>, () => ReactNode> = {
  virus: Virus,
  account: () => (
    <>
      <h1>Account protection</h1>
      <p>Security for your account and sign-in.</p>
      <h2>Windows Hello</h2>
      <State>Your PIN is set up.</State>
    </>
  ),
  firewall: () => (
    <>
      <h1>Firewall & network protection</h1>
      <p>Who and what can access your networks.</p>
      <h2>Domain network</h2><State>Firewall is on.</State>
      <h2>Private network (active)</h2><State>Firewall is on.</State>
      <h2>Public network</h2><State>Firewall is on.</State>
    </>
  ),
  browser: () => (
    <>
      <h1>App & browser control</h1>
      <p>App protection and online security.</p>
      <h2>Reputation-based protection</h2>
      <State>Your device is protected from malicious or potentially unwanted apps, files, and websites.</State>
    </>
  ),
};

function Home({ open, notPart }: { open: (page: PageId) => void; notPart: (name: string) => () => void }) {
  const bad = usePc(found);
  return (
    <>
      <h1>Security at a glance</h1>
      <p>See what's happening with the security and health of your device and take any actions needed.</p>
      <div className={css.tiles}>
        {AREAS.map(({ id, name, icon, note }) => (
          <button key={name} type="button" data-t={`area:${name}`} onClick={id ? () => open(id) : notPart(name)}>
            {icon}<b>{name}</b><small>{id === 'virus' && bad ? 'Actions recommended.' : note}</small>
          </button>
        ))}
      </div>
    </>
  );
}

export default function Security({ id }: { id: string }) {
  const change = useWinAct(id, 'security');
  const notPart = useNotPart();
  const page = usePc((pc) => winOf(pc, 'security')?.data.page ?? 'home');
  const open = (to: PageId) => change((d) => { d.page = to; });
  const Page = page === 'home' ? null : PAGES[page];
  return (
    <>
      <TitleBar id={id} />
      <div className={css.layout}>
        <nav aria-label="Windows Security">
          <button type="button" data-t="security:home" aria-current={page === 'home' ? 'page' : undefined} onClick={() => open('home')}><Home20Regular /> Home</button>
          {AREAS.map(({ id: to, name, icon }) => <button key={name} type="button" data-t={`security:${name}`} aria-current={page === to ? 'page' : undefined} onClick={to ? () => open(to) : notPart(name)}>{icon} {name}</button>)}
          <button type="button" data-t="security:Protection history" onClick={notPart('Protection history')}><History20Regular /> Protection history</button>
        </nav>
        <div className={css.page}>{Page ? <Page /> : <Home open={open} notPart={notPart} />}</div>
      </div>
    </>
  );
}
