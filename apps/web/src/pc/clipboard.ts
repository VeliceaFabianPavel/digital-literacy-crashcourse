import { contentSize, shotName, snipImage, winOf, type Pc, type Snip } from '@lumen/sim';
import type { PcStore } from './store.ts';

type Box = HTMLInputElement | HTMLTextAreaElement;
const isBox = (el: EventTarget | null): el is Box => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && /^(text|search|url|email|tel|)$/.test(el.type));

/** Writes into a box so that React hears about it. */
export function setBox(el: Box, value: string): void {
  const proto = el instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/** A screenshot can be pasted into an email and into a chat. */
function pasteSnip(pc: Pc, box: string | undefined, snip: Snip): void {
  const compose = winOf(pc, 'mail')?.data.compose;
  const chat = winOf(pc, 'chat')?.data;
  if (box === 'mail-body' && compose) {
    const content = snipImage(snip);
    compose.attachments = [...compose.attachments, { name: `${shotName(pc)}.png`, size: contentSize(content), content }];
  }
  if (box === 'chat-text' && chat) chat.picture = snip;
}

function replaceSelection(el: Box, text: string): void {
  // The command of the browser keeps Ctrl+Z working. It needs the real focus, which a demonstration does not have.
  if (document.activeElement === el && document.execCommand('insertText', false, text)) return;
  const start = el.selectionStart ?? el.value.length;
  setBox(el, el.value.slice(0, start) + text + el.value.slice(el.selectionEnd ?? start));
  el.setSelectionRange(start + text.length, start + text.length);
}

/** Copy, cut and paste in boxes. The practice PC has one clipboard for all its apps, apart from the clipboard of the real PC. */
export function boxKeys(event: KeyboardEvent, store: PcStore): boolean {
  const el = event.target;
  // The box under the active cell of a spreadsheet: there these keys work on cells.
  if (!isBox(el) || 'idle' in el.dataset || !event.ctrlKey || event.altKey || event.shiftKey) return false;
  const key = event.key.toLowerCase();
  if (key === 'a') el.select();
  else if (key === 'c' || key === 'x') {
    const text = el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0);
    if (!text) return true;
    store.update((pc) => { pc.clipboard = { kind: 'text', text }; });
    if (key === 'x') replaceSelection(el, '');
  } else if (key === 'v') {
    const { clipboard } = store.get();
    if (clipboard?.kind === 'text' || clipboard?.kind === 'cells') replaceSelection(el, clipboard.text);
    if (clipboard?.kind === 'snip') store.update((pc) => pasteSnip(pc, el.dataset.t, clipboard.snip));
  } else return false;
  return true;
}
