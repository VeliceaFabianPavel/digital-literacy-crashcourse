import { SHELF } from '@lumen/content/web';
import { download, navigate, note, readAddress, submitForm, type BrowserData, type Pc, type WebAction, type WebBlock, type WebPage } from '@lumen/sim';
import { useState } from 'react';
import { Picture } from '../../pictures.tsx';
import { usePc, usePcStore } from '../../store.ts';
import css from '../browser.module.css';
import { Account, SignUp } from './Account.tsx';
import { SignIn } from './SignIn.tsx';

type Change = (change: (data: BrowserData, pc: Pc) => void) => void;
interface Tools { page: WebPage; go: (url: string) => void; open: (url: string) => void; change: Change }

function useWebAction({ page, change }: Tools): (action: WebAction) => void {
  const [, setSaid] = useState<string | null>(null);
  return (action) => {
    if (action.kind === 'go') change((d, pc) => navigate(pc, d, action.url));
    else if (action.kind === 'download') {
      const content = SHELF[action.file];
      if (!content) throw new Error(`The practice web has no file ${action.file}.`);
      change((d, pc) => { download(pc, action.name, content, readAddress(page.url).host); d.panel = 'downloads'; });
    } else if (action.kind === 'fact') {
      change((_, pc) => note(pc, action.fact));
      setSaid(action.say ?? null);
    }
  };
}

function Form({ block, tools }: { block: Extract<WebBlock, { kind: 'form' }>; tools: Tools }) {
  const store = usePcStore();
  const saved = usePc((pc) => pc.web.forms[block.id]);
  // Secrets live only here, in the memory of this window. They never reach the state of the practice PC.
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<string[]>([]);
  const secret = (type: string) => type === 'password' || type === 'code' || type === 'card';
  const textOf = (name: string) => secrets[name] ?? saved?.[name] ?? '';
  const set = (name: string, type: string, value: string) => {
    if (secret(type)) setSecrets((old) => ({ ...old, [name]: value }));
    else store.update((pc) => { pc.web.forms[block.id] = { ...pc.web.forms[block.id], [name]: value }; });
  };
  const send = () => {
    const values = Object.fromEntries(block.fields.map((f) => [f.name, textOf(f.name).trim()]));
    const empty = block.fields.filter((f) => f.required && !values[f.name]).map((f) => f.name);
    setMissing(empty);
    if (empty.length) return;
    tools.change((d, pc) => { submitForm(pc, tools.page.url, block.id, values); navigate(pc, d, block.next); });
  };
  return (
    <form className={css.form} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
      {block.fields.map((f) => {
        const id = `${block.id}-${f.name}`;
        const wrong = missing.includes(f.name);
        const common = { id, 'data-t': `field:${f.name}`, 'aria-invalid': wrong || undefined, 'aria-describedby': f.hint ? `${id}-hint` : undefined, value: textOf(f.name), autoComplete: 'off' };
        if (f.type === 'check') {
          return <label key={f.name} className={css.tick}><input type="checkbox" data-t={`field:${f.name}`} checked={textOf(f.name) === 'yes'} onChange={(e) => set(f.name, f.type, e.target.checked ? 'yes' : '')} /> {f.label}{wrong && <b> Please tick this box.</b>}</label>;
        }
        return (
          <div key={f.name} className={css.formRow} data-wrong={wrong || undefined}>
            {f.type === 'choice' ? <span className={css.label}>{f.label}</span> : <label htmlFor={id}>{f.label}{f.required && ' *'}</label>}
            {f.hint && <small id={`${id}-hint`}>{f.hint}</small>}
            {f.type === 'choice' ? (
              <div role="radiogroup" aria-label={f.label} className={css.choices}>
                {f.options?.map((o) => <label key={o}><input type="radio" name={id} data-t={`choice:${o}`} checked={textOf(f.name) === o} onChange={() => set(f.name, f.type, o)} /> {o}</label>)}
              </div>
            ) : f.type === 'long' ? <textarea rows={4} {...common} onChange={(e) => set(f.name, f.type, e.target.value)} />
              : <input type={f.type === 'password' ? 'password' : 'text'} {...common} onChange={(e) => set(f.name, f.type, e.target.value)} />}
            {wrong && <b>Please fill in this field.</b>}
          </div>
        );
      })}
      <button type="submit" className={css.webButton} data-t="submit">{block.submit}</button>
    </form>
  );
}

function Block({ block, tools }: { block: WebBlock; tools: Tools }) {
  const run = useWebAction(tools);
  const facts = usePc((pc) => pc.facts);
  switch (block.kind) {
    case 'h': return <h2>{block.text}</h2>;
    case 'p': return <p>{block.text}</p>;
    case 'small': return <p className={css.tiny}>{block.text}</p>;
    case 'list': return <ul>{block.items.map((i) => <li key={i}>{i}</li>)}</ul>;
    case 'links':
      return (
        <ul className={css.links}>
          {block.items.map((l) => <li key={l.text}><a href={`#${l.url}`} data-url={l.url} data-t={`link:${l.text}`} onClick={(e) => { e.preventDefault(); if (e.ctrlKey) tools.open(l.url); else tools.go(l.url); }} onAuxClick={(e) => { if (e.button === 1) tools.open(l.url); }}>{l.text}</a>{l.note && <span> {l.note}</span>}</li>)}
        </ul>
      );
    case 'table':
      return (
        <table>
          <thead><tr>{block.rows[0]?.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{block.rows.slice(1).map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
      );
    case 'picture': return <figure><Picture image={block.image} alt={block.alt} className={css.photo} />{block.note && <figcaption>{block.note}</figcaption>}</figure>;
    case 'pictures':
      return (
        <div className={css.gallery}>
          {block.items.map((p) => (
            <figure key={p.id}>
              <Picture image={p.image} alt={p.alt} className={css.photo} />
              <figcaption><b>{p.alt}</b><br />By {p.by}<br />Licence: {p.licence}</figcaption>
              <button type="button" className={css.webButton} data-quiet="" data-t={`download:${p.id}`} onClick={() => run({ kind: 'download', name: p.file, file: p.file })}>Download</button>
            </figure>
          ))}
        </div>
      );
    case 'button': {
      const { action } = block;
      const said = action.kind === 'fact' && facts.includes(action.fact) ? action.say : null;
      return (
        <div>
          <button type="button" className={css.webButton} data-quiet={block.quiet || undefined} data-t={`button:${block.text}`} data-url={action.kind === 'go' ? action.url : undefined} onClick={() => run(action)}>{block.text}</button>
          {said && <p role="status">{said}</p>}
        </div>
      );
    }
    case 'form': return <Form block={block} tools={tools} />;
    case 'signin': return <SignIn block={block} page={tools.page} go={tools.go} />;
    case 'account': return <Account block={block} page={tools.page} go={tools.go} />;
    case 'signup': return <SignUp block={block} go={tools.go} />;
    case 'alarm':
      return (
        <div className={css.alarm} role="alert">
          <h2>{block.title}</h2>
          {block.lines.map((l) => <p key={l}>{l}</p>)}
          <p className={css.number}>{block.phone}</p>
          <button type="button" data-t="button:Call now" onClick={() => run({ kind: 'fact', fact: 'scam:called' })}>Call now</button>
          <button type="button" data-t="button:Scan my PC" onClick={() => run({ kind: 'fact', fact: 'scam:scan' })}>Scan my PC</button>
        </div>
      );
  }
}

export function PageView(tools: Tools) {
  const { page } = tools;
  return (
    <article className={css.page} data-style={page.style}>
      <header className={css.siteHead}><b>{page.site}</b></header>
      <div className={css.body}>
        <h1>{page.title}</h1>
        {(page.author || page.date) && <p className={css.byline}>{[page.author, page.date].filter(Boolean).join(', ')}</p>}
        {page.blocks.map((b, i) => <Block key={i} block={b} tools={tools} />)}
      </div>
    </article>
  );
}
