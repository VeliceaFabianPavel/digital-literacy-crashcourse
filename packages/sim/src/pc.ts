import type { Account } from './accounts.ts';
import { emptyFs, type Fs, type FsNode, type Sort } from './fs.ts';
import { emptyMailbox, type Compose, type Mailbox, type Person } from './mail.ts';
import type { Doc, Span } from './doc.ts';
import type { Book } from './sheet/book.ts';
import type { CopiedCells } from './sheet/edit.ts';
import { emptyWeb, type Tab, type WebState } from './web.ts';

export type AppId =
  | 'explorer' | 'notepad' | 'settings' | 'browser' | 'mail' | 'word' | 'sheet' | 'viewer' | 'meet' | 'chat'
  | 'assistant' | 'taskmgr' | 'snip' | 'security' | 'passwords';

export interface ExplorerData {
  folder: string;
  back: string[];
  forward: string[];
  selected: string[];
  anchor: string | null;
  sort: Sort;
  view: 'details' | 'large' | 'list';
  query: string;
  renaming: string | null;
}
export interface NotepadData { file: string | null; text: string; saved: string }
export interface SettingsData { page: string; back: string[] }
export interface BrowserData { tabs: Tab[]; active: string; panel: 'downloads' | 'history' | 'menu' | null; typed: string | null; next: number; full: boolean }
export interface MailData { folder: string; open: string | null; query: string; compose: Compose | null; writing: boolean; rules: boolean }
export interface WordData {
  file: string | null;
  doc: Doc;
  saved: Doc;
  undo: Doc[];
  redo: Doc[];
  sel: Span | null;
  tab: string;
  panel: 'comments' | 'versions' | 'editor' | 'nav' | null;
  zoom: number;
}
export interface SheetData {
  file: string | null;
  book: Book;
  saved: Book;
  undo: Book[];
  redo: Book[];
  sheet: number;
  cell: string;
  range: string;
  editing: { text: string; from: 'cell' | 'bar' } | null;
  tab: string;
  panel: string | null;
}
export interface ViewerData { file: string | null; zoom: number }
export interface MeetData { view: 'lobby' | 'call' | 'left'; picker: boolean }
export interface ChatData { channel: string; draft: string; picture: Snip | null }
export interface AssistantData { draft: string; attached: string | null }
export interface TaskmgrData { page: 'processes' | 'startup'; selected: string | null }
export interface SnipData { mode: 'rectangle' | 'window' | 'full'; image: Snip | null; choosing: boolean }
export interface SecurityData { page: 'home' | 'virus' | 'account' | 'firewall' | 'browser' }
export interface PasswordsData { open: string | null; adding: boolean }

/** A screenshot: its size, and the words in it with their place and size. */
export interface Snip { title: string; w: number; h: number; items: { x: number; y: number; size: number; text: string }[] }

export interface AppData {
  explorer: ExplorerData;
  notepad: NotepadData;
  settings: SettingsData;
  browser: BrowserData;
  mail: MailData;
  word: WordData;
  sheet: SheetData;
  viewer: ViewerData;
  meet: MeetData;
  chat: ChatData;
  assistant: AssistantData;
  taskmgr: TaskmgrData;
  snip: SnipData;
  security: SecurityData;
  passwords: PasswordsData;
}

export interface Rect { x: number; y: number; w: number; h: number }
export type Zone = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'third-left' | 'third-middle' | 'third-right' | 'two-thirds-left' | 'third-end';

export interface WinBase {
  id: string;
  title: string;
  rect: Rect;
  state: 'normal' | 'max' | 'min';
  zone: Zone | null;
  z: number;
  frozen: boolean;
}
export type WinOf<A extends AppId> = WinBase & { app: A; data: AppData[A] };
export type Win = { [A in AppId]: WinOf<A> }[AppId];

export type Menu =
  | { kind: 'file'; win: string | null; ids: string[]; x: number; y: number; more: boolean }
  | { kind: 'folder'; win: string | null; folder: string; x: number; y: number; more: boolean }
  | { kind: 'taskbar'; app: AppId; x: number; y: number }
  | { kind: 'usb'; x: number; y: number }
  /** The menu of the right mouse button on Start. */
  | { kind: 'quicklink'; x: number; y: number }
  | { kind: 'start'; app: AppId; x: number; y: number }
  | { kind: 'cells'; win: string; x: number; y: number }
  | { kind: 'text'; win: string; typo: { block: number; from: number; to: number; fix: string } | null; x: number; y: number };

export type Dialog =
  | { kind: 'clash'; ids: string[]; dest: string; cut: boolean; name: string }
  | { kind: 'extension'; id: string; name: string }
  | { kind: 'note'; title: string; text: string; icon: 'info' | 'warning' | 'error' }
  | { kind: 'confirm-delete'; ids: string[] | null }
  | { kind: 'save-as'; win: string; name: string; folder: string; type: 'same' | 'pdf'; replace: boolean; close?: boolean }
  | { kind: 'open'; win: string; folder: string; filter: string[]; pick: string | null; purpose: 'open' | 'attach' | 'ask' | 'insert' }
  | { kind: 'print'; win: string; printer: string; copies: number }
  | { kind: 'properties'; id: string }
  | { kind: 'extract'; id: string; name: string }
  | { kind: 'unsaved'; win: string }
  | { kind: 'hung'; win: string }
  | { kind: 'restart' }
  | { kind: 'send-check'; win: string; problem: 'attachment' | 'subject' }
  | { kind: 'share'; file: string; access: Access; scope: Scope; who: string; step: 'main' | 'settings' }
  | { kind: 'sort'; win: string; col: number; down: boolean }
  | { kind: 'table'; win: string; range: string }
  | { kind: 'passkey'; site: string }
  | { kind: 'run'; file: string };

export type Access = 'view' | 'edit';
export type Scope = 'anyone' | 'company' | 'people';
export interface Share { scope: Scope; access: Access; who: Person[]; link: boolean }

/** An older text of a document, kept each time it is saved. */
export interface Version { at: string; by: string; doc: Doc }

export interface Notice {
  id: string;
  app: string;
  title: string;
  text: string;
  at: string;
  /** Still on the screen as a banner. */
  banner: boolean;
}

export interface Printer {
  id: string;
  name: string;
  online: boolean;
  paper: boolean;
  jobs: { id: string; name: string; status: 'printing' | 'waiting' | 'error' }[];
}

export type UpdateState = 'current' | 'found' | 'downloading' | 'restart' | 'done';

export interface System {
  wifi: { on: boolean; network: string | null; known: string[]; networks: { name: string; secure: boolean; bars: number; works: boolean }[] };
  airplane: boolean;
  bluetooth: { on: boolean; adding: boolean; devices: { id: string; name: string; kind: 'mouse' | 'keyboard' | 'headset'; state: 'paired' | 'connected' | 'nearby' }[] };
  volume: number;
  muted: boolean;
  brightness: number;
  nightLight: boolean;
  dnd: boolean;
  energySaver: boolean;
  screenOff: string;
  textSize: number;
  scale: number;
  contrast: boolean;
  dark: boolean;
  pointer: number;
  printers: Printer[];
  defaultPrinter: string;
  manageDefault: boolean;
  printed: { name: string; printer: string }[];
  update: UpdateState;
  updates: string[];
  storage: { total: number; items: { id: string; name: string; gb: number; clean: boolean }[]; picked: string[] };
  startup: { id: string; name: string; on: boolean; impact: 'High' | 'Medium' | 'Low' }[];
  /** Programs that use the processor, for Task Manager. */
  load: { id: string; name: string; cpu: number; memory: number }[];
  privacy: Record<'camera' | 'microphone' | 'location', { on: boolean; apps: Record<string, boolean> }>;
  signIn: { pin: boolean; passkeys: string[]; requireSignIn: 'Never' | 'When PC wakes up from sleep' };
  extensions: boolean;
  installed: string[];
}

export interface VaultItem {
  id: string;
  site: string;
  name: string;
  user: string;
  password: string;
  /** He typed this password himself, so it is not kept here. */
  own?: boolean;
  passkey: boolean;
}

export interface PhoneMessage { id: string; from: string; text: string; at: string }
export interface Phone {
  messages: PhoneMessage[];
  /** "Are you trying to sign in?" */
  prompt: { service: string; place: string } | null;
  answered: { service: string; approved: boolean }[];
  /** The code that was sent last, until it is used. */
  code: string | null;
  sent: number;
}

export interface ChatLine { id: string; who: string; text: string; at: string; reaction?: string; picture?: Snip }
export interface Channel { id: string; name: string; people: string[]; lines: ChatLine[]; unread: boolean }

export interface Meeting {
  title: string;
  people: string[];
  mic: boolean;
  camera: boolean;
  hand: boolean;
  sharing: { kind: 'screen' } | { kind: 'window'; win: string; title: string } | null;
  shared: string[];
  lines: { who: string; text: string }[];
  joined: boolean;
  left: boolean;
}

export interface Turn { who: 'me' | 'assistant'; text: string; /** Name and id of a file that he attached. */ attached?: string; file?: string }

export interface Security {
  scanning: boolean;
  scanned: boolean;
  threat: { name: string; file: string; removed: boolean } | null;
}

export interface Shell {
  start: boolean;
  allApps: boolean;
  query: string;
  panel: 'quick' | 'wifi' | 'notices' | 'tray' | null;
  menu: Menu | null;
  /** Position in the Alt+Tab list while Alt is held. */
  switcher: number | null;
  snapFor: string | null;
  assist: { zone: Zone; besides: string } | null;
  locked: boolean;
  /** The words "Not part of this exercise", with what he clicked. */
  hint: string | null;
}

export type DeskItem = 'usb' | 'printer' | 'router' | 'phone';

export type Clipboard =
  | { kind: 'files'; ids: string[]; cut: boolean }
  | { kind: 'text'; text: string }
  | { kind: 'cells'; win: string; sheet: number; copied: CopiedCells; text: string }
  | { kind: 'snip'; snip: Snip };

export interface Pc {
  now: string;
  user: string;
  pinned: AppId[];
  apps: AppId[];
  fs: Fs;
  windows: Win[];
  nextWin: number;
  topZ: number;
  shell: Shell;
  /** The files on the desktop: what is selected and which name he is typing. */
  desktop: { selected: string[]; anchor: string | null; renaming: string | null };
  /** Things on the desk beside the PC that he can touch in this task. */
  desk: DeskItem[];
  dialog: Dialog | null;
  clipboard: Clipboard | null;
  notices: Notice[];
  system: System;
  /** `shelf` keeps what was on the stick when he pulled it out. */
  usb: { plugged: boolean; writing: string[]; ejected: boolean; shelf: Record<string, FsNode> };
  mail: Mailbox;
  web: WebState;
  shares: Record<string, Share>;
  versions: Record<string, Version[]>;
  vault: { items: VaultItem[]; nextId: number };
  phone: Phone;
  /** Accounts at the services of the practice web, by the owner of the address. */
  accounts: Record<string, Account>;
  chat: { channels: Channel[]; nextId: number };
  meeting: Meeting | null;
  assistant: { turns: Turn[] };
  security: Security;
  /** Things that happened and cannot be read from the rest of the state, such as "opened:fake.example". */
  facts: string[];
}

const emptyShell = (): Shell => ({
  start: false, allApps: false, query: '', panel: null, menu: null, switcher: null, snapFor: null, assist: null, locked: false, hint: null,
});

export const OFFICE_PRINTER = 'office';
export const PDF_PRINTER = 'pdf';

export function newPc(now: string, owner: Person, pinned: AppId[]): Pc {
  return {
    now,
    user: owner.name,
    pinned,
    apps: ['explorer', 'notepad', 'settings', 'browser', 'mail', 'word', 'sheet', 'viewer', 'meet', 'chat', 'assistant', 'taskmgr', 'snip', 'security', 'passwords'],
    fs: emptyFs(now),
    windows: [],
    nextWin: 1,
    topZ: 1,
    shell: emptyShell(),
    desktop: { selected: [], anchor: null, renaming: null },
    desk: [],
    dialog: null,
    clipboard: null,
    notices: [],
    system: {
      wifi: {
        on: true, network: 'Lumen-Office', known: ['Lumen-Office'],
        networks: [
          { name: 'Lumen-Office', secure: true, bars: 4, works: true },
          { name: 'Lumen-Guest', secure: true, bars: 3, works: true },
          { name: 'Canal Yard Free WiFi', secure: false, bars: 2, works: true },
        ],
      },
      airplane: false,
      bluetooth: { on: true, adding: false, devices: [
        { id: 'mouse', name: 'Office mouse', kind: 'mouse', state: 'connected' },
        { id: 'headset', name: 'Desk headset', kind: 'headset', state: 'nearby' },
      ] },
      volume: 40, muted: false, brightness: 70, nightLight: false, dnd: false, energySaver: false, screenOff: '5 minutes',
      textSize: 100, scale: 100, contrast: false, dark: false, pointer: 1,
      printers: [
        { id: OFFICE_PRINTER, name: 'Office printer', online: true, paper: true, jobs: [] },
        { id: PDF_PRINTER, name: 'Microsoft Print to PDF', online: true, paper: true, jobs: [] },
      ],
      defaultPrinter: OFFICE_PRINTER, manageDefault: true, printed: [],
      update: 'current', updates: [],
      storage: { total: 237, picked: [], items: [
        { id: 'apps', name: 'Installed apps', gb: 48.2, clean: false },
        { id: 'documents', name: 'Documents', gb: 6.1, clean: false },
        { id: 'pictures', name: 'Pictures', gb: 11.4, clean: false },
        { id: 'temp', name: 'Temporary files', gb: 3.7, clean: true },
        { id: 'bin', name: 'Recycle Bin', gb: 1.2, clean: true },
      ] },
      startup: [
        { id: 'chat', name: 'Team chat', on: true, impact: 'Medium' },
        { id: 'music', name: 'Tunebox', on: true, impact: 'High' },
        { id: 'deals', name: 'Deal Finder Helper', on: true, impact: 'High' },
        { id: 'security', name: 'Windows Security notification icon', on: true, impact: 'Low' },
      ],
      load: [],
      privacy: {
        camera: { on: true, apps: { Meetings: true, 'Deal Finder': false } },
        microphone: { on: true, apps: { Meetings: true, 'Deal Finder': true } },
        location: { on: true, apps: { Maps: true, 'Deal Finder': true } },
      },
      signIn: { pin: true, passkeys: [], requireSignIn: 'When PC wakes up from sleep' },
      extensions: false,
      installed: ['Browser', 'Calculator', 'Deal Finder', 'Mail', 'Maps', 'Meetings', 'Notepad', 'Snipping Tool', 'Spreadsheet', 'Team chat', 'Tunebox', 'Word processor'],
    },
    usb: { plugged: false, writing: [], ejected: false, shelf: {} },
    mail: emptyMailbox(owner),
    web: emptyWeb(),
    shares: {},
    versions: {},
    vault: { items: [], nextId: 1 },
    phone: { messages: [], prompt: null, answered: [], code: null, sent: 0 },
    accounts: {},
    chat: { channels: [], nextId: 1 },
    meeting: null,
    assistant: { turns: [] },
    security: { scanning: false, scanned: false, threat: null },
    facts: [],
  };
}

export const note = (pc: Pc, fact: string): void => {
  if (!pc.facts.includes(fact)) pc.facts.push(fact);
};

export const online = (pc: Pc): boolean => {
  const { wifi, airplane } = pc.system;
  return !airplane && wifi.on && wifi.network !== null && wifi.networks.some((n) => n.name === wifi.network && n.works);
};

export function notify(pc: Pc, app: string, title: string, text: string): void {
  const id = `notice${pc.notices.length + 1}`;
  pc.notices.push({ id, app, title, text, at: pc.now, banner: !pc.system.dnd });
}

export function addMinutes(iso: string, minutes: number): string {
  const date = new Date(`${iso}Z`);
  date.setUTCMinutes(date.getUTCMinutes() + minutes);
  return date.toISOString().slice(0, 19);
}
