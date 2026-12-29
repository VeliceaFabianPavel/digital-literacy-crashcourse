import {
  ArrowUndo16Regular, ClipboardPaste16Regular, CommentAdd16Regular, Copy16Regular, Cut16Regular, DocumentPageBreak20Regular, Image16Regular, Link16Regular, PanelLeftText16Regular, Search16Regular, Table16Regular,
  TextAlignCenter16Regular, TextAlignLeft16Regular, TextAlignRight16Regular, TextBold16Regular, TextBulletList16Regular, TextItalic16Regular, TextNumberListLtr16Regular, TextProofingTools20Regular, TextT16Regular, TextUnderline16Regular, TextWordCount20Regular,
  DeleteDismissRegular, ArrowAutofitHeight20Regular,
} from '@fluentui/react-icons';
import {
  addTableRow, caret, changeWord, copyWords, cutWords, deleteTableRow, docText, editWord, emptyTable, insertBlock, isCaret, lookAt, pasteWords, setAlign, setStyle, toggleList, toggleMark, changeRuns, undoWord, wholeDoc, win, wordCount, type Mark, type ParaStyle, type Pc, type Run, type WinOf, type WordData,
} from '@lumen/sim';
import { useCallback, useState } from 'react';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { DropTool, Frame, Group, officeKey, PanelTool, Tool } from './office/Frame.tsx';
import { Page } from './word/Page.tsx';
import { Comments, Editor, Navigation, OldVersion, Versions, WordInfo } from './word/Panels.tsx';
import css from './word/word.module.css';

const STYLES: { style: ParaStyle; name: string }[] = [{ style: 'normal', name: 'Normal' }, { style: 'title', name: 'Title' }, { style: 'h1', name: 'Heading 1' }, { style: 'h2', name: 'Heading 2' }];
const SIZES = [9, 10, 11, 12, 14, 16, 18, 24, 36];
const TABS = ['Home', 'Insert', 'Draw', 'Design', 'Layout', 'References', 'Mailings', 'Review', 'View', 'Help'];

function TableGrid({ choose }: { choose: (cols: number, rows: number) => void }) {
  const [over, setOver] = useState<[number, number]>([0, 0]);
  return (
    <>
      <p className={css.gridName}>{over[0] ? `${over[0]}x${over[1]} Table` : 'Insert Table'}</p>
      <div className={css.grid}>
        {Array.from({ length: 48 }, (_, i) => {
          const [c, r] = [(i % 8) + 1, Math.floor(i / 8) + 1];
          return <button key={i} type="button" data-t={`grid:${c}x${r}`} aria-label={`${c} columns, ${r} rows`} data-on={c <= over[0] && r <= over[1]} onPointerEnter={() => setOver([c, r])} onFocus={() => setOver([c, r])} onClick={() => choose(c, r)} />;
        })}
      </div>
    </>
  );
}

export default function Word({ id }: { id: string }) {
  const store = usePcStore();
  const { update } = store;
  const notPart = useNotPart();
  const change = useWinAct(id, 'word');
  const data = usePc((pc) => (win(pc, id) as WinOf<'word'>).data);
  const [look, setLook] = useState<Partial<Run> | null>(null);
  const [cell, setCell] = useState<{ block: number; row: number } | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const clearLook = useCallback(() => setLook(null), []);
  const sel = data.sel ?? caret(0, 0);
  const now = lookAt(data.doc, sel);
  const on = { ...now.run, ...look };
  const run = (make: (pc: Pc) => void) => () => update(make);
  const setPanel = (panel: WordData['panel']) => { setViewing(null); change((d) => { d.panel = panel; }); };
  const mark = (m: Mark) => () => {
    if (isCaret(sel)) setLook({ ...look, [m]: !on[m] });
    else update((pc) => changeWord(pc, id, (doc, s) => toggleMark(doc, s, m)));
  };
  const style = (s: ParaStyle) => run((pc) => changeWord(pc, id, (doc, at) => setStyle(doc, at, s)));
  const breakPage = run((pc) => editWord(pc, id, (doc, at) => ({ doc: insertBlock(doc, at.from, { kind: 'break' }), sel: caret(at.from.block + (at.from.offset > 0 ? 2 : 1), 0) })));
  const count = () => {
    const text = docText(data.doc);
    const lines = [`Words: ${wordCount(data.doc)}`, `Characters (no spaces): ${text.replace(/\s/g, '').length}`, `Characters (with spaces): ${text.replaceAll('\n', '').length}`, `Paragraphs: ${text.split('\n').filter((l) => l.trim()).length}`];
    update((pc) => { pc.dialog = { kind: 'note', icon: 'info', title: 'Word Count', text: lines.join('\n') }; });
  };
  const newComment = () => {
    setPanel('comments');
    window.setTimeout(() => store.el?.querySelector<HTMLElement>('[data-t="comment-text"]')?.focus({ preventScroll: true }));
  };

  useWinKeys(id, (e) => {
    if (officeKey(e, store, id, 'word')) return true;
    if (e.key === 'F7') { setPanel('editor'); return true; }
    if (!e.ctrlKey || (e.target instanceof HTMLTextAreaElement)) return false;
    const key = e.key.toLowerCase();
    const styles: Record<string, ParaStyle> = { 1: 'h1', 2: 'h2' };
    if (e.altKey) {
      const wanted = styles[key];
      if (wanted) style(wanted)();
      return Boolean(wanted);
    }
    const jobs: Record<string, () => void> = {
      b: mark('b'), i: mark('i'), u: mark('u'),
      z: run((pc) => undoWord(pc, id, 'undo')), y: run((pc) => undoWord(pc, id, 'redo')),
      a: run((pc) => editWord(pc, id, (doc) => ({ doc, sel: wholeDoc(doc) }))),
      c: run((pc) => copyWords(pc, id)), x: run((pc) => cutWords(pc, id)), v: run((pc) => pasteWords(pc, id)),
      enter: breakPage,
      home: run((pc) => editWord(pc, id, (doc) => ({ doc, sel: caret(wholeDoc(doc).from.block, 0) }))),
      end: run((pc) => editWord(pc, id, (doc) => { const { to } = wholeDoc(doc); return { doc, sel: { from: to, to } }; })),
    };
    jobs[key]?.();
    return key in jobs;
  });

  const align = (a: 'left' | 'center' | 'right') => run((pc) => changeWord(pc, id, (doc, s) => setAlign(doc, s, a)));
  const size = (n: number) => run((pc) => changeWord(pc, id, (doc, s) => changeRuns(doc, s, (r) => ({ ...r, size: n }))));
  const shownSize = on.size ?? { normal: 11, title: 26, h1: 16, h2: 13 }[now.paragraph?.style ?? 'normal'];
  const table = cell ? (
    <Group name="Rows & Columns">
      <Tool t="row-below" label="Insert Below" words icon={<ArrowAutofitHeight20Regular />} on={run((pc) => changeWord(pc, id, (doc) => addTableRow(doc, cell.block, cell.row)))} />
      <Tool t="row-delete" label="Delete Row" words icon={<DeleteDismissRegular fontSize={16} />} on={() => { update((pc) => changeWord(pc, id, (doc) => deleteTableRow(doc, cell.block, cell.row))); setCell(null); }} />
    </Group>
  ) : null;

  const ribbon = {
    Home: (
      <>
        <Group name="Clipboard">
          <Tool t="paste" label="Paste" words keys="Ctrl+V" icon={<ClipboardPaste16Regular />} on={run((pc) => pasteWords(pc, id))} />
          <Tool t="cut" label="Cut" keys="Ctrl+X" icon={<Cut16Regular />} on={run((pc) => cutWords(pc, id))} />
          <Tool t="copy" label="Copy" keys="Ctrl+C" icon={<Copy16Regular />} on={run((pc) => copyWords(pc, id))} />
        </Group>
        <Group name="Font">
          <DropTool t="font-size" label={String(shownSize)} icon={<TextT16Regular />} entries={SIZES.map((n) => ({ label: String(n), t: `size-${n}`, checked: n === shownSize, on: size(n) }))} />
          <Tool t="bold" label="Bold" keys="Ctrl+B" pressed={Boolean(on.b)} icon={<TextBold16Regular />} on={mark('b')} />
          <Tool t="italic" label="Italic" keys="Ctrl+I" pressed={Boolean(on.i)} icon={<TextItalic16Regular />} on={mark('i')} />
          <Tool t="underline" label="Underline" keys="Ctrl+U" pressed={Boolean(on.u)} icon={<TextUnderline16Regular />} on={mark('u')} />
        </Group>
        <Group name="Paragraph">
          <Tool t="bullets" label="Bullets" pressed={now.paragraph?.list === 'bullet'} icon={<TextBulletList16Regular />} on={run((pc) => changeWord(pc, id, (doc, s) => toggleList(doc, s, 'bullet')))} />
          <Tool t="numbering" label="Numbering" pressed={now.paragraph?.list === 'number'} icon={<TextNumberListLtr16Regular />} on={run((pc) => changeWord(pc, id, (doc, s) => toggleList(doc, s, 'number')))} />
          <Tool t="align-left" label="Align Left" pressed={(now.paragraph?.align ?? 'left') === 'left'} icon={<TextAlignLeft16Regular />} on={align('left')} />
          <Tool t="align-center" label="Center" pressed={now.paragraph?.align === 'center'} icon={<TextAlignCenter16Regular />} on={align('center')} />
          <Tool t="align-right" label="Align Right" pressed={now.paragraph?.align === 'right'} icon={<TextAlignRight16Regular />} on={align('right')} />
        </Group>
        <Group name="Styles">
          <div className={css.styles}>{STYLES.map((s) => <button key={s.style} type="button" data-t={`style:${s.style}`} aria-pressed={now.paragraph?.style === s.style} onClick={style(s.style)}>{s.name}</button>)}</div>
        </Group>
        <Group name="Editor"><Tool t="editor" label="Editor" words keys="F7" icon={<TextProofingTools20Regular />} on={() => setPanel('editor')} /></Group>
      </>
    ),
    Insert: (
      <>
        <Group name="Pages"><Tool t="page-break" label="Page Break" words keys="Ctrl+Enter" icon={<DocumentPageBreak20Regular />} on={breakPage} /></Group>
        <Group name="Tables">
          <PanelTool t="table" label="Table" icon={<Table16Regular />}>{(close) => <TableGrid choose={(c, r) => { close(); update((pc) => changeWord(pc, id, (doc, s) => insertBlock(doc, s.from, emptyTable(c, r)))); }} />}</PanelTool>
        </Group>
        <Group name="Illustrations"><DropTool t="pictures" label="Pictures" icon={<Image16Regular />} entries={[{ label: 'This Device...', on: run((pc) => { pc.dialog = { kind: 'open', win: id, folder: 'pictures', filter: ['jpg', 'png'], pick: null, purpose: 'insert' }; }) }, { label: 'Stock Images...', on: notPart('Stock images') }, { label: 'Online Pictures...', on: notPart('Online pictures') }]} /></Group>
        <Group name="Links"><Tool t="link" label="Link" words icon={<Link16Regular />} on={notPart('Inserting a link')} /></Group>
        <Group name="Comments"><Tool t="new-comment" label="Comment" words icon={<CommentAdd16Regular />} on={newComment} /></Group>
      </>
    ),
    Layout: (
      <>
        <Group name="Page Setup">
          <Tool t="margins" label="Margins" words icon={<PanelLeftText16Regular />} on={notPart('Margins')} />
          <DropTool t="breaks" label="Breaks" icon={<DocumentPageBreak20Regular />} entries={[{ label: 'Page', on: breakPage }, { label: 'Column', on: notPart('Column breaks') }, { label: 'Next Page', on: notPart('Section breaks') }]} />
        </Group>
        {table}
      </>
    ),
    Review: (
      <>
        <Group name="Proofing">
          <Tool t="editor" label="Editor" words keys="F7" icon={<TextProofingTools20Regular />} on={() => setPanel('editor')} />
          <Tool t="word-count" label="Word Count" words icon={<TextWordCount20Regular />} on={count} />
        </Group>
        <Group name="Comments">
          <Tool t="new-comment" label="New Comment" words icon={<CommentAdd16Regular />} on={newComment} />
          <Tool t="show-comments" label="Show Comments" words icon={<PanelLeftText16Regular />} on={() => setPanel(data.panel === 'comments' ? null : 'comments')} />
        </Group>
        <Group name="Tracking"><Tool t="track" label="Track Changes" words icon={<ArrowUndo16Regular />} on={notPart('Track Changes')} /></Group>
      </>
    ),
    View: (
      <>
        <Group name="Show"><Tool t="navigation" label="Navigation Pane" words pressed={data.panel === 'nav'} icon={<PanelLeftText16Regular />} on={() => setPanel(data.panel === 'nav' ? null : 'nav')} /></Group>
        <Group name="Zoom">{[75, 100, 125, 150].map((z) => <Tool key={z} t={`zoom-${z}`} label={`${z}%`} words pressed={data.zoom === z} icon={<Search16Regular />} on={() => change((d) => { d.zoom = z; })} />)}</Group>
      </>
    ),
  };
  const pane = { id, data, close: () => setPanel(null) };

  return (
    <Frame
      id={id}
      app="word"
      tab={data.tab}
      setTab={(tab) => change((d) => { d.tab = tab; })}
      tabs={TABS}
      ribbon={ribbon}
      undo={{ can: data.undo.length > 0, run: run((pc) => undoWord(pc, id, 'undo')) }}
      redo={{ can: data.redo.length > 0, run: run((pc) => undoWord(pc, id, 'redo')) }}
      info={<WordInfo show={() => { change((d) => { d.tab = 'Home'; }); setPanel('versions'); }} />}
    >
      <div className={css.body}>
        {data.panel === 'nav' && <Navigation {...pane} />}
        {viewing === null ? <Page id={id} data={data} look={look} clearLook={clearLook} setCell={setCell} /> : <OldVersion data={data} n={viewing} />}
        {data.panel === 'comments' && <Comments {...pane} />}
        {data.panel === 'editor' && <Editor {...pane} />}
        {data.panel === 'versions' && <Versions {...pane} viewing={viewing} view={setViewing} />}
      </div>
      <footer className={css.status}>
        <span>Page 1 of {data.doc.blocks.filter((b) => b.kind === 'break').length + 1}</span>
        <button type="button" data-t="status-words" onClick={count}>{wordCount(data.doc)} words</button>
        <span>English (United Kingdom)</span>
        <span>{data.zoom}%</span>
      </footer>
    </Frame>
  );
}
