import type { AppId, Pc } from './pc.ts';
import { APP_NAMES } from './windows.ts';
import { search, type FsNode } from './fs.ts';

export interface SettingsPage {
  id: string;
  name: string;
  parent: string | null;
  /** Words that the search box in Start and in Settings knows the page by. */
  words: string;
}

const page = (id: string, name: string, parent: string | null, words = ''): SettingsPage => ({ id, name, parent, words });

export const SETTINGS_PAGES: SettingsPage[] = [
  page('home', 'Home', null),
  page('system', 'System', null, 'pc about'),
  page('display', 'Display', 'system', 'screen brightness night light scale size bigger resolution monitor'),
  page('sound', 'Sound', 'system', 'volume speaker microphone audio headset'),
  page('notifications', 'Notifications', 'system', 'do not disturb alerts banners focus'),
  page('power', 'Power & battery', 'system', 'sleep screen off energy saver recommendations'),
  page('storage', 'Storage', 'system', 'disk space full clean temporary files cleanup'),
  page('bluetooth', 'Bluetooth & devices', null, 'pair mouse keyboard headset add device'),
  page('devices', 'Devices', 'bluetooth', 'bluetooth pair connect'),
  page('printers', 'Printers & scanners', 'bluetooth', 'print queue default printer'),
  page('network', 'Network & internet', null, 'wifi connection online airplane mode'),
  page('wifi', 'Wi-Fi', 'network', 'wireless internet network password'),
  page('personalization', 'Personalization', null, 'background colours theme dark light'),
  page('apps', 'Apps', null, 'programs'),
  page('installed', 'Installed apps', 'apps', 'uninstall remove programs'),
  page('startup', 'Startup', 'apps', 'start with windows slow sign in'),
  page('accounts', 'Accounts', null, 'user'),
  page('signin', 'Sign-in options', 'accounts', 'password pin passkey fingerprint face lock windows hello'),
  page('time', 'Time & language', null, 'date clock region keyboard'),
  page('accessibility', 'Accessibility', null, 'ease of access'),
  page('textsize', 'Text size', 'accessibility', 'bigger text letters font read'),
  page('contrast', 'Contrast themes', 'accessibility', 'high contrast colours'),
  page('pointer', 'Mouse pointer and touch', 'accessibility', 'cursor bigger mouse'),
  page('privacy', 'Privacy & security', null, 'permissions'),
  page('camera', 'Camera', 'privacy', 'webcam permission app access'),
  page('microphone', 'Microphone', 'privacy', 'mic permission app access'),
  page('location', 'Location', 'privacy', 'where permission app access'),
  page('update', 'Windows Update', null, 'updates restart version check'),
];

export const settingsPage = (id: string): SettingsPage => SETTINGS_PAGES.find((p) => p.id === id) ?? (SETTINGS_PAGES[0] as SettingsPage);

export type StartHit =
  | { kind: 'app'; app: AppId; name: string }
  | { kind: 'setting'; page: string; name: string }
  | { kind: 'file'; node: FsNode; name: string };

const APP_WORDS: Record<AppId, string> = {
  explorer: 'files folders documents', notepad: 'text notes', settings: 'control panel options', browser: 'internet web',
  mail: 'email messages', word: 'letter document text', sheet: 'table excel numbers', viewer: 'pdf picture photo', meet: 'video call meeting',
  chat: 'messages team', assistant: 'ai chat', taskmgr: 'end task frozen processes slow', snip: 'screenshot screen picture capture',
  security: 'virus antivirus protection scan', passwords: 'password vault logins',
};

/** What Start shows while he types: apps first, then settings, then files. */
export function searchStart(pc: Pc, query: string): StartHit[] {
  const text = query.trim().toLowerCase();
  if (!text) return [];
  const words = text.split(/\s+/);
  const has = (where: string) => words.every((w) => where.toLowerCase().includes(w));
  const rank = (name: string) => (name.toLowerCase().startsWith(text) ? 0 : has(name) ? 1 : 2);
  const apps = (Object.keys(APP_NAMES) as AppId[])
    .filter((app) => has(`${APP_NAMES[app]} ${APP_WORDS[app]}`))
    .map((app): StartHit => ({ kind: 'app', app, name: APP_NAMES[app] }));
  const settings = SETTINGS_PAGES.filter((p) => p.id !== 'home' && has(`${p.name} ${p.words}`)).map((p): StartHit => ({ kind: 'setting', page: p.id, name: p.name }));
  const files = search(pc.fs, 'c', text).filter((n) => has(n.name)).slice(0, 5).map((node): StartHit => ({ kind: 'file', node, name: node.name }));
  return [...apps, ...settings, ...files].sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 8);
}
