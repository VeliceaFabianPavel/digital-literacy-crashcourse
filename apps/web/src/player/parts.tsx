import { findTarget } from '@lumen/content/target';
import { PEOPLE, ROLES, type Colleague } from '@lumen/content/company';
import { pullOut, plugIn, runQueue, type DeskItem, type Pc } from '@lumen/sim';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Phone } from '../pc/Phone.tsx';
import type { PcStore } from '../pc/store.ts';
import { t } from '../text/en.ts';
import css from './bench.module.css';
import { isDesk } from './tracker.ts';

export const Tick = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
    <path className={css.draw} d="M3.5 10.500l4.5 4.5 8.5-10" fill="none" stroke="currentColor" strokeWidth="3" />
  </svg>
);

export const KeyCaps = ({ keys }: { keys: string }) => (
  <span className={css.keys}>
    {keys.split('+').map((k, i) => (
      <span key={`${k}${i}`} style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}>
        {i > 0 && '+'}
        <kbd>{{ Left: '←', Right: '→', Up: '↑', Down: '↓', Win: 'Windows' }[k] ?? k}</kbd>
      </span>
    ))}
  </span>
);

/** Keeps "E-27" and "-whiskey" on one line. A break after the hyphen would look like a space. */
export const together = (text: string): string => text.replace(/-(?=\d)|(?<=^|[\s"])-(?=\w)/g, '-\u2060');

export const Asks = ({ from, text }: { from: Colleague; text: string }) => (
  <section>
    <p className={css.who}><b>{PEOPLE[from].name}</b>, {ROLES[from].toLowerCase()}</p>
    <p className={css.ask}>{together(text)}</p>
  </section>
);

export function Box({ tone, title, children }: { tone: 'red' | 'green' | 'plain'; title: ReactNode; children: ReactNode }) {
  return (
    <section className={css.box} data-tone={tone} role="status">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** A yellow frame around the thing to use next. It follows the thing when windows move. */
export function Ring({ target, screen }: { target: string | undefined; screen: PcStore }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let scrolled: Element | null = null;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const ring = box.current;
      if (!ring) return;
      const el = target ? findTarget(target, isDesk(target) ? document : (screen.el ?? document)) : null;
      if (!el) {
        ring.style.display = 'none';
        return;
      }
      if (scrolled !== el) {
        scrolled = el;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      const r = el.getBoundingClientRect();
      Object.assign(ring.style, { display: 'block', left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [target, screen]);
  return <div ref={box} className={css.ring} style={{ display: 'none' }} data-ring="" />;
}

const ART: Record<DeskItem, ReactNode> = {
  usb: <path d="M9 13h14v16H9zM12 4h8v9h-8zM14 7h1.500M17 7h1.5" />,
  printer: <path d="M9 12V4h14v8M5 12h22v11h-4v5H9v-5H5zM9 19h14M22 15.500h1.5" />,
  router: <path d="M4 18h24v9H4zM9 18V6M23 18V6M9 22.500h1M14 22.500h1M19 22.500h5" />,
  phone: <path d="M10 3h12v26H10zM14 26h4" />,
};

const DeskButton = ({ item, name, label, on, off }: { item: DeskItem; name: string; label: string; on: () => void; off?: boolean }) => (
  <button type="button" className={css.plain} data-t={`desk:${name}`} disabled={off} onClick={on}>
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{ART[item]}</svg>
    {label}
  </button>
);

const ROUTER_START = 2500;

/** The things beside the PC: USB stick, printer, Wi-Fi box and phone. */
export function Desk({ store, pc }: { store: PcStore; pc: Pc }) {
  const [starting, setStarting] = useState(false);
  if (!pc.desk.length) return null;
  const printer = pc.system.printers.find((p) => p.id !== 'pdf');
  const change = (work: (d: Pc) => void) => () => store.update(work);
  const fixPrinter = (work: (p: NonNullable<typeof printer>) => void) =>
    change((d) => {
      const p = d.system.printers.find((x) => x.id === printer?.id);
      if (!p) return;
      work(p);
      runQueue(d, p.id);
    });
  const restartRouter = () => {
    setStarting(true);
    window.setTimeout(() => {
      setStarting(false);
      store.update((d) => {
        for (const n of d.system.wifi.networks) if (n.name === 'Lumen-Office') n.works = true;
        d.facts.push('router-restarted');
      });
    }, ROUTER_START);
  };
  return (
    <section className={css.desk} aria-label={t.bench.desk}>
      <h2>{t.bench.desk}</h2>
      {pc.desk.includes('usb') && <DeskButton item="usb" name="usb" label={pc.usb.plugged ? t.desk.usb : t.desk.usbIn} on={change((d) => (d.usb.plugged ? pullOut(d) : plugIn(d)))} />}
      {pc.desk.includes('printer') && printer && (
        <>
          <DeskButton item="printer" name="printer-power" off={printer.online} label={printer.online ? t.desk.printerOn : t.desk.printerOff} on={fixPrinter((p) => { p.online = true; })} />
          <DeskButton item="printer" name="paper" off={printer.paper} label={printer.paper ? t.desk.paperFull : t.desk.paper} on={fixPrinter((p) => { p.paper = true; })} />
        </>
      )}
      {pc.desk.includes('router') && <DeskButton item="router" name="router" off={starting} label={starting ? t.desk.routerBusy : t.desk.router} on={restartRouter} />}
      {pc.desk.includes('phone') && <Phone store={store} phone={pc.phone} />}
    </section>
  );
}
