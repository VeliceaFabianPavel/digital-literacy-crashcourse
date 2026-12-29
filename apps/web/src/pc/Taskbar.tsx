import {
  Accessibility20Regular, Airplane20Regular, Alert16Regular, Battery1020Regular, Bluetooth20Regular, BrightnessHigh20Regular, ChevronLeft16Regular, ChevronRight16Regular,
  ChevronUp16Regular, LeafOne20Regular, LockClosed16Regular, Search16Regular, Settings20Regular, Speaker220Regular, SpeakerMute20Regular, UsbStick20Regular, WeatherMoon20Regular,
  Wifi120Regular, Wifi220Regular, Wifi320Regular, WifiOff20Regular, GlobeProhibited20Regular,
} from '@fluentui/react-icons';
import { closeFlyouts, APP_NAMES, online, openApp, showDesktop, taskbarClick, active, type AppId, type Pc } from '@lumen/sim';
import { useState, type ReactNode } from 'react';
import { cx } from '../lib/cx.ts';
import { AppIcon } from './icons.tsx';
import css from './shell.module.css';
import { useNotPart, usePc, usePcStore } from './store.ts';
import { Button, Field } from './ui.tsx';

const WindowsMark = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
    <path d="M2 2h18v18H2z" fill="none" stroke="#1d2745" strokeWidth="2.4" />
    <path d="M2 11h18M11 2v18" stroke="#1d2745" strokeWidth="2.4" />
  </svg>
);

export const WifiIcon = () => {
  const state = usePc((pc) => {
    const { wifi, airplane } = pc.system;
    if (airplane) return 'airplane';
    if (!wifi.on || !wifi.network) return 'off';
    return online(pc) ? 'ok' : 'none';
  });
  if (state === 'airplane') return <Airplane20Regular />;
  if (state === 'off') return <WifiOff20Regular />;
  return state === 'ok' ? <Wifi120Regular /> : <GlobeProhibited20Regular />;
};

export function Taskbar() {
  const store = usePcStore();
  const { update } = store;
  const pinned = usePc((pc) => pc.pinned);
  const open = usePc((pc) => pc.windows.map((w) => w.app).join());
  const front = usePc((pc) => active(pc)?.app);
  const start = usePc((pc) => pc.shell.start);
  const panel = usePc((pc) => pc.shell.panel);
  const now = usePc((pc) => pc.now);
  const muted = usePc((pc) => pc.system.muted || pc.system.volume === 0);
  const news = usePc((pc) => pc.notices.length);
  const usb = usePc((pc) => pc.usb.plugged);
  const running = open.split(',').filter(Boolean) as AppId[];
  const apps = [...new Set([...pinned, ...running])];
  const [date = '', time = ''] = now.split('T');

  const toggle = (which: NonNullable<Pc['shell']['panel']>) => () =>
    update((pc) => {
      const next = pc.shell.panel === which || (which === 'quick' && pc.shell.panel === 'wifi') ? null : which;
      Object.assign(pc.shell, { panel: next, start: false, menu: null });
      for (const n of pc.notices) n.banner = false;
    });

  return (
    <nav className={css.taskbar} aria-label="Taskbar" data-flyout>
      <div className={css.icons} data-many={apps.length > 10 || undefined}>
        <button
          type="button"
          className={css.icon}
          aria-label="Start"
          aria-expanded={start}
          data-t="start"
          onClick={() => update((pc) => { Object.assign(pc.shell, { start: !pc.shell.start, query: '', allApps: false, panel: null, menu: null }); })}
          onContextMenu={(e) => {
            e.preventDefault();
            const p = store.point(e);
            update((pc) => { closeFlyouts(pc); pc.shell.menu = { kind: 'quicklink', ...p }; });
          }}
        >
          <WindowsMark />
        </button>
        <button type="button" className={css.searchBox} aria-label="Search" data-t="search" onClick={() => update((pc) => { Object.assign(pc.shell, { start: true, query: '', allApps: false, panel: null, menu: null }); })}>
          <Search16Regular /> <span>Search</span>
        </button>
        {apps.map((app) => (
          <button
            key={app}
            type="button"
            className={css.icon}
            title={APP_NAMES[app]}
            aria-label={APP_NAMES[app]}
            data-t={`task:${app}`}
            data-open={running.includes(app) ? '' : undefined}
            data-front={front === app ? '' : undefined}
            onClick={() => update((pc) => taskbarClick(pc, app, store.screen))}
            onContextMenu={(e) => {
              e.preventDefault();
              const p = store.point(e);
              update((pc) => { pc.shell.menu = { kind: 'taskbar', app, ...p }; });
            }}
          >
            <AppIcon app={app} size={26} />
          </button>
        ))}
      </div>
      <div className={css.tray}>
        <button type="button" className={css.trayButton} aria-label="Show hidden icons" title="Show hidden icons" aria-expanded={panel === 'tray'} data-t="tray" onClick={toggle('tray')}>
          <ChevronUp16Regular />
          {usb && <span className={css.count} style={{ minWidth: 6, padding: 0, height: 6 }} />}
        </button>
        <button type="button" className={css.trayButton} aria-label="Network, volume and battery" aria-expanded={panel === 'quick' || panel === 'wifi'} data-t="quick" onClick={toggle('quick')}>
          <WifiIcon />
          {muted ? <SpeakerMute20Regular /> : <Speaker220Regular />}
          <Battery1020Regular />
        </button>
        <button type="button" className={css.trayButton} aria-label="Clock and notifications" aria-expanded={panel === 'notices'} data-t="clock" onClick={toggle('notices')}>
          <span>
            {time.slice(0, 5)}
            <br />
            {date.split('-').reverse().join('/')}
          </span>
          {news > 0 ? <span className={css.count}>{news}</span> : <Alert16Regular />}
        </button>
        <button type="button" className={css.showDesktop} aria-label="Show desktop" title="Show desktop" data-t="show-desktop" onClick={() => update(showDesktop)} />
      </div>
    </nav>
  );
}

function Tile({ t, name, on, icon, click, more }: { t: string; name: string; on: boolean; icon: ReactNode; click: () => void; more?: () => void }) {
  return (
    <div className={css.tile}>
      <div data-on={on ? '' : undefined}>
        <button type="button" aria-label={name} aria-pressed={on} data-t={`quick:${t}`} onClick={click}>{icon}</button>
        {more && <button type="button" aria-label={`Manage ${name}`} data-t={`quick-more:${t}`} onClick={more}><ChevronRight16Regular /></button>}
      </div>
      <span>{name}</span>
    </div>
  );
}

export function Quick() {
  const { update } = usePcStore();
  const system = usePc((pc) => pc.system);
  const notPart = useNotPart();
  const set = (change: (s: Pc['system']) => void) => () => update((pc) => change(pc.system));
  return (
    <div className={cx(css.flyout, css.quick)} role="dialog" aria-label="Quick settings" data-flyout>
      <div className={css.tiles}>
        <Tile
          t="wifi"
          name={system.wifi.on && !system.airplane ? (system.wifi.network ?? 'Available') : 'Wi-Fi'}
          on={system.wifi.on && !system.airplane}
          icon={<Wifi120Regular />}
          click={set((s) => {
            s.wifi.on = s.airplane ? true : !s.wifi.on;
            s.airplane = false;
            s.wifi.network = s.wifi.on ? (s.wifi.network ?? s.wifi.known[0] ?? null) : null;
          })}
          more={() => update((pc) => { pc.shell.panel = 'wifi'; })}
        />
        <Tile t="bluetooth" name="Bluetooth" on={system.bluetooth.on} icon={<Bluetooth20Regular />} click={set((s) => { s.bluetooth.on = !s.bluetooth.on; })} />
        <Tile t="airplane" name="Airplane mode" on={system.airplane} icon={<Airplane20Regular />} click={set((s) => { s.airplane = !s.airplane; })} />
        <Tile t="access" name="Accessibility" on={false} icon={<Accessibility20Regular />} click={() => update((pc) => { openApp(pc, 'settings', { page: 'accessibility', back: ['home'] }); })} />
        <Tile t="saver" name="Energy saver" on={system.energySaver} icon={<LeafOne20Regular />} click={set((s) => { s.energySaver = !s.energySaver; })} />
        <Tile t="night" name="Night light" on={system.nightLight} icon={<WeatherMoon20Regular />} click={set((s) => { s.nightLight = !s.nightLight; })} />
      </div>
      <div className={css.slider}>
        <button type="button" aria-label="Brightness" onClick={notPart('Automatic brightness')}><BrightnessHigh20Regular /></button>
        <input type="range" min={0} max={100} value={system.brightness} aria-label="Brightness" data-t="brightness" onChange={(e) => update((pc) => { pc.system.brightness = Number(e.target.value); })} />
      </div>
      <div className={css.slider}>
        <button type="button" aria-label={system.muted ? 'Unmute' : 'Mute'} data-t="mute" onClick={set((s) => { s.muted = !s.muted; })}>
          {system.muted ? <SpeakerMute20Regular /> : <Speaker220Regular />}
        </button>
        <input type="range" min={0} max={100} value={system.muted ? 0 : system.volume} aria-label="Volume" data-t="volume" onChange={(e) => update((pc) => { pc.system.volume = Number(e.target.value); pc.system.muted = false; })} />
      </div>
      <div className={css.quickFoot}>
        <span>100%, plugged in</span>
        <button type="button" className={css.trayButton} aria-label="All settings" data-t="quick-settings" onClick={() => update((pc) => { openApp(pc, 'settings', { page: 'home', back: [] }); })}>
          <Settings20Regular />
        </button>
      </div>
    </div>
  );
}

const BARS = [Wifi320Regular, Wifi320Regular, Wifi320Regular, Wifi220Regular, Wifi120Regular];

/** The Wi-Fi list, used by quick settings and by the Settings app. */
export function Networks() {
  const { update } = usePcStore();
  const wifi = usePc((pc) => pc.system.wifi);
  const on = usePc((pc) => pc.system.wifi.on && !pc.system.airplane);
  const works = usePc(online);
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [key, setKey] = useState('');
  if (!on) return <p style={{ padding: 12 }}>Wi-Fi is turned off.</p>;
  const join = (name: string) =>
    update((pc) => {
      const w = pc.system.wifi;
      w.network = name;
      if (!w.known.includes(name)) w.known.push(name);
    });
  return (
    <>
      {wifi.networks.map((n) => {
        const mine = wifi.network === n.name;
        const Bars = BARS[n.bars] ?? Wifi320Regular;
        return (
          <div key={n.name} className={css.wifiItem} data-open={mine || open === n.name ? '' : undefined}>
            <button type="button" className={css.row} data-t={`network:${n.name}`} onClick={() => { setOpen(n.name); setAsking(false); }}>
              <Bars />
              <span>
                {n.name}
                <small>{mine ? `${works ? 'Connected' : 'No internet'}, ${n.secure ? 'secured' : 'open'}` : n.secure ? 'Secured' : 'Open'}</small>
              </span>
              {n.secure && <LockClosed16Regular style={{ marginLeft: 'auto' }} />}
            </button>
            {mine && open === n.name && (
              <div style={{ textAlign: 'right' }}>
                <Button t={`disconnect:${n.name}`} onClick={() => update((pc) => { pc.system.wifi.network = null; })}>Disconnect</Button>
              </div>
            )}
            {!mine && open === n.name && !asking && (
              <div style={{ textAlign: 'right' }}>
                <Button t={`connect:${n.name}`} accent onClick={() => (n.secure && !wifi.known.includes(n.name) ? setAsking(true) : join(n.name))}>Connect</Button>
              </div>
            )}
            {!mine && open === n.name && asking && (
              <form onSubmit={(e) => { e.preventDefault(); if (key.length >= 8) join(n.name); }}>
                <label htmlFor="wifi-key">Enter the network security key</label>
                <Field id="wifi-key" t="wifi-key" type="password" value={key} onChange={(e) => setKey(e.target.value)} />
                <span style={{ display: 'flex', gap: 8 }}>
                  <Button t="wifi-next" accent type="submit" disabled={key.length < 8}>Next</Button>
                  <Button t="wifi-cancel" onClick={() => setAsking(false)}>Cancel</Button>
                </span>
              </form>
            )}
          </div>
        );
      })}
    </>
  );
}

export function WifiPanel() {
  const { update } = usePcStore();
  return (
    <div className={cx(css.flyout, css.wifi)} role="dialog" aria-label="Wi-Fi" data-flyout>
      <button type="button" className={css.row} data-t="wifi-back" onClick={() => update((pc) => { pc.shell.panel = 'quick'; })}>
        <ChevronLeft16Regular /> Wi-Fi
      </button>
      <Networks />
    </div>
  );
}

export function TrayMenu() {
  const { update, point } = usePcStore();
  const usb = usePc((pc) => pc.usb.plugged);
  const notPart = useNotPart();
  const usbMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const p = point(e);
    update((pc) => { pc.shell.menu = { kind: 'usb', ...p }; });
  };
  return (
    <div className={cx(css.flyout, css.trayMenu)} role="dialog" aria-label="Hidden icons" data-flyout>
      {usb && (
        <button type="button" className={css.icon} aria-label="Safely Remove Hardware and Eject Media" title="Safely Remove Hardware and Eject Media" data-t="tray:usb" onClick={usbMenu} onContextMenu={usbMenu}>
          <UsbStick20Regular />
        </button>
      )}
      <button type="button" className={css.icon} aria-label="Windows Security" title="Windows Security" onClick={() => update((pc) => { openApp(pc, 'security'); })}>
        <AppIcon app="security" size={20} />
      </button>
      <button type="button" className={css.icon} aria-label="Bluetooth Devices" title="Bluetooth Devices" onClick={notPart('Bluetooth icon')}>
        <Bluetooth20Regular />
      </button>
    </div>
  );
}

export function Notices() {
  const { update } = usePcStore();
  const notices = usePc((pc) => pc.notices);
  const dnd = usePc((pc) => pc.system.dnd);
  const now = usePc((pc) => pc.now);
  const today = new Date(`${now}Z`);
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return (
    <div className={cx(css.flyout, css.notices)} role="dialog" aria-label="Notifications" data-flyout>
      <div className={css.startHead} style={{ margin: 0 }}>
        Notifications
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={css.small} aria-pressed={dnd} data-t="dnd" onClick={() => update((pc) => { pc.system.dnd = !pc.system.dnd; })}>
            Do not disturb: {dnd ? 'on' : 'off'}
          </button>
          {notices.length > 0 && <button type="button" className={css.small} data-t="clear-notices" onClick={() => update((pc) => { pc.notices = []; })}>Clear all</button>}
        </span>
      </div>
      {notices.length === 0 && <p>No new notifications</p>}
      {[...notices].reverse().map((n) => (
        <article key={n.id} className={css.notice}>
          <header><span>{n.app}</span><span>{n.at.slice(11, 16)}</span></header>
          <b>{n.title}</b>
          {n.text}
        </article>
      ))}
      <div>
        <div className={css.startHead} style={{ margin: '0 0 6px' }}>{today.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</div>
        <div className={css.calendar}>
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => <span key={d}>{d}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
          {Array.from({ length: days }, (_, i) => <span key={i} data-today={i + 1 === today.getUTCDate() ? '' : undefined}>{i + 1}</span>)}
        </div>
      </div>
    </div>
  );
}
