import { basePc } from '@lumen/content/base';
import { put, words } from '@lumen/content/build';
import { find, openApp, recycle, win, type AppId, type Pc } from '@lumen/sim';
import { useEffect, useMemo, useState } from 'react';
import { Screen } from '../pc/Screen.tsx';
import { createPcStore } from '../pc/store.ts';

type Size = { w: number; h: number };
const WINDOW: Size = { w: 1000, h: 640 };
const SCREEN: Size = { w: 1920, h: 1080 };

const openAt = (app: AppId, change?: (data: Record<string, unknown>, pc: Pc) => void) => (pc: Pc) => {
  const id = openApp(pc, app, undefined, { w: 1100, h: 760 }).id;
  const w = win(pc, id);
  if (!w) return;
  Object.assign(w, { rect: { x: 0, y: 0, ...WINDOW }, state: 'normal', zone: null });
  change?.(w.data as unknown as Record<string, unknown>, pc);
};
const settings = (page: string) => openAt('settings', (data) => { data.page = page; });
const folder = (path: string) => openAt('explorer', (data, pc) => { data.folder = find(pc.fs, path)?.id ?? path; });

/** One entry for each picture that tools/capture-reference.ps1 takes. */
const VIEWS: Record<string, { size: Size; set: (pc: Pc) => void }> = {
  desktop: { size: SCREEN, set: () => undefined },
  start: { size: SCREEN, set: (pc) => { pc.shell.start = true; } },
  search: { size: SCREEN, set: (pc) => { pc.shell.start = true; pc.shell.query = 'pr'; } },
  'quick-settings': { size: SCREEN, set: (pc) => { pc.shell.panel = 'quick'; } },
  notifications: { size: SCREEN, set: (pc) => { pc.shell.panel = 'notices'; } },
  'explorer-home': { size: WINDOW, set: folder('home') },
  'explorer-folder': { size: WINDOW, set: (pc) => {
    put(pc, 'Documents/Lumen reference/Invoices/a.txt', words(''));
    put(pc, 'Documents/Lumen reference/Price list 2027.txt', words('Bread flour 16 kg'));
    put(pc, 'Documents/Lumen reference/Delivery notes.txt', words('Leave at the side door.'));
    folder('Documents/Lumen reference')(pc);
  } },
  'explorer-this-pc': { size: WINDOW, set: folder('thispc') },
  'explorer-recycle-bin': { size: WINDOW, set: (pc) => { recycle(pc.fs, [find(pc.fs, 'Documents/Phone list.txt')?.id ?? ''], pc.now); folder('bin')(pc); } },
  notepad: { size: WINDOW, set: openAt('notepad') },
  'settings-home': { size: WINDOW, set: settings('home') },
  'settings-update': { size: WINDOW, set: settings('update') },
  'settings-printers': { size: WINDOW, set: settings('printers') },
  'settings-bluetooth': { size: WINDOW, set: settings('bluetooth') },
  'settings-network': { size: WINDOW, set: settings('network') },
  'settings-display': { size: WINDOW, set: settings('display') },
  'settings-storage': { size: WINDOW, set: settings('storage') },
  'settings-power': { size: WINDOW, set: settings('power') },
  'settings-apps': { size: WINDOW, set: settings('installed') },
  'settings-startup': { size: WINDOW, set: settings('startup') },
  'settings-signin': { size: WINDOW, set: settings('signin') },
  'settings-privacy': { size: WINDOW, set: settings('privacy') },
  'settings-microphone': { size: WINDOW, set: settings('microphone') },
  'settings-accessibility': { size: WINDOW, set: settings('accessibility') },
  'settings-text-size': { size: WINDOW, set: settings('textsize') },
  'task-manager': { size: WINDOW, set: openAt('taskmgr') },
  'windows-security': { size: WINDOW, set: openAt('security') },
  'snipping-tool': { size: WINDOW, set: openAt('snip') },
};

/** Lays a picture of the real window over the simulated one. A tool for building the course, not a part of it. */
export default function Parity() {
  const [name, setName] = useState('explorer-folder');
  const [cut, setCut] = useState(50);
  const [see, setSee] = useState(100);
  const [picture, setPicture] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const view = VIEWS[name];
  const store = useMemo(() => {
    const pc = basePc(7);
    VIEWS[name]?.set(pc);
    return createPcStore(pc);
  }, [name]);
  useEffect(() => {
    setPicture(`/reference/${name}.png`);
    setMissing(false);
  }, [name]);
  if (!view) return null;
  const { w, h } = view.size;
  return (
    <main style={{ padding: 16 }}>
      <h1 style={{ fontSize: 22 }}>Parity: the real window over the simulated one</h1>
      <p style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', margin: '10px 0' }}>
        <label>Window <select value={name} onChange={(e) => setName(e.target.value)}>{Object.keys(VIEWS).map((v) => <option key={v}>{v}</option>)}</select></label>
        <label>Slider <input type="range" min={0} max={100} value={cut} onChange={(e) => setCut(Number(e.target.value))} style={{ width: 300 }} /></label>
        <label>See through <input type="range" min={10} max={100} value={see} onChange={(e) => setSee(Number(e.target.value))} /></label>
        <label>Another picture <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) { setPicture(URL.createObjectURL(file)); setMissing(false); } }} /></label>
      </p>
      {missing && <p>There is no picture of "{name}" yet. Run tools/capture-reference.ps1 on a Windows PC and copy the pictures to reference/windows, or choose one above.</p>}
      <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', outline: '1px solid #000' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: view.size === SCREEN ? w : w + 200, height: view.size === SCREEN ? h : h + 160 }}><Screen store={store} /></div>
        {picture && !missing && <img src={picture} alt="" onError={() => setMissing(true)} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, zIndex: 9999, opacity: see / 100, pointerEvents: 'none', clipPath: `inset(0 0 0 ${cut}%)` }} />}
        {!missing && <i style={{ position: 'absolute', left: `${cut}%`, top: 0, bottom: 0, width: 2, background: '#e00', zIndex: 10000 }} />}
      </div>
    </main>
  );
}
