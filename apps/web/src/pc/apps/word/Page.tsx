import {
  addTableRow, backspace, blockText, caret, deleteNext, editWord, insertText, isCaret, ordered, removeBlock, setTableCell, splitLine, typosIn, win, type Block, type Doc, type Edit, type Point, type Run, type Span, type Table, type WordData,
} from '@lumen/sim';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { blockClass, listNumbers, runStyle } from '../../DocView.tsx';
import doc from '../../doc.module.css';
import { usePc, usePcStore } from '../../store.ts';
import { Picture } from '../../pictures.tsx';
import css from './word.module.css';

type Mark = { from: number; to: number; kind: 'typo' | 'picked' };

/** Cuts the runs of a paragraph where a red line or the selection begins or ends. */
function pieces(runs: Run[], marks: Mark[]): { run: Run; from: number; kinds: string[] }[] {
  let at = 0;
  return runs.flatMap((run) => {
    const start = at;
    const end = at + run.text.length;
    at = end;
    const cuts = [...new Set([start, end, ...marks.flatMap((m) => [m.from, m.to]).filter((n) => n > start && n < end)])].sort((a, b) => a - b);
    return cuts.slice(0, -1).map((from, i) => {
      const to = cuts[i + 1] ?? end;
      return { run: { ...run, text: run.text.slice(from - start, to - start) }, from, kinds: marks.filter((m) => m.from < to && m.to > from).map((m) => m.kind) };
    });
  });
}

const pointIn = (root: HTMLElement, node: Node | null, offset: number): Point | null => {
  const line = (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('[data-block]');
  if (!node || !line || !root.contains(line)) return null;
  const range = document.createRange();
  range.setStart(line, 0);
  range.setEnd(node, offset);
  return { block: Number(line.dataset.block), offset: range.toString().length };
};

function placeOf(root: HTMLElement, { block, offset }: Point): { node: Node; offset: number } | null {
  const line = root.querySelector(`[data-block="${block}"]`);
  if (!line) return null;
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  let left = offset;
  let last: Node | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (left <= length) return { node, offset: left };
    left -= length;
    last = node;
  }
  return last ? { node: last, offset: last.textContent?.length ?? 0 } : { node: line, offset: 0 };
}

const same = (a: Span | null, b: Span | null) => JSON.stringify(a) === JSON.stringify(b);

function DocTable({ table, block, change, focusCell }: { table: Table; block: number; change: (make: (d: Doc) => Doc) => void; focusCell: (row: number, col: number) => void }) {
  const box = useRef<HTMLTableElement>(null);
  const move = (e: ReactKeyboardEvent<HTMLTextAreaElement>, row: number, col: number) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    e.stopPropagation();
    const cols = table.rows[0]?.length ?? 1;
    const next = row * cols + col + (e.shiftKey ? -1 : 1);
    if (next < 0) return;
    // Tab in the last cell makes a new row.
    if (next >= table.rows.length * cols) flushSync(() => change((d) => addTableRow(d, block, row)));
    box.current?.querySelectorAll('textarea')[next]?.focus();
  };
  return (
    <div contentEditable={false} className={css.table}>
      <table ref={box}>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r} data-head={table.header && r === 0 ? '' : undefined}>
              {row.map((cell, c) => {
                const name = `${String.fromCharCode(65 + c)}${r + 1}`;
                const Cell = table.header && r === 0 ? 'th' : 'td';
                return (
                  <Cell key={c}>
                    <span aria-hidden="true">{`${cell} `}</span>
                    <textarea rows={1} data-t={`td:${name}`} aria-label={`Table cell ${name}`} spellCheck={false} value={cell} onFocus={() => focusCell(r, c)} onKeyDown={(e) => move(e, r, c)} onChange={(e) => { const text = e.target.value; change((d) => setTableCell(d, block, r, c, text)); }} />
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PageProps {
  id: string;
  data: WordData;
  /** The look that he chose for the next letters, with nothing selected. */
  look: Partial<Run> | null;
  clearLook: () => void;
  setCell: (cell: { block: number; row: number } | null) => void;
}

const JOIN_WITHIN = 1200;

export function Page({ id, data, look, clearLook, setCell }: PageProps) {
  const store = usePcStore();
  const root = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [drawn, setDrawn] = useState(0);
  const lastTyped = useRef(0);
  const pointing = useRef(false);
  const { sel } = data;
  const edit = (make: (d: Doc, s: Span) => Edit, goesOn = false) => store.update((pc) => editWord(pc, id, make, goesOn));

  const type = (text: string) => {
    const now = Date.now();
    edit((d, s) => insertText(d, s, text, look ?? undefined), now - lastTyped.current < JOIN_WITHIN && text !== ' ');
    lastTyped.current = now;
    clearLook();
  };

  // React must not change the text while the browser does, so every key is answered here.
  const latest = useRef(type);
  latest.current = type;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a page that was drawn again is a new element
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const run = (make: (d: Doc, s: Span) => Edit) => {
      lastTyped.current = 0;
      store.update((pc) => editWord(pc, id, make));
    };
    // The browser tells about a new selection a little later than about a key, so every key asks first.
    const moved = () => {
      const s = window.getSelection();
      if (!s?.anchorNode || !el.contains(s.anchorNode)) return;
      const from = pointIn(el, s.anchorNode, s.anchorOffset);
      const to = pointIn(el, s.focusNode, s.focusOffset);
      // Without the real focus, as in a demonstration, nobody moves this selection along when letters are typed.
      if (from && to && document.activeElement !== el) s.removeAllRanges();
      const w = store.get().windows.find((x) => x.id === id);
      if (!from || !to || w?.app !== 'word' || same(w.data.sel, { from, to })) return;
      clearLook();
      setCell(null);
      store.update((pc) => { const now = pc.windows.find((x) => x.id === id); if (now?.app === 'word') now.data.sel = { from, to }; });
    };
    const before = (e: InputEvent) => {
      if (e.target !== el || e.isComposing) return;
      e.preventDefault();
      moved();
      if (e.inputType === 'insertText' || e.inputType === 'insertReplacementText') latest.current(e.data ?? '');
      else if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') run(splitLine);
      else if (e.inputType === 'deleteContentBackward') run(backspace);
      else if (e.inputType === 'deleteContentForward') run(deleteNext);
      else if (e.inputType.startsWith('deleteWordBackward') || e.inputType === 'deleteSoftLineBackward') run((d, s) => backspace(d, s, true));
      else if (e.inputType === 'deleteWordForward') run((d, s) => deleteNext(d, s, true));
    };
    // Accents and other alphabets write into the page first. The page is drawn again when the letter is ready.
    const composed = (e: CompositionEvent) => {
      if (e.target !== el) return;
      latest.current(e.data);
      setDrawn((n) => n + 1);
    };
    // A real click moves the cursor by itself. A click of the demonstration has to be read from the place that was hit.
    const clicked = (e: globalThis.MouseEvent) => {
      if (e.isTrusted) return;
      const line = (e.target as HTMLElement).closest<HTMLElement>('[data-block]');
      const hit = document.caretPositionFromPoint?.(e.clientX, e.clientY);
      const point = (hit && pointIn(el, hit.offsetNode, hit.offset)) ?? (line ? { block: Number(line.dataset.block), offset: line.textContent?.length ?? 0 } : null);
      if (point) store.update((pc) => editWord(pc, id, (d) => ({ doc: d, sel: caret(point.block, point.offset) })));
    };
    // The keys of a demonstration: the browser does nothing for them by itself.
    const pressed = (e: KeyboardEvent) => {
      if (e.isTrusted) return;
      const line = (d: Doc, s: Span, end: boolean): Edit => ({ doc: d, sel: caret(s.to.block, end ? blockText(d.blocks[s.to.block] as Block).length : 0) });
      const jobs: Record<string, (d: Doc, s: Span) => Edit> = { Enter: splitLine, Backspace: backspace, Delete: deleteNext, End: (d, s) => line(d, s, true), Home: (d, s) => line(d, s, false) };
      const job = jobs[e.key];
      if (job && !e.ctrlKey) run(job);
    };
    // The mouse decides where the cursor goes. Until its button is up, the text is not drawn again: Firefox would lose the place that was hit.
    const down = () => {
      if (document.activeElement === el) return;
      pointing.current = true;
      window.addEventListener('pointerup', up, { once: true });
    };
    const up = () => {
      moved();
      pointing.current = false;
      setFocused(document.activeElement === el);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('click', clicked);
    el.addEventListener('keydown', pressed);
    el.addEventListener('beforeinput', before);
    el.addEventListener('keydown', moved);
    el.addEventListener('compositionend', composed);
    document.addEventListener('selectionchange', moved);
    return () => {
      window.removeEventListener('pointerup', up);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('click', clicked);
      el.removeEventListener('keydown', pressed);
      el.removeEventListener('beforeinput', before);
      el.removeEventListener('keydown', moved);
      el.removeEventListener('compositionend', composed);
      document.removeEventListener('selectionchange', moved);
    };
  }, [store, id, clearLook, setCell, drawn]);

  /** Nothing lies over this window, so the keyboard belongs to the text. */
  const ready = usePc((pc) => !pc.shell.menu && !pc.dialog && !pc.shell.start && pc.topZ === win(pc, id)?.z);
  useEffect(() => { if (ready) root.current?.focus({ preventScroll: true }); }, [ready]);

  const placeCursor = () => {
    const el = root.current;
    if (!el || !sel || document.activeElement !== el) return;
    const from = placeOf(el, sel.from);
    const to = placeOf(el, sel.to);
    const now = window.getSelection();
    if (!from || !to || !now) return;
    if (now.anchorNode !== from.node || now.anchorOffset !== from.offset || now.focusNode !== to.node || now.focusOffset !== to.offset) now.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
  };
  useLayoutEffect(() => { if (drawn) root.current?.focus({ preventScroll: true }); }, [drawn]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the cursor goes back to its place whenever the text was drawn again
  useLayoutEffect(placeCursor, [data.doc, sel, drawn, focused]);

  const picked = sel && !focused && !pointing.current && !isCaret(sel) ? ordered(sel) : null;
  const marksOf = (b: Extract<Block, { kind: 'p' }>, i: number): Mark[] => {
    const text = blockText(b);
    const writing = focused && sel && isCaret(sel) && sel.from.block === i ? sel.from.offset : -1;
    const typos: Mark[] = typosIn(text).filter((t) => t.to !== writing).map((t) => ({ from: t.from, to: t.to, kind: 'typo' }));
    if (!picked || i < picked.from.block || i > picked.to.block) return typos;
    return [...typos, { from: i === picked.from.block ? picked.from.offset : 0, to: i === picked.to.block ? picked.to.offset : text.length, kind: 'picked' }];
  };

  const openMenu = (e: MouseEvent) => {
    const word = (e.target as HTMLElement).closest<HTMLElement>('[data-typo]');
    const line = word?.closest<HTMLElement>('[data-block]');
    const block = Number(line?.dataset.block);
    const from = Number(word?.dataset.typo);
    const typo = word ? typosIn(blockText(data.doc.blocks[block] as Block)).find((t) => t.from === from) : undefined;
    const at = store.point(e);
    store.update((pc) => { pc.shell.menu = { kind: 'text', win: id, typo: typo ? { block, from: typo.from, to: typo.to, fix: typo.fix } : null, x: at.x, y: at.y }; });
  };

  const settled = new Set(data.doc.comments.filter((c) => c.resolved).map((c) => c.id));
  const numbers = listNumbers(data.doc.blocks);
  return (
    <div className={css.desk}>
      <div
        key={drawn}
        ref={root}
        className={`${doc.page} ${css.page}`}
        style={{ zoom: data.zoom / 100 }}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Document"
        tabIndex={0}
        data-t="word-page"
        spellCheck={false}
        onFocus={(e) => { if (pointing.current) return; setFocused(e.target === root.current); placeCursor(); }}
        onBlur={() => setFocused(false)}
        onContextMenu={openMenu}
        onDrop={(e) => e.preventDefault()}
      >
        {data.doc.blocks.map((b, i) => {
          if (b.kind === 'break') return <div key={i} contentEditable={false} className={css.break} data-t="page-gap"><span>Page Break</span></div>;
          if (b.kind === 'picture') {
            return (
              <div key={i} contentEditable={false}>
                <button type="button" className={css.picture} aria-label={`Picture: ${b.alt}. Press Delete to remove it.`} data-t={`picture:${b.alt}`} onClick={(e) => e.currentTarget.focus()} onKeyDown={(e) => { if (e.key !== 'Delete' && e.key !== 'Backspace') return; e.preventDefault(); e.stopPropagation(); store.update((pc) => removeBlock(pc, id, i)); }}>
                  <Picture image={b.image} alt={b.alt} />
                </button>
              </div>
            );
          }
          if (b.kind === 'table') return <DocTable key={i} table={b} block={i} change={(make) => edit((d, s) => ({ doc: make(d), sel: s }), true)} focusCell={(row) => setCell({ block: i, row })} />;
          const shown = pieces(b.runs, marksOf(b, i));
          return (
            <p key={i} data-block={i} data-t={`line:${i + 1}`} className={blockClass(b)} data-n={numbers[i]} style={{ textAlign: b.align }}>
              {shown.length ? shown.map(({ run, from, kinds }) => (
                <span
                  key={from}
                  style={runStyle(run)}
                  data-typo={kinds.includes('typo') ? from : undefined}
                  data-t={kinds.includes('typo') ? `typo:${run.text}` : undefined}
                  data-picked={kinds.includes('picked') || undefined}
                  data-comment={run.comment && !settled.has(run.comment) ? run.comment : undefined}
                >
                  {run.text}
                </span>
              )) : <br />}
            </p>
          );
        })}
      </div>
    </div>
  );
}
