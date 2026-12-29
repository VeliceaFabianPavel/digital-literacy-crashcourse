import { cellName, colName, createTable, parseRange, sortBy, win, type Dialog, type WinOf } from '@lumen/sim';
import { useState } from 'react';
import { Box, useDialog } from '../Dialogs.tsx';
import { usePc } from '../store.ts';
import { Button, Field, Select } from '../ui.tsx';

type Of<K extends Dialog['kind']> = Extract<Dialog, { kind: K }>;

export function SortDialog({ d }: { d: Of<'sort'> }) {
  const { after, close, change } = useDialog();
  const data = usePc((pc) => (win(pc, d.win) as WinOf<'sheet'>).data);
  const { from, to } = parseRange(data.range);
  const sheet = data.book.sheets[data.sheet];
  const columns = Array.from({ length: to.col - from.col + 1 }, (_, i) => from.col + i);
  const name = (col: number) => sheet?.cells[cellName({ col, row: from.row })]?.raw || `Column ${colName(col)}`;
  return (
    <Box title="Sort" foot={<><Button t="ok" accent data-accent="" onClick={after((pc) => sortBy(pc, d.win, d.down, d.col))}>OK</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span>Sort by</span>
        <Select t="sort-column" label="Column" value={String(d.col)} options={columns.map((c) => ({ value: String(c), label: name(c) }))} set={(c) => change({ col: Number(c) })} />
        <span>Order</span>
        <Select t="sort-order" label="Order" value={d.down ? 'down' : 'up'} options={[{ value: 'up', label: 'A to Z, smallest first' }, { value: 'down', label: 'Z to A, largest first' }]} set={(o) => change({ down: o === 'down' })} />
      </div>
    </Box>
  );
}

export function TableDialog({ d }: { d: Of<'table'> }) {
  const { after, close } = useDialog();
  const { from, to } = parseRange(d.range);
  const fixed = (at: typeof from) => `$${colName(at.col)}$${at.row + 1}`;
  const [range, setRange] = useState(`=${fixed(from)}:${fixed(to)}`);
  const clean = range.replace(/[=$\s]/g, '').toUpperCase();
  const fits = /^[A-Z]\d{1,3}:[A-Z]\d{1,3}$/.test(clean);
  return (
    <Box title="Create Table" foot={<><Button t="ok" accent data-accent="" disabled={!fits} onClick={after((pc) => createTable(pc, d.win, clean))}>OK</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <p>Where is the data for your table?</p>
      <Field t="table-range" aria-label="Range of the table" value={range} onChange={(e) => setRange(e.target.value)} />
      <label style={{ display: 'flex', gap: 8, marginTop: 12 }}><input type="checkbox" checked readOnly /> My table has headers</label>
    </Box>
  );
}
