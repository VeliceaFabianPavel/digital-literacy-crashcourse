import type { Block, Doc, Run } from '@lumen/sim';
import { cx } from '../lib/cx.ts';
import css from './doc.module.css';
import { Picture } from './pictures.tsx';

export const runStyle = (run: Run) => ({
  fontWeight: run.b ? 700 : undefined,
  fontStyle: run.i ? 'italic' : undefined,
  textDecoration: run.u ? 'underline' : undefined,
  fontSize: run.size ? `${run.size * 1.33}px` : undefined,
});

/** The number that each line of a numbered list shows. */
export function listNumbers(blocks: Block[]): number[] {
  let n = 0;
  return blocks.map((b) => {
    n = b.kind === 'p' && b.list === 'number' ? n + 1 : 0;
    return n;
  });
}

export const blockClass = (b: Extract<Block, { kind: 'p' }>): string => cx(b.style !== 'normal' && css[b.style], b.list && css[b.list]);

export function DocView({ doc }: { doc: Doc }) {
  const numbers = listNumbers(doc.blocks);
  return (
    <div className={css.page}>
      {doc.blocks.map((b, i) => {
        if (b.kind === 'break') return <hr key={i} />;
        if (b.kind === 'picture') return <Picture key={i} image={b.image} alt={b.alt} />;
        if (b.kind === 'table') {
          return (
            <table key={i}>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r} data-head={b.header && r === 0 ? '' : undefined}>
                    {row.map((cell, c) => (b.header && r === 0 ? <th key={c} scope="col">{cell}</th> : <td key={c}>{cell}</td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }
        return (
          <p key={i} className={blockClass(b)} data-n={numbers[i]} style={{ textAlign: b.align }}>
            {b.runs.map((r, k) => <span key={k} style={runStyle(r)}>{r.text}</span>)}
          </p>
        );
      })}
    </div>
  );
}
