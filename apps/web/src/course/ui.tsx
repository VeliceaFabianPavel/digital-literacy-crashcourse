import { TERMS, termKey } from '@lumen/content/glossary';
import { Fragment, useId, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { Tick } from '../player/parts.tsx';
import { t } from '../text/en.ts';
import css from './course.module.css';

export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={css.page} style={wide ? { maxWidth: '80rem' } : undefined}>
      <a className={css.skip} href="#content">{t.nav.skip}</a>
      <header className={css.top}>
        <Link className={css.mark} to="/">{t.appName}</Link>
        <nav aria-label={t.nav.label}>
          <NavLink to="/" end>{t.nav.today}</NavLink>
          <NavLink className={css.wideOnly ?? ''} to="/pc">{t.nav.pc}</NavLink>
          <NavLink to="/skills">{t.nav.skills}</NavLink>
          <NavLink to="/files">{t.nav.files}</NavLink>
          <NavLink to="/words">{t.nav.words}</NavLink>
          <NavLink to="/settings">{t.nav.settings}</NavLink>
        </nav>
      </header>
      <main id="content">{children}</main>
    </div>
  );
}

/** The plastic clip that closes a bread bag. Its colour and number say which day it is. */
export function BreadTag({ day, className, open = false }: { day: number; className?: string | undefined; open?: boolean }) {
  const light = day === 5 || day === 6;
  return (
    <svg className={className} viewBox="0 0 60 68" aria-hidden="true">
      <path d="M6 6h16v13a8 8 0 0 0 16 0V6h16l3 8v44l-6 7H9l-6-7V14z" fill={open ? 'none' : `var(--tag-${day})`} stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={open ? '4 4' : undefined} />
      <text x="30" y="56" textAnchor="middle" fontSize="25" fontWeight="750" fill={light || open ? 'var(--ink)' : '#fff'}>{day}</text>
    </svg>
  );
}

export const Head = ({ crumb, title, children }: { crumb?: ReactNode; title: string; children?: ReactNode }) => (
  <div className={css.plainHead}>
    {crumb && <p className={css.crumb}>{crumb}</p>}
    <h1>{title}</h1>
    {children}
  </div>
);

export const DoneBox = ({ done }: { done: boolean }) => (
  <span className={css.box} data-done={done ? '' : undefined}>
    {done && <Tick size={16} />}
    <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{done ? t.done : t.open}</span>
  </span>
);

/** A paragraph in which [[word]] opens the meaning of the word. */
export function Prose({ text }: { text: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  const parts = text.split(/\[\[(.+?)\]\]/);
  const term = open ? TERMS[open] : undefined;
  return (
    <div>
      <p>
        {parts.map((part, i) => {
          if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
          const [word = '', shown = word] = part.split('|');
          const key = termKey(word);
          return (
            <button key={i} type="button" className={css.term} aria-expanded={open === key} aria-controls={id} onClick={() => setOpen(open === key ? null : key)}>{shown}</button>
          );
        })}
      </p>
      <div id={id} aria-live="polite">{term && <p className={css.meaning}><b>{term.word}.</b> {term.meaning}</p>}</div>
    </div>
  );
}
