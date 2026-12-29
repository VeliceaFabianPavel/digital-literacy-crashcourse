import {
  Add16Regular, ArrowClockwise16Regular, ArrowDownload16Regular, ArrowLeft16Regular, ArrowRight16Regular, Dismiss12Regular, EyeOff16Regular, Globe16Regular, History16Regular, Home16Regular, LockClosed16Regular,
  MoreHorizontal16Regular, Search16Regular, Star16Filled, Star16Regular, Warning16Regular,
} from '@fluentui/react-icons';
import { PAGES } from '@lumen/content/web';
import {
  activeTab, answerPermission, closeTab, findPage, fromAddressBar, HOME, isBookmarked, navigate, newTab, online, openNode, queryOf, readAddress, requestClose, step, toggleBookmark, type BrowserData, type Permission, type WebPage,
} from '@lumen/sim';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { usePc, usePcStore, useNotPart, useWinAct, useWinKeys } from '../store.ts';
import { Button, Drop } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './browser.module.css';
import { PageView } from './browser/PageView.tsx';
import { Results, StartPage } from './browser/Results.tsx';

const ASKS: Record<Permission, string> = { notifications: 'Show notifications', location: 'Know your location', camera: 'Use your camera', microphone: 'Use your microphone' };

const titleFor = (url: string, page: WebPage | undefined): string => {
  const query = queryOf(url);
  if (query !== null) return `${query} - Search`;
  if (url === HOME) return 'New tab';
  return page?.title ?? readAddress(url).host;
};

function Problem({ title, text, code }: { title: string; text: string; code: string }) {
  return <div className={css.problem}><Globe16Regular className={css.big} /><h2>{title}</h2><p>{text}</p><small>{code}</small></div>;
}

/** The real address of a link under the pointer. It has its own state, so that the page is not drawn again with every move. */
function LinkPreview({ of }: { of: RefObject<HTMLElement | null> }) {
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    const el = of.current;
    const show = (e: Event) => setAddress((e.target as HTMLElement).closest<HTMLElement>('[data-url]')?.dataset.url ?? null);
    const hide = () => setAddress(null);
    el?.addEventListener('pointerover', show);
    el?.addEventListener('focusin', show);
    el?.addEventListener('pointerleave', hide);
    return () => {
      el?.removeEventListener('pointerover', show);
      el?.removeEventListener('focusin', show);
      el?.removeEventListener('pointerleave', hide);
    };
  }, [of]);
  return address && <div className={css.status}>{address}</div>;
}

export default function Browser({ id }: { id: string }) {
  const store = usePcStore();
  const change = useWinAct(id, 'browser');
  const notPart = useNotPart();
  const data = usePc((pc) => pc.windows.find((w) => w.id === id)?.data) as BrowserData | undefined;
  const web = usePc((pc) => pc.web);
  const connected = usePc(online);
  const address = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(0);
  const tab = data && activeTab(data);
  const url = tab?.url ?? HOME;
  const scroller = useRef<HTMLDivElement>(null);
  const go = (to: string) => change((d, pc) => navigate(pc, d, to));
  const open = (to: string) => change((d, pc) => newTab(pc, d, to, { hidden: true }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new address starts at the top of the page
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [url, tab?.id, loading]);

  useWinKeys(id, (e) => {
    const key = e.key.toLowerCase();
    if (e.ctrlKey && key === 't') change((d, pc) => newTab(pc, d));
    else if (e.ctrlKey && e.shiftKey && key === 'n') change((d, pc) => newTab(pc, d, HOME, { private: true }));
    else if (e.ctrlKey && key === 'w') shut(tab?.id ?? '');
    else if ((e.ctrlKey && key === 'l') || (e.altKey && key === 'd')) address.current?.select();
    else if (e.ctrlKey && key === 'd') change((_, pc) => toggleBookmark(pc, url, titleFor(url, page)));
    else if (e.ctrlKey && key === 'tab') change((d) => { const at = d.tabs.findIndex((t) => t.id === d.active); d.active = d.tabs[(at + (e.shiftKey ? -1 : 1) + d.tabs.length) % d.tabs.length]?.id ?? d.active; });
    else if (e.altKey && key === 'arrowleft') change((d, pc) => step(pc, d, 'back'));
    else if (e.altKey && key === 'arrowright') change((d, pc) => step(pc, d, 'forward'));
    else if (key === 'f11' || (key === 'escape' && data?.full)) change((d) => { d.full = !d.full; });
    else if (key === 'f5' || (e.ctrlKey && key === 'r')) setLoading((n) => n + 1);
    else return false;
    return true;
  });

  if (!data || !tab) return null;
  const page = findPage(PAGES, url);
  const query = queryOf(url);
  const { host, secure } = readAddress(url);
  const inside = url === HOME || query !== null;
  const site = host.replace(/^www\./, '');
  const asks = page?.asks && !web.permissions[site] ? page.asks : null;
  const shut = (tabId: string) => store.update((pc) => {
    const w = pc.windows.find((x) => x.id === id);
    if (w?.app === 'browser' && !closeTab(w.data, tabId)) requestClose(pc, id);
  });
  const toggle = (panel: 'downloads' | 'history') => change((d) => { d.panel = d.panel === panel ? null : panel; });

  if (data.full && page) return <div ref={scroller} className={css.scroll} data-t="page"><PageView page={page} go={go} open={open} change={change} /></div>;
  return (
    <>
      <TitleBar id={id}>
        <div className={css.tabs} role="tablist" aria-label="Tabs">
          {data.tabs.map((t) => {
            const name = titleFor(t.url, findPage(PAGES, t.url));
            return (
              <div key={t.id} className={css.tab} data-on={t.id === data.active || undefined} data-private={t.private || undefined}>
                <button type="button" role="tab" aria-selected={t.id === data.active} data-t={`tab:${readAddress(t.url).host}`} title={name} onClick={() => change((d) => Object.assign(d, { active: t.id, typed: null, panel: null }))} onAuxClick={(e) => { if (e.button === 1) shut(t.id); }}>
                  {t.private ? <EyeOff16Regular /> : <Globe16Regular />}<span>{name}</span>
                </button>
                <button type="button" className={css.x} aria-label={`Close tab ${name}`} data-t={`close-tab:${readAddress(t.url).host}`} onClick={() => shut(t.id)}><Dismiss12Regular /></button>
              </div>
            );
          })}
          <button type="button" className={css.plus} aria-label="New tab" title="New tab (Ctrl+T)" data-t="new-tab" onClick={() => change((d, pc) => newTab(pc, d))}><Add16Regular /></button>
        </div>
      </TitleBar>
      <div className={css.bar} data-private={tab.private || undefined}>
        <button type="button" aria-label="Back" title="Back (Alt+Left)" data-t="browser-back" disabled={!tab.back.length} onClick={() => change((d, pc) => step(pc, d, 'back'))}><ArrowLeft16Regular /></button>
        <button type="button" aria-label="Forward" title="Forward (Alt+Right)" data-t="browser-forward" disabled={!tab.forward.length} onClick={() => change((d, pc) => step(pc, d, 'forward'))}><ArrowRight16Regular /></button>
        <button type="button" aria-label="Refresh" title="Refresh (F5)" data-t="reload" onClick={() => setLoading((n) => n + 1)}><ArrowClockwise16Regular /></button>
        <button type="button" aria-label="Home" title="Home" data-t="home" onClick={() => go(HOME)}><Home16Regular /></button>
        <form className={css.address} onSubmit={(e) => { e.preventDefault(); const text = (data.typed ?? '').trim(); if (text) go(fromAddressBar(text)); }}>
          {inside ? <Search16Regular /> : secure ? (
            <button type="button" aria-label="View site information" title="The connection is encrypted. This does not say who owns the site." data-t="site-info" onClick={notPart('Site information')}><LockClosed16Regular /></button>
          ) : <span className={css.unsafe}><Warning16Regular /> Not secure</span>}
          <input ref={address} data-t="address-bar" aria-label="Address and search bar" placeholder="Search or enter web address" spellCheck={false} autoComplete="off" value={data.typed ?? (url === HOME ? '' : (query ?? url))} onChange={(e) => { const typed = e.target.value; change((d) => { d.typed = typed; }); }} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Escape') change((d) => { d.typed = null; }); }} />
          {!inside && page && <button type="button" aria-label={isBookmarked(store.get(), url) ? 'Edit this bookmark' : 'Bookmark this page'} title="Bookmark this page (Ctrl+D)" aria-pressed={web.bookmarks.some((b) => b.url === url)} data-t="bookmark" onClick={() => change((_, pc) => toggleBookmark(pc, url, titleFor(url, page)))}>{web.bookmarks.some((b) => b.url === url) ? <Star16Filled className={css.starred} /> : <Star16Regular />}</button>}
        </form>
        {tab.private && <span className={css.private}><EyeOff16Regular /> Private</span>}
        <button type="button" aria-label="Downloads" title="Downloads (Ctrl+J)" aria-expanded={data.panel === 'downloads'} data-t="downloads" onClick={() => toggle('downloads')}><ArrowDownload16Regular /></button>
        <Drop t="browser-menu" label="Settings and more" align="right" entries={[
          { label: 'New tab', icon: <Add16Regular />, keys: 'Ctrl+T', on: () => change((d, pc) => newTab(pc, d)) },
          { label: 'New private window', icon: <EyeOff16Regular />, keys: 'Ctrl+Shift+N', on: () => change((d, pc) => newTab(pc, d, HOME, { private: true })) },
          'line',
          { label: 'History', icon: <History16Regular />, keys: 'Ctrl+H', on: () => toggle('history') },
          { label: 'Downloads', icon: <ArrowDownload16Regular />, keys: 'Ctrl+J', on: () => toggle('downloads') },
          'line',
          { label: 'Clear cookies and site data', on: () => change((_, pc) => { Object.assign(pc.web, { cookies: {}, permissions: {}, signedIn: [], history: [] }); }) },
          { label: 'Print', keys: 'Ctrl+P', on: notPart('Printing web pages') },
          { label: 'Settings', on: notPart('Browser settings') },
        ]}><MoreHorizontal16Regular /></Drop>
      </div>
      {web.bookmarks.length > 0 && (
        <nav className={css.bookmarks} aria-label="Bookmarks">
          {web.bookmarks.map((b) => <button key={b.url} type="button" data-t={`saved:${readAddress(b.url).host}`} title={b.url} onClick={() => go(b.url)}><Star16Regular /> {b.title}</button>)}
        </nav>
      )}
      <div className={css.stage}>
        <div ref={scroller} className={css.scroll} data-t="page">
          {!connected && url !== HOME ? (
            <Problem title="You're not connected" text="And the web is not the same without you. Check the Wi-Fi in the corner of the screen, near the clock." code="ERR_INTERNET_DISCONNECTED" />
          ) : url === HOME ? <StartPage go={go} />
            : query !== null ? <Results key={query} query={query} go={go} open={open} />
              : page ? <PageView key={`${page.url}${loading}`} page={page} go={go} open={open} change={change} />
                : <Problem title={`Hmm, we can't reach this page`} text={`Check if there is a typo in ${host}.`} code="DNS_PROBE_FINISHED_NXDOMAIN" />}
        </div>
        {connected && page?.cookies && !web.cookies[site] && (
          <section className={css.cookies} aria-label="Cookies" data-dialog="">
            <p><b>{page.site} uses cookies</b><br />Some are necessary for the site to work. With the others, we and our 214 partners follow what you do on the web, to show you adverts.</p>
            <div>
              <Button t="cookies-all" accent onClick={() => change((_, pc) => { pc.web.cookies[site] = 'all'; })}>Accept all</Button>
              <button type="button" className={css.smallLink} data-t="cookies-necessary" onClick={() => change((_, pc) => { pc.web.cookies[site] = 'necessary'; })}>Only necessary cookies</button>
            </div>
          </section>
        )}
        {connected && asks && (
          <section className={css.permission} aria-label={`${site} asks for permission`}>
            <p><b>{site} wants to</b><br />{ASKS[asks]}</p>
            <div><Button t="allow" onClick={() => change((_, pc) => answerPermission(pc, site, asks, true))}>Allow</Button><Button t="block" onClick={() => change((_, pc) => answerPermission(pc, site, asks, false))}>Block</Button></div>
          </section>
        )}
        {data.panel === 'downloads' && (
          <section className={css.panel} aria-label="Downloads" data-flyout="">
            <h3>Downloads</h3>
            {web.downloads.length === 0 && <p>Files that you download appear here.</p>}
            {web.downloads.map((d, i) => (
              <button key={`${d.name}${i}`} type="button" data-t={`open-download:${d.name}`} disabled={d.blocked || !d.file} onClick={() => store.update((pc) => { const node = pc.fs.nodes[d.file ?? '']; if (node) openNode(pc, node, store.screen); })}>
                <b>{d.name}</b><small>{d.blocked ? 'Blocked: this file is not safe' : 'Open file'}</small>
              </button>
            ))}
          </section>
        )}
        {data.panel === 'history' && (
          <section className={css.panel} aria-label="History" data-flyout="">
            <h3>History</h3>
            {web.history.length === 0 && <p>Pages that you visit appear here. Private windows leave nothing.</p>}
            {web.history.slice(0, 30).map((h, i) => <button key={`${h.url}${i}`} type="button" data-t={`history:${readAddress(h.url).host}`} onClick={() => go(h.url)}><b>{titleFor(h.url, findPage(PAGES, h.url))}</b><small>{h.at.slice(11, 16)} {readAddress(h.url).host}</small></button>)}
          </section>
        )}
        <LinkPreview key={`${tab.id}${url}`} of={scroller} />
      </div>
    </>
  );
}
