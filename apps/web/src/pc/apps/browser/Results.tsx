import { Search16Regular, Sparkle16Regular } from '@fluentui/react-icons';
import { answerFor, PAGES } from '@lumen/content/web';
import { findPage, readAddress, searchUrl, searchWeb, type WebPage } from '@lumen/sim';
import { useState } from 'react';
import css from '../browser.module.css';

const SHOWN = 10;

function SearchBox({ start, go, big }: { start: string; go: (url: string) => void; big?: boolean }) {
  const [text, setText] = useState(start);
  return (
    <form className={css.searchBox} data-big={big || undefined} onSubmit={(e) => { e.preventDefault(); if (text.trim()) go(searchUrl(text)); }}>
      <Search16Regular />
      <input data-t="search-box" aria-label="Search the web" value={text} spellCheck={false} autoComplete="off" onChange={(e) => setText(e.target.value)} />
    </form>
  );
}

export const StartPage = ({ go }: { go: (url: string) => void }) => (
  <div className={css.start}>
    <h1>Seek</h1>
    <SearchBox start="" go={go} big />
  </div>
);

const Hit = ({ page, go, open }: { page: WebPage; go: (url: string) => void; open: (url: string) => void }) => (
    <li className={css.hit}>
      <p className={css.host}>{page.advert && <b className={css.ad}>Sponsored</b>} {page.site} <span>{page.url}</span></p>
      <a href={`#${page.url}`} data-url={page.url} data-t={`hit:${page.title}`} onClick={(e) => { e.preventDefault(); if (e.ctrlKey) open(page.url); else go(page.url); }} onAuxClick={(e) => { e.preventDefault(); if (e.button === 1) open(page.url); }}>{page.title}</a>
      <p>{page.date && <span className={css.when}>{page.date}. </span>}{page.snippet}</p>
    </li>
);

/** The results page: adverts first, then an AI answer, then the normal results. As in real life, the best page is not always at the top. */
export function Results({ query, go, open }: { query: string; go: (url: string) => void; open: (url: string) => void }) {
  const hits = searchWeb(PAGES, query).map((h) => h.page);
  const adverts = hits.filter((p) => p.advert).slice(0, 3);
  const normal = hits.filter((p) => !p.advert).slice(0, SHOWN);
  const answer = answerFor(query);
  return (
    <div className={css.results}>
      <header><b>Seek</b><SearchBox start={query} go={go} /></header>
      <div className={css.list}>
        {adverts.length > 0 && <ul>{adverts.map((p) => <Hit key={p.url} page={p} go={go} open={open} />)}</ul>}
        {answer && (
          <section className={css.ai} aria-label="AI answer">
            <h2><Sparkle16Regular /> AI answer</h2>
            <p>{answer.text}</p>
            <p className={css.sources}>
              Sources:{' '}
              {answer.sources.map((url) => <a key={url} href={`#${url}`} data-url={url} data-t={`source:${readAddress(url).host}`} onClick={(e) => { e.preventDefault(); if (e.ctrlKey) open(url); else go(url); }}>{findPage(PAGES, url)?.site ?? url}</a>)}
            </p>
            <small>AI answers can contain mistakes. This one was written in advance for the course.</small>
          </section>
        )}
        <p className={css.count}>{normal.length ? `${normal.length} results` : ''}</p>
        <ul>{normal.map((p) => <Hit key={p.url} page={p} go={go} open={open} />)}</ul>
        {!hits.length && <div><p>No results for <b>{query}</b>.</p><p>Check the spelling, or use fewer and more usual words.</p></div>}
      </div>
    </div>
  );
}
