import { note, notify, online, type BrowserData, type Pc, type VaultItem } from './pc.ts';
import { cleanUrl, HOME, looksLikeAddress, readAddress, type Permission, type Tab, type WebPage } from './web.ts';

export const SEARCH = `${HOME}/search?q=`;

export const activeTab = (data: BrowserData): Tab => data.tabs.find((t) => t.id === data.active) ?? (data.tabs[0] as Tab);

export const searchUrl = (query: string): string => `${SEARCH}${encodeURIComponent(query.trim())}`;
export const queryOf = (url: string): string | null => (url.startsWith(SEARCH) ? decodeURIComponent(url.slice(SEARCH.length)) : null);

/** What he types in the address bar is an address or a search, as in every browser. */
export const fromAddressBar = (text: string): string => (looksLikeAddress(text) ? (readAddress(text).secure ? cleanUrl(text) : text.trim()) : searchUrl(text));

function visit(pc: Pc, data: BrowserData, tab: Tab, url: string): void {
  tab.url = url;
  data.typed = null;
  if (!online(pc)) return;
  if (!tab.private) pc.web.history.unshift({ title: url, url, at: pc.now });
  note(pc, `opened:${cleanUrl(url)}`);
}

export function navigate(pc: Pc, data: BrowserData, url: string): void {
  const tab = activeTab(data);
  if (url === tab.url) {
    data.typed = null;
    return;
  }
  tab.back.push(tab.url);
  tab.forward = [];
  visit(pc, data, tab, url);
}

export function step(pc: Pc, data: BrowserData, way: 'back' | 'forward'): void {
  const tab = activeTab(data);
  const url = tab[way].pop();
  if (url === undefined) return;
  tab[way === 'back' ? 'forward' : 'back'].push(tab.url);
  visit(pc, data, tab, url);
}

export function newTab(pc: Pc, data: BrowserData, url = HOME, options: { hidden?: boolean; private?: boolean } = {}): void {
  const tab: Tab = { id: `t${data.next}`, url: HOME, back: [], forward: [], private: options.private ?? activeTab(data)?.private ?? false };
  data.next += 1;
  data.tabs.splice(data.tabs.findIndex((t) => t.id === data.active) + 1, 0, tab);
  if (url !== HOME) visit(pc, data, tab, url);
  if (!options.hidden) Object.assign(data, { active: tab.id, typed: null, panel: null });
}

/** Closes a tab. Gives back false when it was the last one, because then the window closes too. */
export function closeTab(data: BrowserData, id: string): boolean {
  const at = data.tabs.findIndex((t) => t.id === id);
  if (data.tabs.length === 1) return false;
  data.tabs.splice(at, 1);
  if (data.active === id) data.active = (data.tabs[Math.min(at, data.tabs.length - 1)] as Tab).id;
  data.typed = null;
  return true;
}

export const isBookmarked = (pc: Pc, url: string): boolean => pc.web.bookmarks.some((b) => b.url === url);

export function toggleBookmark(pc: Pc, url: string, title: string): void {
  if (isBookmarked(pc, url)) pc.web.bookmarks = pc.web.bookmarks.filter((b) => b.url !== url);
  else pc.web.bookmarks.push({ url, title });
}

export const findPage = (pages: WebPage[], url: string): WebPage | undefined => {
  const wanted = cleanUrl(url).toLowerCase();
  return pages.find((p) => p.url === wanted);
};

export function answerPermission(pc: Pc, site: string, permission: Permission, allowed: boolean): void {
  pc.web.permissions[site] = { permission, allowed };
  if (allowed && permission === 'notifications') notify(pc, site, 'Your PC may be at risk', 'Click here to scan now. 3 threats found.');
}

const SECRET = /pass|code|pin|card|cvc/i;

/** Sends a form. Passwords, codes and card numbers are never kept, only the fact that he typed one. */
export function submitForm(pc: Pc, url: string, form: string, values: Record<string, string>): void {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(values)) {
    if (!SECRET.test(name)) kept[name] = value;
    else if (value) note(pc, `typed-secret:${readAddress(url).host}`);
  }
  pc.web.sent.push({ url, form, values: kept });
  delete pc.web.forms[form];
}

/** Compares a sign-in with the account in the password manager. Gives back what is wrong, or null. */
export function signInFrom(item: VaultItem | undefined, how: 'password' | 'passkey', user: string, password: string): string | null {
  if (!item) return 'There is no account with this name.';
  if (how === 'passkey') return item.passkey ? null : 'There is no passkey for this account.';
  return item.user.toLowerCase() === user.trim().toLowerCase() && (item.own || item.password === password) ? null : 'The user name or the password is not correct.';
}
