import { Dismiss16Regular, RectangleLandscape20Regular, ScreenshotRecord20Regular, Square20Regular, Window20Regular } from '@fluentui/react-icons';
import { stopSnip, takeSnip, titleOf, winOf, type Rect, type Snip, type SnipData } from '@lumen/sim';
import { useEffect, useLayoutEffect, useState } from 'react';
import { follow } from '../drag.ts';
import { useNotPart, usePc, type PcStore } from '../store.ts';
import css from './snip.module.css';

interface Target { name: string; title: string; rect: Rect }
const SMALLEST = 12;
const MOST_WORDS = 90;

const rectOf = (store: PcStore, r: { left: number; top: number; right: number; bottom: number }): Rect => {
  const a = store.point({ clientX: r.left, clientY: r.top });
  const b = store.point({ clientX: r.right, clientY: r.bottom });
  return { x: Math.round(a.x), y: Math.round(a.y), w: Math.round(b.x - a.x), h: Math.round(b.y - a.y) };
};

/** Windows and dialogs that can be captured, from back to front. */
function targets(store: PcStore): Target[] {
  const pc = store.get();
  const open = pc.windows.filter((w) => w.app !== 'snip' && w.state !== 'min').sort((a, b) => a.z - b.z);
  const windows = open.flatMap((w) => {
    const el = store.el?.querySelector(`[data-win="${w.id}"]`);
    return el ? [{ name: w.app as string, title: titleOf(pc, w), rect: rectOf(store, el.getBoundingClientRect()) }] : [];
  });
  const box = store.el?.querySelector<HTMLElement>('[data-dialog] > [role=dialog]');
  return box ? [...windows, { name: 'dialog', title: box.getAttribute('aria-label') ?? 'Message', rect: rectOf(store, box.getBoundingClientRect()) }] : windows;
}

/** Reads the words that are really visible in a part of the practice screen. */
function capture(store: PcStore, area: Rect, title: string, overlay: HTMLElement): Snip {
  const items: Snip['items'] = [];
  const { el } = store;
  if (!el) return { title, w: area.w, h: area.h, items };
  overlay.style.display = 'none';
  // The layer around a dialog is clear as glass: the words behind it are in the picture too.
  const glass = [...el.querySelectorAll<HTMLElement>('[data-dialog]')];
  for (const g of glass) g.dataset.clear = '';
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node && items.length < MOST_WORDS; node = walker.nextNode()) {
    const text = node.textContent?.trim();
    const parent = node.parentElement;
    if (!text || !parent) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) {
      const r = rectOf(store, line);
      const inside = r.x >= area.x && r.y >= area.y && r.x + r.w <= area.x + area.w + 2 && r.y + r.h <= area.y + area.h;
      const top = inside ? document.elementFromPoint((line.left + line.right) / 2, (line.top + line.bottom) / 2) : null;
      if (!top || !(parent.contains(top) || top.contains(parent))) continue;
      const size = Math.min(r.h * 0.76, Number.parseFloat(getComputedStyle(parent).fontSize));
      items.push({ x: r.x - area.x, y: Math.round(r.y - area.y + r.h * 0.78), size, text: wordsOf(node as Text, line, range) });
    }
  }
  overlay.style.display = '';
  for (const g of glass) delete g.dataset.clear;
  return { title, w: area.w, h: area.h, items };
}

/** The part of a text that stands in one line. */
function wordsOf(node: Text, line: DOMRect, range: Range): string {
  let text = '';
  for (let i = 0; i < node.length; i += 1) {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const r = range.getBoundingClientRect();
    if (Math.abs(r.top - line.top) < 3) text += node.data[i];
  }
  range.selectNodeContents(node);
  return text.trim();
}

const MODES: { mode: SnipData['mode']; label: string; icon: React.ReactNode }[] = [
  { mode: 'rectangle', label: 'Rectangle', icon: <RectangleLandscape20Regular /> },
  { mode: 'window', label: 'Window', icon: <Window20Regular /> },
  { mode: 'full', label: 'Full screen', icon: <Square20Regular /> },
];

function Overlay({ store }: { store: PcStore }) {
  const notPart = useNotPart();
  const [mode, setMode] = useState<SnipData['mode']>(() => winOf(store.get(), 'snip')?.data.mode ?? 'rectangle');
  const [area, setArea] = useState<Rect | null>(null);
  const [places, setPlaces] = useState<Target[]>([]);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => setPlaces(targets(store)), [store]);
  useEffect(() => { root?.focus({ preventScroll: true }); }, [root]);
  const take = (rect: Rect, title: string) => {
    if (!root) return;
    const snip = capture(store, rect, title, root);
    store.update((pc) => takeSnip(pc, snip));
  };
  const choose = (next: SnipData['mode']) => {
    if (next === 'full') return take({ x: 0, y: 0, w: store.screen.w, h: store.screen.h }, 'the whole screen');
    store.update((pc) => { const w = winOf(pc, 'snip'); if (w) w.data.mode = next; });
    return setMode(next);
  };
  const draw = (e: React.PointerEvent) => {
    if (mode !== 'rectangle' || e.target !== e.currentTarget) return;
    const from = store.point(e);
    let last: Rect | null = null;
    follow(e, store, {
      move(dx, dy) {
        last = { x: Math.round(Math.min(from.x, from.x + dx)), y: Math.round(Math.min(from.y, from.y + dy)), w: Math.round(Math.abs(dx)), h: Math.round(Math.abs(dy)) };
        setArea(last);
      },
      end() {
        setArea(null);
        if (last && last.w > SMALLEST && last.h > SMALLEST) take(last, 'a part of the screen');
      },
    });
  };
  return (
    <div ref={setRoot} className={css.overlay} data-t="snip-area" data-mode={mode} role="dialog" aria-label="Snipping Tool" tabIndex={-1} onPointerDown={draw} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); store.update(stopSnip); } }}>
      <div className={css.modes}>
        {MODES.map((m) => <button key={m.mode} type="button" aria-label={m.label} title={m.label} aria-pressed={mode === m.mode} data-t={`snip-${m.mode}`} onClick={() => choose(m.mode)}>{m.icon}</button>)}
        <button type="button" aria-label="Record" title="Record" onClick={notPart('Recording the screen')}><ScreenshotRecord20Regular /></button>
        <button type="button" aria-label="Close" title="Close (Esc)" data-t="snip-close" onClick={() => store.update(stopSnip)}><Dismiss16Regular /></button>
      </div>
      {mode === 'rectangle' && !area && <p className={css.tip}>Hold the left mouse button and draw a box around the part that you want.</p>}
      {area && <div className={css.area} style={{ left: area.x, top: area.y, width: area.w, height: area.h }} />}
      {mode === 'window' && places.map((p) => (
        <button key={p.name + p.title} type="button" className={css.target} data-t={`snip-target:${p.name}`} aria-label={`Take a picture of ${p.title}`} style={{ left: p.rect.x, top: p.rect.y, width: p.rect.w, height: p.rect.h }} onClick={() => take(p.rect, p.title)} />
      ))}
    </div>
  );
}

/** The dark layer over the screen while he chooses what to capture. */
export const SnipOverlay = ({ store }: { store: PcStore }) => usePc((pc) => winOf(pc, 'snip')?.data.choosing) && <Overlay store={store} />;
