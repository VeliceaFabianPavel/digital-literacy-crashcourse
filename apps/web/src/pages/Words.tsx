import { TERMS } from '@lumen/content';
import { useState } from 'react';
import css from '../course/course.module.css';
import { Head, Page } from '../course/ui.tsx';
import { t } from '../text/en.ts';

export function Words() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = Object.values(TERMS)
    .filter((w) => w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q))
    .sort((a, b) => a.word.localeCompare(b.word));
  return (
    <Page>
      <Head title={t.words.title} />
      <section className={css.sheet}>
        <div className={css.body}>
          <label className={css.field}>{t.words.search}<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <p role="status" className={`${css.small} ${css.soft}`}>{t.words.count(found.length)}</p>
          <dl className={css.words}>{found.map((w) => <div key={w.word}><dt>{w.word}</dt><dd>{w.meaning}</dd></div>)}</dl>
        </div>
      </section>
    </Page>
  );
}
