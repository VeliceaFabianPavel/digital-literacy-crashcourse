import { checkMessage, domainOf, patchMessage, reportPhishing, send, startMessage, type Attachment, type Compose, type Message, type SendProblem } from './mail.ts';
import { note, online, type Pc } from './pc.ts';
import { download } from './saving.ts';
import { openNode, winOf } from './windows.ts';

export const messageOf = (pc: Pc, id: string | null): Message | undefined => pc.mail.messages.find((m) => m.id === id);

export function openMessage(pc: Pc, id: string): void {
  const data = winOf(pc, 'mail')?.data;
  if (!data) return;
  Object.assign(data, { open: id, writing: false });
  patchMessage(pc.mail, id, { read: true });
}

export function write(pc: Pc, mode: Compose['mode'], source?: string): void {
  const data = winOf(pc, 'mail')?.data;
  if (data) Object.assign(data, { compose: startMessage(pc.mail, mode, messageOf(pc, source ?? null)), writing: true });
}

export function sendNow(pc: Pc): void {
  const data = winOf(pc, 'mail')?.data;
  if (!data?.compose) return;
  send(pc.mail, data.compose, pc.now);
  Object.assign(data, { compose: null, writing: false });
  pc.dialog = null;
}

/** The Send button. It stops when nobody is chosen, when an address is broken, or when something seems to be forgotten. */
export function trySend(pc: Pc): SendProblem | null {
  const w = winOf(pc, 'mail');
  if (!w?.data.compose) return null;
  const problem = online(pc) ? checkMessage(pc.mail, w.data.compose) : { kind: 'offline' as const };
  if (problem?.kind === 'attachment' || problem?.kind === 'subject') pc.dialog = { kind: 'send-check', win: w.id, problem: problem.kind };
  else if (!problem) sendNow(pc);
  return problem;
}

/** Moves a message away and shows the empty reading pane, as after Delete or Archive. */
export function putAway(pc: Pc, id: string, folder: string): void {
  patchMessage(pc.mail, id, { folder });
  const data = winOf(pc, 'mail')?.data;
  if (data?.open === id) data.open = null;
}

export function reportMessage(pc: Pc, id: string, as: 'phishing' | 'junk'): void {
  const message = messageOf(pc, id);
  if (!message) return;
  if (as === 'phishing') reportPhishing(pc.mail, id);
  else {
    patchMessage(pc.mail, id, { folder: 'junk' });
    pc.mail.blocked.push(message.from.address);
  }
  const data = winOf(pc, 'mail')?.data;
  if (data?.open === id) data.open = null;
}

export function saveAttachment(pc: Pc, message: Message, file: Attachment, open: boolean, screen: { w: number; h: number }): void {
  const node = download(pc, file.name, file.content, domainOf(message.from.address));
  note(pc, `saved-attachment:${file.name}`);
  if (open) openNode(pc, node, screen);
}
