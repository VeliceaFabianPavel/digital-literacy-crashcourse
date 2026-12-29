import { Checkmark16Regular, Dismiss16Regular } from '@fluentui/react-icons';
import { blockText, caret, comment, editWord, headings, isCaret, replaceText, restoreVersion, selectedText, settleComment, typos, type Block, type Version, type WordData } from '@lumen/sim';
import { useState, type ReactNode } from 'react';
import { useNotPart, usePc, usePcStore } from '../../store.ts';
import { Button } from '../../ui.tsx';
import { DocView } from '../../DocView.tsx';
import css from './word.module.css';

const Pane = ({ title, close, children }: { title: string; close: () => void; children: ReactNode }) => (
  <aside className={css.pane} aria-label={title}>
    <header><h3>{title}</h3><button type="button" aria-label={`Close ${title}`} data-t="pane-close" onClick={close}><Dismiss16Regular /></button></header>
    {children}
  </aside>
);

interface PaneProps { id: string; data: WordData; close: () => void }

export function Comments({ id, data, close }: PaneProps) {
  const { update } = usePcStore();
  const [text, setText] = useState('');
  const chosen = data.sel && !isCaret(data.sel) ? selectedText(data.doc, data.sel) : '';
  const post = () => {
    update((pc) => comment(pc, id, text));
    setText('');
  };
  return (
    <Pane title="Comments" close={close}>
      <form className={css.card} onSubmit={(e) => { e.preventDefault(); post(); }}>
        {chosen ? <blockquote>{chosen.slice(0, 80)}</blockquote> : <p>Select the words that your comment is about.</p>}
        <textarea data-t="comment-text" aria-label="Comment" placeholder="Start a comment" rows={2} value={text} onChange={(e) => setText(e.target.value)} />
        <Button t="comment-post" accent disabled={!chosen || !text.trim()} onClick={post}>Post comment</Button>
      </form>
      {data.doc.comments.map((c) => (
        <article key={c.id} className={css.card} data-settled={c.resolved || undefined}>
          <b>{c.author}</b>
          <p>{c.text}</p>
          {c.resolved ? <small>Resolved</small> : <button type="button" className={css.link} data-t={`resolve:${c.id}`} onClick={() => update((pc) => settleComment(pc, id, c.id))}><Checkmark16Regular /> Resolve</button>}
        </article>
      ))}
    </Pane>
  );
}

/** The spelling check, one word at a time. */
export function Editor({ id, data, close }: PaneProps) {
  const { update } = usePcStore();
  const [ignored, setIgnored] = useState<string[]>([]);
  const open = typos(data.doc).filter((t) => !ignored.includes(t.word));
  const first = open[0];
  const text = first ? blockText(data.doc.blocks[first.block] as Block) : '';
  return (
    <Pane title="Editor" close={close}>
      {first ? (
        <div className={css.card}>
          <p><b>Spelling</b>, {open.length} left</p>
          <p className={css.context}>{text.slice(Math.max(0, first.from - 30), first.from)}<mark>{first.word}</mark>{text.slice(first.to, first.to + 30)}</p>
          <Button t={`fix:${first.fix}`} accent onClick={() => update((pc) => editWord(pc, id, (doc) => ({ doc: replaceText(doc, first.block, first.from, first.to, first.fix), sel: caret(first.block, first.from + first.fix.length) })))}>{first.fix}</Button>
          <Button t="ignore-word" onClick={() => setIgnored([...ignored, first.word])}>Ignore</Button>
        </div>
      ) : <p className={css.card} data-t="editor-done">The check found no more spelling mistakes. Read the text once yourself. The check does not see a wrong name, a wrong number or a missing word.</p>}
    </Pane>
  );
}

/** The headings of the document. Only text with a heading style appears here. */
export function Navigation({ id, data, close }: PaneProps) {
  const { update } = usePcStore();
  const list = headings(data.doc);
  const goTo = (text: string) => update((pc) => editWord(pc, id, (doc) => ({ doc, sel: caret(doc.blocks.findIndex((b) => b.kind === 'p' && b.style !== 'normal' && blockText(b) === text), 0) })));
  return (
    <Pane title="Navigation" close={close}>
      {list.length ? <ul className={css.headings}>{list.map((h, i) => <li key={i} data-level={h.style}><button type="button" data-t={`heading:${h.text}`} onClick={() => goTo(h.text)}>{h.text}</button></li>)}</ul> : <p className={css.card}>This document has no headings yet. Text gets a place here when it has the style "Heading 1" or "Heading 2".</p>}
    </Pane>
  );
}

const when = (at: string) => `${at.slice(8, 10)}/${at.slice(5, 7)}/${at.slice(0, 4)}, ${at.slice(11, 16)}`;

export function Versions({ id, data, close, viewing, view }: PaneProps & { viewing: number | null; view: (n: number | null) => void }) {
  const { update } = usePcStore();
  const list = usePc((pc) => (data.file ? pc.versions[data.file] : undefined)) as Version[] | undefined;
  return (
    <Pane title="Version History" close={close}>
      {list?.length ? (
        <ul className={css.versions}>
          {list.map((v, n) => ({ v, n })).reverse().map(({ v, n }) => (
            <li key={n}><button type="button" data-t={`version:${n + 1}`} aria-current={viewing === n} onClick={() => view(n)}><b>{when(v.at)}</b><span>{v.by}</span></button></li>
          ))}
        </ul>
      ) : <p className={css.card}>Older versions appear here after the document was saved.</p>}
      {viewing !== null && <div className={css.card}><p>You see an older version. Nothing has changed yet.</p><Button t="restore-version" accent onClick={() => { update((pc) => restoreVersion(pc, id, viewing)); view(null); }}>Restore</Button> <Button t="leave-version" onClick={() => view(null)}>Back</Button></div>}
    </Pane>
  );
}

export function OldVersion({ data, n }: { data: WordData; n: number }) {
  const version = usePc((pc) => (data.file ? pc.versions[data.file]?.[n] : undefined));
  return version ? <div className={css.desk}><div className={css.page} data-old=""><DocView doc={version.doc} /></div></div> : null;
}

export function WordInfo({ show }: { show: () => void }) {
  const notPart = useNotPart();
  return (
    <>
      <h3>Version History</h3>
      <p>Every time you save, the text of that moment is kept. You can look at an older version and bring it back.</p>
      <p><Button t="version-history" onClick={show}>Version History</Button></p>
      <h3>Protect Document</h3>
      <p><Button t="protect" onClick={notPart('Protect Document')}>Protect Document</Button></p>
    </>
  );
}

