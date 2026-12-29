import { note, online, type Channel, type Pc, type Snip, type Win } from './pc.ts';
import { titleOf, winOf } from './windows.ts';

/* Team chat and video meetings */

export const ME_IN_CHAT = 'You';

export const channelOf = (pc: Pc, id: string): Channel | undefined => pc.chat.channels.find((c) => c.id === id);

export function openChannel(pc: Pc, id: string): void {
  const channel = channelOf(pc, id);
  const data = winOf(pc, 'chat')?.data;
  if (!channel || !data) return;
  channel.unread = false;
  Object.assign(data, { channel: id, draft: '', picture: null });
}

export function say(pc: Pc, channelId: string, text: string, who = ME_IN_CHAT, picture: Snip | null = null): boolean {
  const channel = channelOf(pc, channelId);
  if (!channel || (!text.trim() && !picture)) return false;
  if (who === ME_IN_CHAT && !online(pc)) return false;
  channel.lines.push({ id: `c${pc.chat.nextId}`, who, text: text.trim(), at: pc.now, ...(picture && { picture }) });
  pc.chat.nextId += 1;
  return true;
}

export function react(pc: Pc, channelId: string, line: string): void {
  const found = channelOf(pc, channelId)?.lines.find((l) => l.id === line);
  if (!found) return;
  if (found.reaction) delete found.reaction;
  else found.reaction = 'Like';
}

/** What he wrote into a channel or a private chat, by its name. */
export const saidIn = (pc: Pc, name: string): string[] =>
  pc.chat.channels.find((c) => c.name === name)?.lines.filter((l) => l.who === ME_IN_CHAT).map((l) => l.text) ?? [];

export function joinMeeting(pc: Pc): void {
  const data = winOf(pc, 'meet')?.data;
  if (!pc.meeting || !data) return;
  Object.assign(pc.meeting, { joined: true, left: false });
  data.view = 'call';
}

export function leaveMeeting(pc: Pc): void {
  const data = winOf(pc, 'meet')?.data;
  if (!pc.meeting || !data) return;
  Object.assign(pc.meeting, { left: true, sharing: null });
  Object.assign(data, { view: 'left', picker: false });
}

export const shareableWindows = (pc: Pc): Win[] => pc.windows.filter((w) => w.app !== 'meet' && w.state !== 'min');

export function presentWindow(pc: Pc, id: string | null): void {
  const data = winOf(pc, 'meet')?.data;
  if (!pc.meeting || !data) return;
  const w = pc.windows.find((x) => x.id === id);
  const title = w ? titleOf(pc, w) : 'Entire screen';
  pc.meeting.sharing = w ? { kind: 'window', win: w.id, title } : { kind: 'screen' };
  pc.meeting.shared.push(title);
  if (!w) note(pc, 'shared-whole-screen');
  data.picker = false;
}

export function writeInMeeting(pc: Pc, text: string): void {
  if (pc.meeting && text.trim()) pc.meeting.lines.push({ who: ME_IN_CHAT, text: text.trim() });
}
