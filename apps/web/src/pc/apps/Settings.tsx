import {
  Accessibility20Regular, Airplane20Regular, Alert20Regular, Apps20Regular, ArrowSync20Regular, Bluetooth20Regular, BrightnessHigh20Regular, Camera20Regular, ChevronRight16Regular, Clock20Regular,
  ColorBackground20Regular, Cursor20Regular, CursorHover20Regular, Desktop20Regular, Fingerprint20Regular, Headphones20Regular, History20Regular, Home20Regular, Info20Regular, Key20Regular,
  Laptop20Regular, LeafOne20Regular, Location20Regular, Mic20Regular, MoreHorizontal20Regular, NumberSymbol20Regular, PaintBrush20Regular, Pause20Regular, Person20Regular, Power20Regular, Print20Regular,
  Rocket20Regular, ScanPerson20Regular, ShieldLock20Regular, Speaker220Regular, Storage20Regular, TextFont20Regular, WeatherMoon20Regular, Wifi120Regular, XboxController20Regular,
} from '@fluentui/react-icons';
import {
  cancelJobs, checkUpdates, cleanStorage, installUpdates, online, openApp, PDF_PRINTER, restartPc, SETTINGS_PAGES, settingsPage, uninstall, updatesReady, usedStorage, win, type Pc, type WinOf,
} from '@lumen/sim';
import { useEffect, useState, type ReactNode } from 'react';
import { useNotPart, usePc, usePcStore, useWinAct } from '../store.ts';
import { Networks } from '../Taskbar.tsx';
import { Button, Drop, Field, Select, Toggle } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './settings.module.css';

const ICONS: Record<string, ReactNode> = {
  home: <Home20Regular />, system: <Laptop20Regular />, bluetooth: <Bluetooth20Regular />, network: <Wifi120Regular />, personalization: <PaintBrush20Regular />, apps: <Apps20Regular />,
  accounts: <Person20Regular />, time: <Clock20Regular />, gaming: <XboxController20Regular />, accessibility: <Accessibility20Regular />, privacy: <ShieldLock20Regular />, update: <ArrowSync20Regular />,
};
const NAV: { id: string; name: string }[] = ['home', 'system', 'bluetooth', 'network', 'personalization', 'apps', 'accounts', 'time', 'gaming', 'accessibility', 'privacy', 'update'].map((id) => ({
  id,
  name: id === 'gaming' ? 'Gaming' : settingsPage(id).name,
}));

function Row({ icon, name, note, control, t, onClick }: { icon?: ReactNode; name: string; note?: ReactNode; control?: ReactNode; t?: string; onClick?: () => void }) {
  const inside = (
    <>
      {icon}
      <span className={css.words}>{name}{note && <small>{note}</small>}</span>
      {control && <span className={css.control}>{control}</span>}
      {onClick && <ChevronRight16Regular />}
    </>
  );
  return onClick ? <button type="button" className={css.row} data-t={t} onClick={onClick}>{inside}</button> : <div className={css.row}>{inside}</div>;
}

interface PageProps {
  go: (page: string) => () => void;
  set: (change: (s: Pc['system'], pc: Pc) => void) => () => void;
  notPart: (name: string) => () => void;
}

const link = ({ go }: PageProps, page: string, icon: ReactNode, note: string) => <Row key={page} icon={icon} name={settingsPage(page).name} note={note} t={`setting:${page}`} onClick={go(page)} />;
const other = ({ notPart }: PageProps, icon: ReactNode, name: string, note: string) => <Row key={name} icon={icon} name={name} note={note} onClick={notPart(name)} />;

function Home(p: PageProps) {
  const user = usePc((pc) => pc.user);
  const wifi = usePc((pc) => (online(pc) ? `${pc.system.wifi.network}, connected` : 'Not connected'));
  const state = usePc((pc) => pc.system.update);
  return (
    <>
      <div className={css.big}><Laptop20Regular /><span><strong>LUMEN-OFFICE-02</strong>{user}</span></div>
      <p className={css.heading}>Recommended settings</p>
      {link(p, 'wifi', <Wifi120Regular />, wifi)}
      {link(p, 'update', <ArrowSync20Regular />, state === 'current' || state === 'done' ? 'Last checked: today' : 'Attention needed')}
      {link(p, 'printers', <Print20Regular />, 'Printers, print queue')}
      {link(p, 'installed', <Apps20Regular />, 'Uninstall apps')}
      {link(p, 'display', <Desktop20Regular />, 'Brightness, night light, scale')}
    </>
  );
}

const SystemPage = (p: PageProps) => (
  <>
    {link(p, 'display', <Desktop20Regular />, 'Monitors, brightness, night light, display profile')}
    {link(p, 'sound', <Speaker220Regular />, 'Volume levels, output, input, sound devices')}
    {link(p, 'notifications', <Alert20Regular />, 'Alerts from apps and system, do not disturb')}
    {other(p, <Clock20Regular />, 'Focus', 'Reduce distractions')}
    {link(p, 'power', <Power20Regular />, 'Screen, sleep, energy saver')}
    {link(p, 'storage', <Storage20Regular />, 'Storage space, drives, cleanup recommendations')}
    {other(p, <Laptop20Regular />, 'Multitasking', 'Snap windows, desktops, task switching')}
    {other(p, <ArrowSync20Regular />, 'Troubleshoot', 'Recommended troubleshooters, preferences, history')}
    {other(p, <History20Regular />, 'Recovery', 'Reset, advanced startup, go back')}
    {other(p, <Info20Regular />, 'About', 'Device specifications, rename PC, Windows specifications')}
  </>
);

function Display({ set, notPart }: PageProps) {
  const s = usePc((pc) => pc.system);
  const { update } = usePcStore();
  return (
    <>
      <p className={css.heading}>Brightness & color</p>
      <Row icon={<BrightnessHigh20Regular />} name="Brightness" note="Adjust the brightness of the built-in display" control={<input type="range" min={0} max={100} value={s.brightness} aria-label="Brightness" data-t="set-brightness" onChange={(e) => update((pc) => { pc.system.brightness = Number(e.target.value); })} />} />
      <Row icon={<WeatherMoon20Regular />} name="Night light" note="Use warmer colors to help block blue light" control={<Toggle t="toggle:Night light" label="Night light" on={s.nightLight} set={(on) => set((d) => { d.nightLight = on; })()} />} />
      <p className={css.heading}>Scale & layout</p>
      <Row icon={<TextFont20Regular />} name="Scale" note="Change the size of text, apps, and other items" control={<Select t="scale" label="Scale" value={String(s.scale)} options={['100', '125', '150', '175'].map((v) => ({ value: v, label: v === '100' ? '100% (Recommended)' : `${v}%` }))} set={(v) => set((d) => { d.scale = Number(v); })()} />} />
      <Row icon={<Desktop20Regular />} name="Display resolution" note="Adjust the resolution to fit your connected display" control={<Button t="resolution" onClick={notPart('Display resolution')}>1920 × 1080 (Recommended)</Button>} />
    </>
  );
}

function Sound({ set, notPart }: PageProps) {
  const s = usePc((pc) => pc.system);
  const { update } = usePcStore();
  return (
    <>
      <p className={css.heading}>Output</p>
      <Row icon={<Speaker220Regular />} name="Choose where to play sound" note={s.bluetooth.devices.some((d) => d.kind === 'headset' && d.state === 'connected') ? 'Desk headset' : 'Speakers'} control={<Button t="sound-output" onClick={notPart('Sound devices')}>Change</Button>} />
      <Row name="Volume" control={<><Toggle t="toggle:Mute" label="Mute" words={false} on={!s.muted} set={(on) => set((d) => { d.muted = !on; })()} /><input type="range" min={0} max={100} value={s.volume} aria-label="Volume" data-t="set-volume" onChange={(e) => update((pc) => { pc.system.volume = Number(e.target.value); })} />{s.volume}</>} />
      <p className={css.heading}>Input</p>
      <Row icon={<Mic20Regular />} name="Choose a device for speaking or recording" note="Microphone Array" control={<Button t="sound-input" onClick={notPart('Microphone test')}>Start test</Button>} />
    </>
  );
}

function Notifications({ set }: PageProps) {
  const dnd = usePc((pc) => pc.system.dnd);
  const [off, setOff] = useState<string[]>([]);
  return (
    <>
      <Row icon={<Alert20Regular />} name="Do not disturb" note="Notifications will be sent directly to the notification center" control={<Toggle t="toggle:Do not disturb" label="Do not disturb" on={dnd} set={(on) => set((d) => { d.dnd = on; })()} />} />
      <p className={css.heading}>Notifications from apps and other senders</p>
      {['Mail', 'Team chat', 'Meetings', 'Browser', 'Printers'].map((app) => (
        <Row key={app} name={app} note="Banners, Sounds" control={<Toggle t={`toggle:${app}`} label={app} on={!off.includes(app)} set={(on) => setOff(on ? off.filter((o) => o !== app) : [...off, app])} />} />
      ))}
    </>
  );
}

const TIMES = ['1 minute', '3 minutes', '5 minutes', '10 minutes', '30 minutes', 'Never'];

function PowerPage({ set, notPart }: PageProps) {
  const s = usePc((pc) => pc.system);
  return (
    <>
      <Row icon={<LeafOne20Regular />} name="Energy recommendations" note="Lower your carbon footprint by applying these recommendations" control={<Button t="energy" onClick={set((d) => { d.screenOff = '3 minutes'; d.energySaver = true; })}>Apply all</Button>} />
      <p className={css.heading}>Power</p>
      <Row icon={<Desktop20Regular />} name="Turn my screen off after" note="When plugged in" control={<Select t="screen-off" label="Turn my screen off after" value={s.screenOff} options={TIMES.map((v) => ({ value: v, label: v }))} set={(v) => set((d) => { d.screenOff = v; })()} />} />
      <Row icon={<Power20Regular />} name="Make my device sleep after" note="When plugged in" control={<Button t="sleep-after" onClick={notPart('Sleep time')}>15 minutes</Button>} />
      <Row icon={<LeafOne20Regular />} name="Energy saver" note="Reduces energy use by limiting some background activity and screen brightness" control={<Toggle t="toggle:Energy saver" label="Energy saver" on={s.energySaver} set={(on) => set((d) => { d.energySaver = on; })()} />} />
    </>
  );
}

function StoragePage({ go }: PageProps) {
  const storage = usePc((pc) => pc.system.storage);
  const used = usePc(usedStorage);
  return (
    <>
      <div className={css.sample}>
        <strong>Local Disk (C:), {storage.total} GB</strong>
        <div className={css.meter}><i style={{ width: `${(used / storage.total) * 100}%`, background: used / storage.total > 0.9 ? 'var(--w-red)' : undefined }} /></div>
        {used} GB used, {Math.max(0, Math.round((storage.total - used) * 10) / 10)} GB free
      </div>
      {storage.items.filter((i) => !i.clean).map((i) => <Row key={i.id} name={i.name} note={`${i.gb} GB used`} {...(i.id === 'apps' && { t: 'storage:apps', onClick: go('installed') })} />)}
      <Row icon={<Storage20Regular />} name="Temporary files" note={`${storage.items.filter((i) => i.clean).reduce((sum, i) => sum + i.gb, 0).toFixed(1)} GB: Recycle Bin, update files, thumbnails`} t="storage:temp" onClick={go('cleanup')} />
      <p className={css.heading}>Storage management</p>
      <Row icon={<LeafOne20Regular />} name="Cleanup recommendations" note="Files that you may no longer need" t="storage:cleanup" onClick={go('cleanup')} />
    </>
  );
}

function Cleanup({ set }: PageProps) {
  const { update } = usePcStore();
  const { items, picked } = usePc((pc) => pc.system.storage);
  const clean = items.filter((i) => i.clean);
  const total = clean.filter((i) => picked.includes(i.id)).reduce((sum, i) => sum + i.gb, 0);
  return (
    <>
      <p>Choose what to remove. Windows never picks your documents here.</p>
      <p><Button t="remove-files" accent disabled={!total} onClick={() => update(cleanStorage)}>Remove files</Button> Total selected: {total.toFixed(1)} GB</p>
      {clean.map((i) => (
        <label key={i.id} className={css.row}>
          <input type="checkbox" data-t={`clean:${i.id}`} checked={picked.includes(i.id)} onChange={(e) => set((d) => { d.storage.picked = e.target.checked ? [...d.storage.picked, i.id] : d.storage.picked.filter((x) => x !== i.id); })()} />
          <span className={css.words}>{i.name}<small>{i.id === 'bin' ? 'Files you deleted. After this you cannot get them back.' : 'Files that apps and updates left behind. Safe to remove.'}</small></span>
          {i.gb.toFixed(1)} GB
        </label>
      ))}
    </>
  );
}

const DEVICE_ICON = { mouse: <CursorHover20Regular />, keyboard: <Laptop20Regular />, headset: <Headphones20Regular /> };

function BluetoothPage(p: PageProps) {
  const { bluetooth } = usePc((pc) => pc.system);
  const near = bluetooth.devices.filter((d) => d.state === 'nearby');
  return (
    <>
      <Row icon={<Bluetooth20Regular />} name="Bluetooth" note="Discoverable as “LUMEN-OFFICE-02”" control={<Toggle t="toggle:Bluetooth" label="Bluetooth" on={bluetooth.on} set={(on) => p.set((d) => { d.bluetooth.on = on; d.bluetooth.adding = false; })()} />} />
      <Row name="Add device" note="Mouse, keyboard, headset and more" control={<Button t="add-device" accent disabled={!bluetooth.on} onClick={p.set((d) => { d.bluetooth.adding = true; })}>Add device</Button>} />
      {bluetooth.adding && (
        <div className={css.queue} role="region" aria-label="Add a device">
          <header>Add a device <Button t="adding-done" onClick={p.set((d) => { d.bluetooth.adding = false; })}>Done</Button></header>
          {near.length === 0 && <p style={{ padding: 12 }}>Searching for devices. Make sure your device is turned on and discoverable.</p>}
          {near.map((d) => <Row key={d.id} icon={DEVICE_ICON[d.kind]} name={d.name} note="Ready to pair" t={`pair:${d.name}`} onClick={p.set((s) => { const it = s.bluetooth.devices.find((x) => x.id === d.id); if (it) it.state = 'connected'; })} />)}
        </div>
      )}
      <p className={css.heading}>Devices</p>
      {bluetooth.devices.filter((d) => d.state !== 'nearby').map((d) => (
        <Row
          key={d.id}
          icon={DEVICE_ICON[d.kind]}
          name={d.name}
          note={bluetooth.on && d.state === 'connected' ? 'Connected' : 'Paired, not connected'}
          control={
            <>
              {bluetooth.on && d.state === 'paired' && <Button t={`connect-device:${d.name}`} onClick={p.set((s) => { const it = s.bluetooth.devices.find((x) => x.id === d.id); if (it) it.state = 'connected'; })}>Connect</Button>}
              <Button t={`remove-device:${d.name}`} onClick={p.set((s) => { const it = s.bluetooth.devices.find((x) => x.id === d.id); if (it) it.state = 'nearby'; })}>Remove device</Button>
            </>
          }
        />
      ))}
      <p className={css.heading}>More devices</p>
      {link(p, 'printers', <Print20Regular />, 'Preferences, troubleshoot')}
      {other(p, <CursorHover20Regular />, 'Mouse', 'Buttons, mouse pointer speed, scrolling')}
      {other(p, <Camera20Regular />, 'Cameras', 'Connected cameras, default image settings')}
    </>
  );
}

function Printers(p: PageProps) {
  const { printers, defaultPrinter, manageDefault } = usePc((pc) => pc.system);
  return (
    <>
      <Row icon={<Print20Regular />} name="Add a printer or scanner" control={<Button t="add-printer" accent onClick={p.notPart('Adding a printer')}>Add device</Button>} />
      <p className={css.heading}>Printers & scanners</p>
      {printers.map((x) => (
        <Row
          key={x.id}
          icon={<Print20Regular />}
          name={x.name}
          note={[x.id === defaultPrinter && 'Default', !x.online && 'Offline', x.jobs.length > 0 && `${x.jobs.length} in queue`].filter(Boolean).join(', ') || 'Ready'}
          t={`printer:${x.id}`}
          onClick={p.go(`printer:${x.id}`)}
        />
      ))}
      <p className={css.heading}>Printer preferences</p>
      <Row name="Let Windows manage my default printer" note="Windows will set your default printer to be the one used most recently at your location" control={<Toggle t="toggle:manage-default" label="Let Windows manage my default printer" on={manageDefault} set={(on) => p.set((d) => { d.manageDefault = on; })()} />} />
    </>
  );
}

const JOB = { printing: 'Printing', waiting: 'Waiting', error: 'Error - Printing' };

function PrinterPage({ id, p }: { id: string; p: PageProps }) {
  const { update } = usePcStore();
  const printer = usePc((pc) => pc.system.printers.find((x) => x.id === id));
  const { defaultPrinter, manageDefault } = usePc((pc) => pc.system);
  const [queue, setQueue] = useState(false);
  if (!printer) return null;
  const status = !printer.online ? 'Offline' : !printer.paper ? 'Out of paper' : printer.jobs.some((j) => j.status === 'error') ? 'Error' : 'Idle';
  return (
    <>
      <Row
        icon={<Print20Regular />}
        name={`Printer status: ${status}`}
        note={id === defaultPrinter ? 'This is your default printer' : undefined}
        control={
          <>
            {id !== defaultPrinter && !manageDefault && <Button t="set-default" onClick={p.set((d) => { d.defaultPrinter = id; })}>Set as default</Button>}
            <Button t="open-queue" onClick={() => setQueue(true)}>Open print queue</Button>
          </>
        }
      />
      {queue && (
        <div className={css.queue} role="region" aria-label="Print queue">
          <header>
            {printer.name}
            <Drop
              t="queue-more"
              label="More"
              align="right"
              entries={[
                { label: 'Pause', on: p.notPart('Pause the printer') },
                { label: 'Cancel all', off: !printer.jobs.length, on: () => update((pc) => cancelJobs(pc, id)) },
              ]}
            >
              <MoreHorizontal20Regular />
            </Drop>
          </header>
          {printer.jobs.length === 0 && <p style={{ padding: 12 }}>There are no documents in the queue.</p>}
          {printer.jobs.map((j) => (
            <div key={j.id} className={css.job}>
              <span>{j.name}</span>
              <span>{JOB[j.status]}</span>
              <Button t={`cancel-job:${j.name}`} onClick={() => update((pc) => cancelJobs(pc, id, j.id))}>Cancel</Button>
            </div>
          ))}
        </div>
      )}
      <p className={css.heading}>Printer settings</p>
      <Row name="Printing preferences" onClick={p.notPart('Printing preferences')} />
      <Row name="Printer properties" onClick={p.notPart('Printer properties')} />
      {id !== PDF_PRINTER && <Row name="Run the troubleshooter" note="Opens the Get Help app" onClick={p.notPart('Printer troubleshooter')} />}
    </>
  );
}

function Network(p: PageProps) {
  const ok = usePc(online);
  const s = usePc((pc) => pc.system);
  return (
    <>
      <div className={css.big}><Wifi120Regular /><span><strong>{ok ? `${s.wifi.network}` : 'Not connected'}</strong>{ok ? 'Connected, secured' : s.airplane ? 'Airplane mode is on' : s.wifi.on && s.wifi.network ? 'No internet, secured' : 'You are not connected to any networks'}</span></div>
      <Row icon={<Wifi120Regular />} name="Wi-Fi" note="Connect, manage known networks, metered network" control={<><Toggle t="toggle:Wi-Fi" label="Wi-Fi" on={s.wifi.on && !s.airplane} set={(on) => p.set((d) => { d.wifi.on = on; if (on) d.airplane = false; })()} /><Button t="setting:wifi" onClick={p.go('wifi')}>Open</Button></>} />
      <Row icon={<Airplane20Regular />} name="Airplane mode" note="Stop all wireless communication" control={<Toggle t="toggle:Airplane mode" label="Airplane mode" on={s.airplane} set={(on) => p.set((d) => { d.airplane = on; })()} />} />
      {other(p, <ShieldLock20Regular />, 'VPN', 'Add, connect, manage')}
      {other(p, <Laptop20Regular />, 'Ethernet', 'Authentication, IP and DNS settings')}
    </>
  );
}

function Wifi(p: PageProps) {
  const s = usePc((pc) => pc.system);
  return (
    <>
      <Row icon={<Wifi120Regular />} name="Wi-Fi" control={<Toggle t="toggle:Wi-Fi" label="Wi-Fi" on={s.wifi.on && !s.airplane} set={(on) => p.set((d) => { d.wifi.on = on; if (on) d.airplane = false; })()} />} />
      <p className={css.heading}>Show available networks</p>
      <Networks />
      <Row name="Manage known networks" note="Add, remove, and edit networks" onClick={p.notPart('Manage known networks')} />
    </>
  );
}

const Personalization = (p: PageProps) => (
  <>
    {other(p, <ColorBackground20Regular />, 'Background', 'Background image, color, slideshow')}
    {other(p, <PaintBrush20Regular />, 'Colors', 'Accent color, transparency effects, color theme')}
    {link(p, 'contrast', <PaintBrush20Regular />, 'Color themes for low vision, light sensitivity')}
    {other(p, <Laptop20Regular />, 'Taskbar', 'Taskbar behaviors, system pins')}
  </>
);

const AppsPage = (p: PageProps) => (
  <>
    {link(p, 'installed', <Apps20Regular />, 'Uninstall and manage apps on your PC')}
    {other(p, <Apps20Regular />, 'Default apps', 'Defaults for file and link types, other defaults')}
    {link(p, 'startup', <Rocket20Regular />, 'Apps that start automatically when you sign in')}
  </>
);

function Installed(p: PageProps) {
  const { update } = usePcStore();
  const installed = usePc((pc) => pc.system.installed);
  const [query, setQuery] = useState('');
  const [asking, setAsking] = useState<string | null>(null);
  const own = ['Browser', 'Mail', 'Word processor', 'Spreadsheet', 'Notepad'];
  return (
    <>
      <Field t="search-apps" placeholder="Search apps" aria-label="Search apps" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className={css.heading}>{installed.length} apps found</p>
      {installed.filter((n) => n.toLowerCase().includes(query.toLowerCase())).map((n) => (
        <Row
          key={n}
          icon={<Apps20Regular />}
          name={n}
          control={
            asking === n ? (
              <>This app and its related info will be uninstalled. <Button t="uninstall-yes" accent onClick={() => { setAsking(null); update((pc) => uninstall(pc, n)); }}>Uninstall</Button><Button t="uninstall-no" onClick={() => setAsking(null)}>Cancel</Button></>
            ) : (
              <Drop t={`app-more:${n}`} label={`More about ${n}`} align="right" entries={[{ label: 'Modify', off: true }, { label: 'Uninstall', off: own.includes(n), on: () => setAsking(n) }]}><MoreHorizontal20Regular /></Drop>
            )
          }
        />
      ))}
      {link(p, 'startup', <Rocket20Regular />, 'Apps that start automatically when you sign in')}
    </>
  );
}

function StartupPage({ set }: PageProps) {
  const startup = usePc((pc) => pc.system.startup);
  return (
    <>
      <p>Apps can be configured to start when you sign in. Every app here makes the start slower.</p>
      {startup.map((a) => <Row key={a.id} name={a.name} note={`${a.impact} impact`} control={<Toggle t={`startup:${a.name}`} label={a.name} on={a.on} set={(on) => set((d) => { const it = d.startup.find((x) => x.id === a.id); if (it) it.on = on; })()} />} />)}
    </>
  );
}

const Accounts = (p: PageProps) => (
  <>
    {other(p, <Person20Regular />, 'Your info', 'Accounts used by email, calendar, and contacts')}
    {link(p, 'signin', <Key20Regular />, 'Windows Hello, security key, password, dynamic lock')}
    {other(p, <Person20Regular />, 'Other users', 'Device access, work or school users')}
    {other(p, <ArrowSync20Regular />, 'Windows backup', 'Back up your files, apps, preferences')}
  </>
);

function SignIn({ set, notPart }: PageProps) {
  const s = usePc((pc) => pc.system.signIn);
  return (
    <>
      <p className={css.heading}>Ways to sign in</p>
      <Row icon={<ScanPerson20Regular />} name="Facial recognition (Windows Hello)" note="This option is currently unavailable: no camera for it" />
      <Row icon={<Fingerprint20Regular />} name="Fingerprint recognition (Windows Hello)" note="This option is currently unavailable: no fingerprint reader" />
      <Row icon={<NumberSymbol20Regular />} name="PIN (Windows Hello)" note="Sign in with a PIN (Recommended)" control={<Button t="pin-change" onClick={notPart('Change the PIN')}>{s.pin ? 'Change PIN' : 'Set up'}</Button>} />
      <Row icon={<Key20Regular />} name="Password" note="Sign in with your account's password" control={<Button t="password-change" onClick={notPart('Change the password')}>Change</Button>} />
      <p className={css.heading}>Additional settings</p>
      <Row name="If you've been away, when should Windows require you to sign in again?" control={<Select t="require-signin" label="When to sign in again" value={s.requireSignIn} options={[{ value: 'Never', label: 'Never' }, { value: 'When PC wakes up from sleep', label: 'When PC wakes up from sleep' }]} set={(v) => set((d) => { d.signIn.requireSignIn = v; })()} />} />
      <p className={css.heading}>Passkeys saved on this PC</p>
      {s.passkeys.length === 0 && <p>No passkeys yet. A website offers to make one when you sign in.</p>}
      {s.passkeys.map((k) => <Row key={k} icon={<Key20Regular />} name={k} note="Works with your PIN" />)}
    </>
  );
}

const Time = ({ notPart }: PageProps) => (
  <>
    <Row icon={<Clock20Regular />} name="Date & time" note="Time zones, automatic clock settings, calendar display" onClick={notPart('Date & time')} />
    <Row icon={<Clock20Regular />} name="Language & region" note="Windows and some apps format dates and times based on your region" onClick={notPart('Language & region')} />
  </>
);

const AccessibilityPage = (p: PageProps) => (
  <>
    <p className={css.heading}>Vision</p>
    {link(p, 'textsize', <TextFont20Regular />, 'Text size that appears throughout Windows and your apps')}
    {other(p, <Cursor20Regular />, 'Visual effects', 'Scroll bars, transparency, animations, notification timeout')}
    {link(p, 'pointer', <Cursor20Regular />, 'Mouse pointer color, size')}
    {other(p, <Desktop20Regular />, 'Magnifier', 'Magnifier reading, zoom increment')}
    {link(p, 'contrast', <PaintBrush20Regular />, 'Color themes for low vision, light sensitivity')}
    {other(p, <Speaker220Regular />, 'Narrator', 'Voice, verbosity, keyboard, braille')}
  </>
);

function TextSize({ set }: PageProps) {
  const size = usePc((pc) => pc.system.textSize);
  const [next, setNext] = useState(size);
  return (
    <>
      <div className={css.sample}><p style={{ fontSize: `${(14 * next) / 100}px`, margin: 0 }}>Text size preview: the order for Brightwater Café leaves at 07:30.</p></div>
      <Row icon={<TextFont20Regular />} name="Text size" note={`${next}%`} control={<><input type="range" min={100} max={225} step={5} value={next} aria-label="Text size" data-t="text-size" onChange={(e) => setNext(Number(e.target.value))} /><Button t="apply-text" accent disabled={next === size} onClick={set((d) => { d.textSize = next; })}>Apply</Button></>} />
    </>
  );
}

function Contrast({ set }: PageProps) {
  const on = usePc((pc) => pc.system.contrast);
  const [next, setNext] = useState(on ? 'night' : 'none');
  return (
    <>
      <p>A contrast theme uses few colors, so that text and buttons are easier to see.</p>
      <Row name="Contrast themes" control={<><Select t="contrast" label="Contrast themes" value={next} options={[{ value: 'none', label: 'None' }, { value: 'night', label: 'Night sky' }]} set={setNext} /><Button t="apply-contrast" accent onClick={set((d) => { d.contrast = next === 'night'; })}>Apply</Button></>} />
    </>
  );
}

function PointerPage({ set }: PageProps) {
  const size = usePc((pc) => pc.system.pointer);
  const { update } = usePcStore();
  return (
    <>
      <Row icon={<Cursor20Regular />} name="Size" note={String(size)} control={<input type="range" min={1} max={15} value={size} aria-label="Mouse pointer size" data-t="pointer-size" onChange={(e) => update((pc) => { pc.system.pointer = Number(e.target.value); })} />} />
      <Button t="pointer-reset" onClick={set((d) => { d.pointer = 1; })}>Back to normal</Button>
    </>
  );
}

const PrivacyPage = (p: PageProps) => {
  const { update, screen } = usePcStore();
  return (
    <>
      <p className={css.heading}>Security</p>
      <Row icon={<ShieldLock20Regular />} name="Windows Security" note="Antivirus, browser, firewall, and network protection for your device" t="setting:security" onClick={() => update((pc) => { openApp(pc, 'security', undefined, screen); })} />
      {other(p, <Location20Regular />, 'Find my device', 'Track your device if you think you have lost it')}
      <p className={css.heading}>Windows permissions</p>
      {other(p, <ShieldLock20Regular />, 'General', 'Advertising ID, local content, app launches, settings suggestions')}
      {other(p, <Info20Regular />, 'Diagnostics & feedback', 'Diagnostic data, inking and typing data, tailored experiences')}
      <p className={css.heading}>App permissions</p>
      {link(p, 'location', <Location20Regular />, 'Location access, default location, location history')}
      {link(p, 'camera', <Camera20Regular />, 'Camera access, app access')}
      {link(p, 'microphone', <Mic20Regular />, 'Microphone access, app access')}
    </>
  );
};

function Permission({ which, p }: { which: 'camera' | 'microphone' | 'location'; p: PageProps }) {
  const rights = usePc((pc) => pc.system.privacy[which]);
  const name = settingsPage(which).name;
  return (
    <>
      <Row name={`${name} access`} note="Anyone using this device can choose if their apps have access when this is on" control={<Toggle t={`toggle:${which}`} label={`${name} access`} on={rights.on} set={(on) => p.set((d) => { d.privacy[which].on = on; })()} />} />
      <p className={css.heading}>Let apps access your {which}</p>
      {Object.entries(rights.apps).map(([app, on]) => <Row key={app} name={app} control={<Toggle t={`allow:${app}`} label={`${app}: ${name}`} on={rights.on && on} set={(next) => p.set((d) => { d.privacy[which].apps[app] = next; })()} />} />)}
    </>
  );
}

function Update({ notPart }: PageProps) {
  const { update } = usePcStore();
  const state = usePc((pc) => pc.system.update);
  const updates = usePc((pc) => pc.system.updates);
  const now = usePc((pc) => pc.now.slice(11, 16));
  useEffect(() => {
    if (state !== 'downloading') return;
    const timer = window.setTimeout(() => update(updatesReady), 2600);
    return () => window.clearTimeout(timer);
  }, [state, update]);
  const words = { current: "You're up to date", done: "You're up to date", found: 'Updates available', downloading: 'Installing updates', restart: 'Restart required' }[state];
  return (
    <>
      <div className={css.big}>
        <ArrowSync20Regular />
        <span style={{ flex: 1 }}><strong>{words}</strong>{state === 'restart' ? 'Your device will restart outside of active hours, or you can do it now.' : `Last checked: today, ${now}`}</span>
        {(state === 'current' || state === 'done') && <Button t="check-updates" accent onClick={() => update(checkUpdates)}>Check for updates</Button>}
        {state === 'found' && <Button t="install-updates" accent onClick={() => update(installUpdates)}>Download & install all</Button>}
        {state === 'restart' && <Button t="restart-now" accent onClick={() => update(restartPc)}>Restart now</Button>}
      </div>
      {state !== 'current' && state !== 'done' && updates.map((u) => <Row key={u} name={u} note={state === 'found' ? 'Ready to download' : state === 'downloading' ? 'Downloading…' : 'Pending restart'} />)}
      <p className={css.heading}>More options</p>
      <Row icon={<Pause20Regular />} name="Pause updates" note="Up to 35 days" control={<Button t="pause-updates" onClick={notPart('Pause updates')}>Pick a date</Button>} />
      <Row icon={<History20Regular />} name="Update history" onClick={notPart('Update history')} />
      <Row icon={<Info20Regular />} name="Advanced options" note="Delivery optimization, optional updates, active hours" onClick={notPart('Advanced options')} />
    </>
  );
}

const PAGES: Record<string, (p: PageProps) => ReactNode> = {
  home: Home, system: SystemPage, display: Display, sound: Sound, notifications: Notifications, power: PowerPage, storage: StoragePage, cleanup: Cleanup, bluetooth: BluetoothPage, devices: BluetoothPage, printers: Printers,
  network: Network, wifi: Wifi, personalization: Personalization, apps: AppsPage, installed: Installed, startup: StartupPage, accounts: Accounts, signin: SignIn, time: Time, accessibility: AccessibilityPage, textsize: TextSize,
  contrast: Contrast, pointer: PointerPage, privacy: PrivacyPage, update: Update,
  camera: (p) => <Permission which="camera" p={p} />, microphone: (p) => <Permission which="microphone" p={p} />, location: (p) => <Permission which="location" p={p} />,
};
const EXTRA: Record<string, { name: string; parent: string }> = { cleanup: { name: 'Temporary files', parent: 'storage' } };

export default function Settings({ id }: { id: string }) {
  const { page, back } = usePc((pc) => (win(pc, id) as WinOf<'settings'>).data);
  const printers = usePc((pc) => pc.system.printers);
  const user = usePc((pc) => pc.user);
  const change = useWinAct(id, 'settings');
  const { update } = usePcStore();
  const notPart = useNotPart();
  const [query, setQuery] = useState('');
  const go = (next: string) => () => { setQuery(''); change((d) => { d.back.push(d.page); d.page = next; }); };
  const props: PageProps = { go, notPart, set: (work) => () => update((pc) => work(pc.system, pc)) };
  const printer = page.startsWith('printer:') ? page.slice(8) : null;
  const extra = EXTRA[page];
  const name = printer ? printers.find((p) => p.id === printer)?.name : (extra?.name ?? settingsPage(page).name);
  const parent = printer ? 'printers' : (extra?.parent ?? settingsPage(page).parent);
  const trail: string[] = [];
  for (let at = parent; at; at = settingsPage(at).parent) trail.unshift(at);
  const top = trail[0] ?? page;
  const Page = printer ? null : (PAGES[page] ?? Home);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? SETTINGS_PAGES.filter((s) => s.id !== 'home' && words.every((w) => `${s.name} ${s.words}`.toLowerCase().includes(w))) : [];

  return (
    <>
      <TitleBar id={id} />
      <div className={css.layout}>
        <div className={css.side}>
          {back.length > 0 && <Button t="settings-back" onClick={() => change((d) => { d.page = d.back.pop() ?? 'home'; })}>Back</Button>}
          <div className={css.who}><span>{user.slice(0, 1)}</span><span>{user}<small>office@<wbr />lumenbakery.example</small></span></div>
          <Field t="settings-search" placeholder="Find a setting" aria-label="Find a setting" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) go(hits[0].id)(); }} />
          <nav aria-label="Settings">
            {words.length > 0
              ? hits.map((s) => <button key={s.id} type="button" data-t={`settings-result:${s.id}`} onClick={go(s.id)}>{s.name}</button>)
              : NAV.map((n) => (
                  <button key={n.id} type="button" aria-current={top === n.id ? 'page' : undefined} data-t={`settings-nav:${n.id}`} onClick={n.id === 'gaming' ? notPart('Gaming') : go(n.id)}>{ICONS[n.id]}{n.name}</button>
                ))}
            {words.length > 0 && !hits.length && <p>No results</p>}
          </nav>
        </div>
        <div className={css.page}>
          <h2 className={css.title}>
            {trail.map((t) => <span key={t}><button type="button" data-t={`trail:${t}`} onClick={go(t)}>{settingsPage(t).name}</button> &rsaquo;</span>)}
            {name}
          </h2>
          {printer ? <PrinterPage id={printer} p={props} /> : Page && <Page key={page} {...props} />}
        </div>
      </div>
    </>
  );
}
