import { active, closeFlyouts, desktopItems, finishWriting, focus, addMinutes, pick, snap, switchOrder, titleOf, zoneRect, type Pc } from '@lumen/sim';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ContextMenu } from './Menus.tsx';
import { boxKeys } from './clipboard.ts';
import { DialogHost } from './Dialogs.tsx';
import { FileItem } from './FileItem.tsx';
import { AppIcon } from './icons.tsx';
import { altUp, desktopKeys, shellKeys } from './keys.ts';
import css from './shell.module.css';
import { SnipOverlay } from './apps/SnipOverlay.tsx';
import { Start } from './Start.tsx';
import { PcProvider, usePc, usePcStore, type PcStore } from './store.ts';
import { Notices, Quick, Taskbar, TrayMenu, WifiPanel } from './Taskbar.tsx';
import './tokens.css';
import { Field } from './ui.tsx';
import { roomOf, WindowFrame } from './Window.tsx';

/** The desktop picture: the canal yard behind the office, in flat shapes. */
const Wall = () => (
  <svg className={css.wall} viewBox="0 0 1000 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 0h1000v640H0z" fill="#7f9ea1" />
    <path d="M0 330h1000v310H0z" fill="#56777c" />
    <path d="M560 190h150v170H560zM720 140h170v220H720zM900 220h100v140H900z" fill="#8a5a3c" />
    <path d="M560 190l75-42 75 42zM720 140l85-48 85 48zM900 220l60-34 60 34z" fill="#5d3b28" />
    <path d="M585 220h24v34h-24zM655 220h24v34h-24zM750 180h28v40h-28zM830 180h28v40h-28zM750 250h28v40h-28zM830 250h28v40h-28zM925 250h24v34h-24z" fill="#d9c9a3" />
    <path d="M785 300h42v60h-42zM620 300h30v60h-30z" fill="#3c2a1f" />
    <path d="M0 360h1000v26H0z" fill="#a9a08c" />
    <path d="M0 386h1000v254H0z" fill="#3f5f66" />
    <path d="M120 430h210M420 470h300M60 520h180M560 545h260M300 585h200" stroke="#5c7f86" strokeWidth="6" />
    <path d="M180 392h230l-26 34H206z" fill="#c9b98f" />
    <path d="M232 362h96v30h-96z" fill="#2f4b50" />
  </svg>
);

function Desktop() {
  const store = usePcStore();
  const items = usePc((pc) => pc.fs.nodes);
  const list = useMemo(() => desktopItems({ fs: { nodes: items } } as Pc), [items]);
  const order = list.map((n) => n.id);
  return (
    <div
      className={css.desktop}
      role="listbox"
      aria-label="Desktop"
      aria-multiselectable="true"
      data-t="desktop"
      data-drop="desktop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) store.update((pc) => { pick(pc, 'desktop', null, 'one', order); closeFlyouts(pc); pc.shell.assist = null; });
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        const at = store.point(e);
        store.update((pc) => { pc.shell.menu = { kind: 'folder', win: null, folder: 'desktop', ...at, more: false }; });
      }}
    >
      {list.map((node) => <FileItem key={node.id} node={node} place="desktop" order={order} look="desk" />)}
    </div>
  );
}

function Assist() {
  const store = usePcStore();
  const assist = usePc((pc) => pc.shell.assist);
  const windows = usePc((pc) => pc.windows);
  if (!assist) return null;
  const r = zoneRect(assist.zone, roomOf(store.screen));
  return (
    <div className={css.assist} style={{ left: r.x, top: r.y, width: r.w, height: r.h }} data-flyout onPointerDown={(e) => { if (e.target === e.currentTarget) store.update((pc) => { pc.shell.assist = null; }); }}>
      {windows.filter((w) => w.id !== assist.besides).sort((a, b) => b.z - a.z).map((w) => (
        <button key={w.id} type="button" data-t={`assist:${w.app}`} onClick={() => store.update((pc) => { snap(pc, w.id, assist.zone); pc.shell.assist = null; })}>
          <span className={css.thumbTitle}><AppIcon app={w.app} size={16} />{titleOf(store.get(), w)}</span>
          <span className={css.thumb}><AppIcon app={w.app} size={40} /></span>
        </button>
      ))}
    </div>
  );
}

function Switcher() {
  const store = usePcStore();
  const at = usePc((pc) => pc.shell.switcher);
  if (at === null) return null;
  return (
    <div className={css.switcher} role="dialog" aria-label="Open windows">
      {switchOrder(store.get()).map((w, i) => (
        <button key={w.id} type="button" aria-current={i === at} data-t={`switch:${w.app}`} onClick={() => store.update((pc) => { pc.shell.switcher = null; focus(pc, w.id); })}>
          <span className={css.thumbTitle}><AppIcon app={w.app} size={16} />{titleOf(store.get(), w)}</span>
          <span className={css.thumb}><AppIcon app={w.app} size={40} /></span>
        </button>
      ))}
    </div>
  );
}

function Lock() {
  const { update } = usePcStore();
  const now = usePc((pc) => pc.now);
  const user = usePc((pc) => pc.user);
  const [asking, setAsking] = useState(false);
  const [pin, setPin] = useState('');
  const date = new Date(`${now}Z`);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: any key works, see onKeyDown on the button
    // biome-ignore lint/a11y/noStaticElementInteractions: the whole lock screen reacts, as in Windows
    <div className={css.lock} data-t="lock-screen" onClick={() => setAsking(true)}>
      <time>
        {now.slice(11, 16)}
        <span>{date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}</span>
      </time>
      {asking ? (
        <form onSubmit={(e) => e.preventDefault()}>
          <strong>{user}</strong>
          <Field
            t="pin"
            type="password"
            inputMode="numeric"
            placeholder="PIN"
            aria-label="PIN"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (e.target.value.length >= 4) update((pc) => { pc.shell.locked = false; });
            }}
          />
          <span>On this practice PC any four numbers work.</span>
        </form>
      ) : (
        <button type="button" className={css.small} autoFocus data-t="unlock">Click or press a key</button>
      )}
    </div>
  );
}

function Banner() {
  const { update } = usePcStore();
  const notice = usePc((pc) => pc.notices.findLast((n) => n.banner));
  const id = notice?.id;
  useEffect(() => {
    if (!id) return;
    const timer = window.setTimeout(() => update((pc) => { for (const n of pc.notices) n.banner = false; }), 6000);
    return () => window.clearTimeout(timer);
  }, [id, update]);
  if (!notice) return null;
  return (
    <button type="button" className={`${css.notice} ${css.banner}`} style={{ font: 'inherit', color: 'inherit', textAlign: 'left' }} data-t="banner" onClick={() => update((pc) => { for (const n of pc.notices) n.banner = false; })}>
      <header><span>{notice.app}</span><span>now</span></header>
      <b>{notice.title}</b>
      {notice.text}
    </button>
  );
}

function CopyProgress() {
  const { update } = usePcStore();
  const count = usePc((pc) => pc.usb.writing.length);
  useEffect(() => {
    if (!count) return;
    const timer = window.setTimeout(() => update(finishWriting), 3600);
    return () => window.clearTimeout(timer);
  }, [count, update]);
  if (!count) return null;
  return (
    <div className={css.progress} role="status">
      Copying {count} {count === 1 ? 'item' : 'items'} to USB Drive (E:)
      <div className={css.progressBar}><i /></div>
    </div>
  );
}

function Hint() {
  const { update } = usePcStore();
  const hint = usePc((pc) => pc.shell.hint);
  useEffect(() => {
    if (!hint) return;
    const timer = window.setTimeout(() => update((pc) => { pc.shell.hint = null; }), 3500);
    return () => window.clearTimeout(timer);
  }, [hint, update]);
  return hint && <div className={css.hint} role="status">{hint}: Not part of this exercise</div>;
}

function Everything() {
  const store = usePcStore();
  const windows = usePc((pc) => pc.windows);
  const front = usePc((pc) => active(pc)?.id);
  const shell = usePc((pc) => pc.shell);
  const dialog = usePc((pc) => pc.dialog);
  const brightness = usePc((pc) => pc.system.brightness);
  const night = usePc((pc) => pc.system.nightLight);
  const whole = usePc((pc) => { const w = active(pc); return w?.app === 'browser' && w.data.full; });
  return (
    <>
      <Wall />
      <Desktop />
      {windows.map((w) => <WindowFrame key={w.id} w={w} front={w.id === front} />)}
      <div className={css.snapPreview} />
      <Assist />
      {!whole && <Taskbar />}
      {shell.start && <Start />}
      {shell.panel === 'quick' && <Quick />}
      {shell.panel === 'wifi' && <WifiPanel />}
      {shell.panel === 'tray' && <TrayMenu />}
      {shell.panel === 'notices' && <Notices />}
      <CopyProgress />
      <Banner />
      {dialog && <DialogHost key={`${dialog.kind}${'win' in dialog ? dialog.win : ''}`} dialog={dialog} />}
      {shell.menu && <ContextMenu key={`${shell.menu.kind}${shell.menu.x}${shell.menu.y}`} menu={shell.menu} />}
      <Switcher />
      <SnipOverlay store={store} />
      <Hint />
      {shell.locked && <Lock />}
      {(brightness < 60 || night) && <div className={css.dim} style={{ background: night ? '#ffd9a8' : '#fff', opacity: night ? 0.75 : 1, filter: `brightness(${0.5 + Math.min(brightness, 60) / 120})` }} />}
    </>
  );
}

/** The whole practice screen. `live` is off while a demonstration or a replay plays on it. */
export function Screen({ store, live = true, label = 'Practice PC' }: { store: PcStore; live?: boolean; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });
  const system = store.get().system;
  const [look, setLook] = useState({ textSize: system.textSize, contrast: system.contrast, scale: system.scale });
  useEffect(() => store.subscribe(() => {
    const { textSize, contrast, scale } = store.get().system;
    setLook((old) => (old.textSize === textSize && old.contrast === contrast && old.scale === scale ? old : { textSize, contrast, scale }));
  }), [store]);
  const zoom = look.scale / 100;

  useLayoutEffect(() => {
    const parent = box.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const w = Math.floor(parent.clientWidth / zoom);
      const h = Math.floor(parent.clientHeight / zoom);
      store.screen = { w, h };
      setSize({ w, h });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(parent);
    return () => watch.disconnect();
  }, [store, zoom]);

  useEffect(() => {
    store.el = box.current;
    return () => {
      store.el = null;
    };
  }, [store]);

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => store.update((pc) => { pc.now = addMinutes(pc.now, 1); }), 60_000);
    return () => window.clearInterval(timer);
  }, [store, live]);

  useEffect(() => {
    let alone = false;
    const mine = (event: KeyboardEvent) => {
      const at = event.target;
      if (!(at instanceof Element) || at === document.body || box.current?.contains(at)) return true;
      // After a click on a button of the course, such as Check, his next shortcut is still meant for the practice PC.
      return !at.closest('input, textarea, select, [contenteditable], dialog, [role=dialog]') && !['Enter', ' ', 'Tab'].includes(event.key);
    };
    const down = (event: KeyboardEvent) => {
      if (!mine(event) || event.defaultPrevented) return;
      alone = event.key === 'Meta';
      const { shell, dialog } = store.get();
      if (shell.locked) return;
      if (shellKeys(event, store) || boxKeys(event, store)) {
        event.preventDefault();
        return;
      }
      if (dialog || shell.start || shell.menu) return;
      const front = active(store.get());
      const used = front ? !front.frozen && store.keys.get(front.id)?.(event) : desktopKeys(event, store);
      if (used) event.preventDefault();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === 'Alt') altUp(store);
      if (event.key === 'Meta' && alone && mine(event)) {
        store.update((pc) => {
          const open = pc.shell.start;
          closeFlyouts(pc);
          pc.shell.start = !open;
        });
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [store]);

  return (
    <PcProvider value={store}>
      <div
        ref={box}
        className={`pc ${css.screen}`}
        style={{ width: size.w, height: size.h, zoom, ['--ts' as string]: look.textSize / 100 }}
        data-screen=""
        data-contrast={look.contrast}
        role="application"
        aria-label={label}
        tabIndex={-1}
        onPointerDownCapture={(e) => {
          const { shell } = store.get();
          if ((shell.start || shell.panel || shell.menu) && !(e.target as HTMLElement).closest('[data-flyout]')) store.update((pc) => closeFlyouts(pc));
        }}
      >
        <Everything />
      </div>
    </PcProvider>
  );
}
