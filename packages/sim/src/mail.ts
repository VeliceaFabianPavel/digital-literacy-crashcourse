import type { FileContent } from './fs.ts';

export interface Person {
  name: string;
  address: string;
}

export interface Attachment {
  name: string;
  size: number;
  content: FileContent;
}

/** One paragraph of a message. A link shows `text` and leads to `href`, which may be something else. */
export type MailPart = string | { text: string; href: string; button?: boolean };

export type MailFolder = 'inbox' | 'archive' | 'sent' | 'drafts' | 'deleted' | 'junk' | (string & {});

export interface Message {
  id: string;
  folder: MailFolder;
  from: Person;
  to: Person[];
  cc: Person[];
  bcc: Person[];
  subject: string;
  body: MailPart[];
  at: string;
  read: boolean;
  flagged: boolean;
  attachments: Attachment[];
  answers?: string;
}

export interface Compose {
  mode: 'new' | 'reply' | 'reply-all' | 'forward';
  source?: string;
  to: string;
  cc: string;
  bcc: string;
  showCc: boolean;
  showBcc: boolean;
  subject: string;
  body: string;
  attachments: Attachment[];
}

export interface MailRule {
  id: string;
  field: 'subject' | 'from';
  contains: string;
  action: 'move' | 'flag' | 'delete';
  folder?: string;
}

export interface Mailbox {
  owner: Person;
  signature: string;
  messages: Message[];
  folders: string[];
  contacts: Person[];
  rules: MailRule[];
  reported: string[];
  blocked: string[];
  nextId: number;
}

export const FIXED_FOLDERS: { id: string; name: string }[] = [
  { id: 'inbox', name: 'Inbox' },
  { id: 'drafts', name: 'Drafts' },
  { id: 'sent', name: 'Sent Items' },
  { id: 'deleted', name: 'Deleted Items' },
  { id: 'junk', name: 'Junk Email' },
  { id: 'archive', name: 'Archive' },
];

export const emptyMailbox = (owner: Person): Mailbox => ({
  owner, signature: '', messages: [], folders: [], contacts: [], rules: [], reported: [], blocked: [], nextId: 1,
});

export const partText = (part: MailPart): string => (typeof part === 'string' ? part : part.text);
export const bodyText = (m: Pick<Message, 'body'>): string => m.body.map(partText).join('\n');

export const domainOf = (address: string): string => address.split('@')[1]?.toLowerCase() ?? '';

export function inFolder(box: Mailbox, folder: string): Message[] {
  return box.messages.filter((m) => m.folder === folder).sort((a, b) => b.at.localeCompare(a.at));
}

export function searchMail(box: Mailbox, query: string): Message[] {
  const terms = query.toLowerCase().match(/\w+:"[^"]+"|\w+:\S+|"[^"]+"|\S+/g) ?? [];
  const match = (m: Message, term: string): boolean => {
    const field = /^(from|to|subject|hasattachments?):(.+)$/.exec(term);
    const people = (list: Person[]) => list.map((p) => `${p.name} ${p.address}`).join(' ').toLowerCase();
    const text = (field?.[2] ?? term).replaceAll('"', '');
    if (field?.[1] === 'from') return people([m.from]).includes(text);
    if (field?.[1] === 'to') return people([...m.to, ...m.cc]).includes(text);
    if (field?.[1] === 'subject') return m.subject.toLowerCase().includes(text);
    if (field) return m.attachments.length > 0 === (text === 'yes' || text === 'true');
    const all = [people([m.from, ...m.to, ...m.cc]), m.subject, bodyText(m), ...m.attachments.map((a) => a.name)].join(' ').toLowerCase();
    return all.includes(text);
  };
  return box.messages
    .filter((m) => m.folder !== 'junk' && m.folder !== 'deleted' && terms.length > 0 && terms.every((t) => match(m, t)))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** Splits "Priya Nair; tomas@..." into people. Unknown names and broken addresses come back as problems. */
export function readRecipients(box: Mailbox, text: string): { people: Person[]; problems: string[] } {
  const people: Person[] = [];
  const problems: string[] = [];
  for (const raw of text.split(/[;,]/).map((t) => t.trim()).filter(Boolean)) {
    const address = /<([^>]+)>/.exec(raw)?.[1] ?? raw;
    const known = box.contacts.find((p) => p.address.toLowerCase() === address.toLowerCase() || p.name.toLowerCase() === raw.toLowerCase());
    if (known) people.push(known);
    else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) people.push({ name: address, address });
    else problems.push(raw);
  }
  return { people, problems };
}

const listOf = (people: Person[]) => people.map((p) => p.address).join('; ');
const prefixed = (prefix: string, subject: string) => (subject.toLowerCase().startsWith(prefix.toLowerCase()) ? subject : `${prefix} ${subject}`);

export function startMessage(box: Mailbox, mode: Compose['mode'], source?: Message): Compose {
  const base: Compose = { mode, to: '', cc: '', bcc: '', showCc: false, showBcc: false, subject: '', body: '', attachments: [] };
  if (!source) return base;
  const others = [...source.to, ...source.cc].filter((p) => p.address !== box.owner.address && p.address !== source.from.address);
  if (mode === 'forward') return { ...base, source: source.id, subject: prefixed('Fw:', source.subject), attachments: source.attachments };
  const cc = mode === 'reply-all' ? listOf(others) : '';
  return { ...base, source: source.id, to: source.from.address, cc, showCc: cc !== '', subject: prefixed('Re:', source.subject) };
}

export type SendProblem = { kind: 'nobody' } | { kind: 'address'; text: string } | { kind: 'attachment' } | { kind: 'subject' } | { kind: 'offline' };

const MENTIONS_FILE = /\b(attach(ed|ment|ing)?|enclosed)\b/i;

/** The same checks a real mail program makes before it sends. */
export function checkMessage(box: Mailbox, c: Compose): SendProblem | null {
  const all = readRecipients(box, [c.to, c.cc, c.bcc].join(';'));
  if (all.problems[0]) return { kind: 'address', text: all.problems[0] };
  if (!all.people.length) return { kind: 'nobody' };
  if (MENTIONS_FILE.test(c.body) && !c.attachments.length) return { kind: 'attachment' };
  if (!c.subject.trim()) return { kind: 'subject' };
  return null;
}

export function send(box: Mailbox, c: Compose, at: string): Message {
  const message: Message = {
    id: `sent${box.nextId}`,
    folder: 'sent',
    from: box.owner,
    to: readRecipients(box, c.to).people,
    cc: readRecipients(box, c.cc).people,
    bcc: readRecipients(box, c.bcc).people,
    subject: c.subject.trim(),
    body: c.body.split('\n'),
    at,
    read: true,
    flagged: false,
    attachments: c.attachments,
    ...(c.source && { answers: c.source }),
  };
  box.nextId += 1;
  box.messages.push(message);
  return message;
}

export function deliver(box: Mailbox, message: Omit<Message, 'cc' | 'bcc' | 'read' | 'flagged' | 'attachments' | 'to' | 'folder'> & Partial<Message>): void {
  const full: Message = { folder: 'inbox', to: [box.owner], cc: [], bcc: [], read: false, flagged: false, attachments: [], ...message };
  box.messages = box.messages.filter((m) => m.id !== full.id);
  box.messages.push(full);
  applyRules(box, [full.id]);
}

export function patchMessage(box: Mailbox, id: string, change: Partial<Message>): void {
  box.messages = box.messages.map((m) => (m.id === id ? { ...m, ...change } : m));
}

export function matchesRule(m: Message, rule: MailRule): boolean {
  const text = rule.field === 'subject' ? m.subject : `${m.from.name} ${m.from.address}`;
  return rule.contains.trim() !== '' && text.toLowerCase().includes(rule.contains.trim().toLowerCase());
}

export function applyRules(box: Mailbox, ids?: string[]): void {
  box.messages = box.messages.map((m) => {
    if (m.folder !== 'inbox' || (ids && !ids.includes(m.id))) return m;
    const rule = box.rules.find((r) => matchesRule(m, r));
    if (!rule) return m;
    if (rule.action === 'flag') return { ...m, flagged: true };
    return { ...m, folder: rule.action === 'delete' ? 'deleted' : (rule.folder ?? m.folder) };
  });
}

export function reportPhishing(box: Mailbox, id: string): void {
  box.reported.push(id);
  patchMessage(box, id, { folder: 'deleted', read: true });
}

export const folderName = (id: string): string => FIXED_FOLDERS.find((f) => f.id === id)?.name ?? id;

export const suggest = (box: Mailbox, text: string): Person[] => {
  const typed = text.split(/[;,]/).at(-1)?.trim().toLowerCase() ?? '';
  if (!typed) return [];
  return box.contacts.filter((p) => (p.name.toLowerCase().split(' ').some((w) => w.startsWith(typed)) || p.name.toLowerCase().startsWith(typed)) && p.address !== typed).slice(0, 5);
};

/** Puts a chosen person in the place of the last thing he typed. */
export const acceptPerson = (text: string, person: Person): string =>
  [...text.split(/[;,]/).slice(0, -1).map((t) => t.trim()).filter(Boolean), person.address].map((t) => `${t}; `).join('');
