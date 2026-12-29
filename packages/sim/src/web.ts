import type { FileContent } from './fs.ts';

export type WebAction =
  | { kind: 'go'; url: string }
  | { kind: 'download'; name: string; file: string }
  | { kind: 'fact'; fact: string; say?: string };

export type Permission = 'notifications' | 'location' | 'camera' | 'microphone';

export interface Field {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'code' | 'choice' | 'long' | 'check' | 'card';
  options?: string[];
  required?: boolean;
  hint?: string;
}

export type WebBlock =
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'small'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'links'; items: { text: string; url: string; note?: string }[] }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'picture'; image: string; alt: string; note?: string }
  | { kind: 'pictures'; items: { id: string; image: string; alt: string; licence: string; by: string; file: string }[] }
  | { kind: 'button'; text: string; action: WebAction; quiet?: boolean }
  | { kind: 'form'; id: string; fields: Field[]; submit: string; next: string }
  | { kind: 'signin'; site: string; service: string; fake: boolean; next: string }
  /** The page of an account: password, second step, passkeys and devices. It asks for the sign-in first. */
  | { kind: 'account'; site: string; service: string }
  | { kind: 'signup'; site: string; service: string; next: string }
  | { kind: 'alarm'; title: string; lines: string[]; phone: string };

export type SiteStyle = 'plain' | 'shop' | 'news' | 'public' | 'blog' | 'forum' | 'reference' | 'service' | 'junk';

export interface WebPage {
  url: string;
  title: string;
  site: string;
  style: SiteStyle;
  /** Shown on the page. Leave it out when the page hides its age. */
  date?: string;
  author?: string;
  blocks: WebBlock[];
  /** Words the search engine knows the page by. No words: the page is not in the search results. */
  words?: string;
  snippet?: string;
  advert?: boolean;
  cookies?: boolean;
  asks?: Permission;
}

export interface Tab {
  id: string;
  url: string;
  back: string[];
  forward: string[];
  private: boolean;
}

export interface Download {
  name: string;
  from: string;
  at: string;
  file?: string;
  blocked: boolean;
}

export interface WebState {
  bookmarks: { title: string; url: string }[];
  history: { title: string; url: string; at: string }[];
  downloads: Download[];
  cookies: Record<string, 'all' | 'necessary'>;
  permissions: Record<string, { permission: Permission; allowed: boolean }>;
  /** What he typed into forms, except passwords, codes and card numbers. */
  forms: Record<string, Record<string, string>>;
  sent: { url: string; form: string; values: Record<string, string> }[];
  signedIn: string[];
}

export const emptyWeb = (): WebState => ({
  bookmarks: [], history: [], downloads: [], cookies: {}, permissions: {}, forms: {}, sent: [], signedIn: [],
});

export const HOME = 'start.example';

export interface Address {
  secure: boolean;
  host: string;
  path: string;
}

export function readAddress(url: string): Address {
  const m = /^(https?:\/\/)?([^/?#]+)(.*)$/i.exec(url.trim());
  return { secure: m?.[1]?.toLowerCase() !== 'http://', host: (m?.[2] ?? '').toLowerCase(), path: m?.[3] ?? '' };
}

/** The part of an address that shows who owns the site: the last two names before the first single slash. */
export const owner = (url: string): string => readAddress(url).host.split('.').slice(-2).join('.');

export const looksLikeAddress = (text: string): boolean => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(text.trim());

export const cleanUrl = (url: string): string => {
  const { host, path } = readAddress(url);
  return `${host}${path === '/' ? '' : path}`;
};

export interface Hit {
  page: WebPage;
  score: number;
}

/** Ranks pages by how many of the words they match. "quotes" must match exactly, -word leaves pages out, site:name limits the site. */
export function searchWeb(pages: WebPage[], query: string): Hit[] {
  const exact = [...query.matchAll(/"([^"]+)"/g)].map((m) => (m[1] ?? '').toLowerCase());
  const rest = query.replace(/"[^"]+"/g, ' ').toLowerCase().split(/\s+/).filter(Boolean);
  const without = rest.filter((w) => w.startsWith('-') && w.length > 1).map((w) => w.slice(1));
  const sites = rest.filter((w) => w.startsWith('site:')).map((w) => w.slice(5));
  const common = new Set(['the', 'a', 'an', 'of', 'in', 'to', 'for', 'is', 'are', 'on', 'and', 'or', 'do', 'does', 'i', 'my', 'how', 'what', 'can', 'it', 'be', 'at']);
  const words = rest.filter((w) => !w.startsWith('-') && !w.startsWith('site:') && !common.has(w)).map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ''));
  return pages
    .filter((p) => p.words)
    .flatMap((page) => {
      const text = `${page.title} ${page.words} ${page.snippet ?? ''}`.toLowerCase();
      if (exact.some((e) => !text.includes(e)) || without.some((w) => text.includes(w))) return [];
      if (sites.length && !sites.some((s) => page.url.includes(s))) return [];
      const stems = words.filter(Boolean).map((w) => w.replace(/(es|s)$/, ''));
      const hits = stems.filter((w) => text.includes(w)).length + exact.length * 2;
      const enough = stems.length === 0 ? exact.length > 0 || sites.length > 0 : hits >= Math.max(1, Math.ceil(stems.length / 2));
      if (!enough) return [];
      return [{ page, score: hits * 10 + stems.filter((w) => page.title.toLowerCase().includes(w)).length }];
    })
    .sort((a, b) => b.score - a.score || a.page.url.localeCompare(b.page.url));
}

export type FileShelf = Record<string, FileContent>;
