import {
  ArrowAutofitWidth20Regular, ArrowDownload16Regular, ArrowSort16Regular, Autosum20Regular, Checkmark16Regular, ClipboardPaste16Regular, Copy16Regular, CurrencyDollarEuro16Regular, Cut16Regular,
  DataBarVertical20Regular, DataLine20Regular, DataPie20Regular, Filter16Regular, FilterDismiss16Regular, MathFormula16Regular, PaintBucket16Regular, Table16Regular, TableDeleteRow16Regular,
  TableFreezeColumnAndRow20Regular, TableInsertRow16Regular, TextAlignCenter16Regular, TextAlignLeft16Regular, TextAlignRight16Regular, TextBold16Regular, TextNumberFormat20Regular,
  TextSortAscending16Regular, TextSortDescending16Regular,
} from '@fluentui/react-icons';
import {
  addSheet, askSort, askTable, autofit, autoSum, cellName, changeSheet, colName, copyRange, deleteLine, fillTo, insertChart, insertLine, parseCell, parseRange, pasteRange, selectCell, sortBy, switchFilter,
  type Cell, type NumberFormat, type Pc, type Quick, type Results, type Sheet, type SheetData,
} from '@lumen/sim';
import type { MenuEntry } from '../../ui.tsx';
import { DropTool, Group, PanelTool, Tool } from '../office/Frame.tsx';
import css from './sheet.module.css';

const FORMATS: { format: NumberFormat; name: string }[] = [{ format: 'general', name: 'General' }, { format: 'number', name: 'Number' }, { format: 'currency', name: 'Currency' }, { format: 'date', name: 'Short Date' }, { format: 'percent', name: 'Percentage' }, { format: 'text', name: 'Text' }];
const FILLS: { name: string; color: string | null }[] = [{ name: 'Yellow', color: '#fff2b3' }, { name: 'Green', color: '#d5ecd4' }, { name: 'Blue', color: '#d6e8f8' }, { name: 'Orange', color: '#fbdcc4' }, { name: 'No Fill', color: null }];
const QUICK: { name: Quick; label: string }[] = [{ name: 'SUM', label: 'Sum' }, { name: 'AVERAGE', label: 'Average' }, { name: 'COUNT', label: 'Count Numbers' }, { name: 'MAX', label: 'Max' }, { name: 'MIN', label: 'Min' }];

interface Work {
  id: string;
  data: SheetData;
  sheet: Sheet;
  results: Results;
  shown: (cell: string) => string;
  /** Finishes the open entry first, and does nothing when that entry has a mistake. */
  run: (make: (pc: Pc) => void) => () => void;
  style: (next: Partial<Omit<Cell, 'raw'>>) => () => void;
  change: (make: (data: SheetData) => void) => void;
  notPart: (name: string) => () => void;
}

export function ribbonOf({ id, data, sheet, results, shown, run, style, change, notPart }: Work) {
  const range = parseRange(data.range);
  const corner = parseCell(data.cell);
  const cell = sheet.cells[data.cell];
  const rows = (make: (s: Sheet) => Sheet) => run((pc) => changeSheet(pc, id, make));
  const lines = <T,>(count: number, start: T, make: (s: T) => T): T => Array.from({ length: count }).reduce<T>((s) => make(s), start);
  const [tall, wide] = [range.to.row - range.from.row + 1, range.to.col - range.from.col + 1];
  const insertRows = rows((s) => lines(tall, s, (x) => insertLine(x, 'row', range.from.row)));
  const insertCols = rows((s) => lines(wide, s, (x) => insertLine(x, 'col', range.from.col)));
  const deleteRows = rows((s) => lines(tall, s, (x) => deleteLine(x, 'row', range.from.row)));
  const deleteCols = rows((s) => lines(wide, s, (x) => deleteLine(x, 'col', range.from.col)));
  const fit = rows((s) => Array.from({ length: wide }, (_, i) => colName(range.from.col + i)).reduce((x, col) => autofit(x, col, shown), s));
  const clearFilter = rows((s) => (s.filter ? { ...s, filter: { ...s.filter, off: {} } } : s));
  const sums: MenuEntry[] = QUICK.map((q) => ({ label: q.label, on: run((pc) => autoSum(pc, id, q.name)) }));
  const numbers = typeof results.value(sheet.name, cellName({ col: corner.col, row: corner.row === range.from.row ? corner.row + 1 : corner.row })) === 'number';
  const [upWords, downWords] = numbers ? ['Sort Smallest to Largest', 'Sort Largest to Smallest'] : ['Sort A to Z', 'Sort Z to A'];
  const sortUp = run((pc) => sortBy(pc, id, false));
  const sortDown = run((pc) => sortBy(pc, id, true));
  const autosum = <DropTool t="autosum" label="AutoSum" icon={<Autosum20Regular />} entries={sums} />;
  return {
    Home: (
      <>
        <Group name="Clipboard">
          <Tool t="paste" label="Paste" keys="Ctrl+V" icon={<ClipboardPaste16Regular />} on={run((pc) => pasteRange(pc, id))} />
          <Tool t="cut" label="Cut" keys="Ctrl+X" icon={<Cut16Regular />} on={run((pc) => copyRange(pc, id, true))} />
          <Tool t="copy" label="Copy" keys="Ctrl+C" icon={<Copy16Regular />} on={run((pc) => copyRange(pc, id))} />
        </Group>
        <Group name="Font">
          <Tool t="bold" label="Bold" keys="Ctrl+B" pressed={Boolean(cell?.bold)} icon={<TextBold16Regular />} on={style({ bold: !cell?.bold })} />
          <PanelTool t="fill-color" label="" icon={<PaintBucket16Regular aria-label="Fill Color" />}>{(close) => <div className={css.swatches}>{FILLS.map((f) => <button key={f.name} type="button" data-t={`fill:${f.name}`} aria-label={f.name} title={f.name} style={{ background: f.color ?? '#fff' }} onClick={() => { close(); style({ fill: f.color ?? '' })(); }}>{f.color ? null : '×'}</button>)}</div>}</PanelTool>
        </Group>
        <Group name="Alignment">
          <Tool t="align-left" label="Align Left" pressed={cell?.align === 'left'} icon={<TextAlignLeft16Regular />} on={style({ align: 'left' })} />
          <Tool t="align-center" label="Center" pressed={cell?.align === 'center'} icon={<TextAlignCenter16Regular />} on={style({ align: 'center' })} />
          <Tool t="align-right" label="Align Right" pressed={cell?.align === 'right'} icon={<TextAlignRight16Regular />} on={style({ align: 'right' })} />
        </Group>
        <Group name="Number">
          <DropTool t="number-format" label={FORMATS.find((f) => f.format === (cell?.format ?? 'general'))?.name ?? 'General'} icon={<TextNumberFormat20Regular />} entries={FORMATS.map((f) => ({ label: f.name, t: `format-${f.format}`, checked: (cell?.format ?? 'general') === f.format, on: style({ format: f.format }) }))} />
          <Tool t="currency" label="Accounting Number Format" icon={<CurrencyDollarEuro16Regular />} on={style({ format: 'currency' })} />
        </Group>
        <Group name="Styles"><Tool t="format-table" label="Format as Table" icon={<Table16Regular />} on={run((pc) => askTable(pc, id))} /></Group>
        <Group name="Cells">
          <DropTool t="cells-insert" label="Insert" words={false} icon={<TableInsertRow16Regular />} entries={[{ label: 'Insert Sheet Rows', on: insertRows }, { label: 'Insert Sheet Columns', on: insertCols }, { label: 'Insert Sheet', on: run((pc) => addSheet(pc, id)) }]} />
          <DropTool t="cells-delete" label="Delete" words={false} icon={<TableDeleteRow16Regular />} entries={[{ label: 'Delete Sheet Rows', on: deleteRows }, { label: 'Delete Sheet Columns', on: deleteCols }]} />
          <DropTool t="cells-format" label="Format" words={false} icon={<ArrowAutofitWidth20Regular />} entries={[{ label: 'AutoFit Column Width', on: fit }, { label: 'Column Width…', on: notPart('Column Width') }, { label: 'Row Height…', on: notPart('Row Height') }]} />
        </Group>
        <Group name="Editing">
          {autosum}
          <DropTool t="fill" label="Fill" words={false} icon={<ArrowDownload16Regular />} entries={[{ label: 'Down', keys: 'Ctrl+D', on: run((pc) => { selectCell(pc, id, cellName(range.from), cellName({ col: range.to.col, row: range.from.row })); fillTo(pc, id, cellName(range.to)); }) }, { label: 'Series…', on: notPart('Series') }]} />
          <DropTool t="sort-filter" label="Sort & Filter" icon={<ArrowSort16Regular />} entries={[{ label: upWords, icon: <TextSortAscending16Regular />, on: sortUp }, { label: downWords, icon: <TextSortDescending16Regular />, on: sortDown }, { label: 'Custom Sort…', on: run((pc) => askSort(pc, id)) }, 'line', { label: 'Filter', keys: 'Ctrl+Shift+L', icon: <Filter16Regular />, checked: Boolean(sheet.filter), on: run((pc) => switchFilter(pc, id)) }, { label: 'Clear', off: !sheet.filter, on: clearFilter }]} />
        </Group>
      </>
    ),
    Insert: (
      <>
        <Group name="Tables">
          <Tool t="pivot" label="PivotTable" words icon={<Table16Regular />} on={notPart('PivotTable')} />
          <Tool t="insert-table" label="Table" words keys="Ctrl+T" icon={<Table16Regular />} on={run((pc) => askTable(pc, id))} />
        </Group>
        <Group name="Charts">
          <Tool t="chart-recommended" label="Recommended Charts" words icon={<DataBarVertical20Regular />} on={notPart('Recommended Charts')} />
          <Tool t="chart-column" label="Column Chart" words icon={<DataBarVertical20Regular />} on={run((pc) => insertChart(pc, id, 'column'))} />
          <Tool t="chart-line" label="Line Chart" words icon={<DataLine20Regular />} on={run((pc) => insertChart(pc, id, 'line'))} />
          <Tool t="chart-pie" label="Pie Chart" words icon={<DataPie20Regular />} on={run((pc) => insertChart(pc, id, 'pie'))} />
        </Group>
      </>
    ),
    Formulas: (
      <>
        <Group name="Function Library"><Tool t="insert-function" label="Insert Function" words icon={<MathFormula16Regular />} on={notPart('Insert Function')} />{autosum}</Group>
        <Group name="Formula Auditing"><Tool t="show-formulas" label="Show Formulas" words pressed={data.panel === 'formulas'} icon={<MathFormula16Regular />} on={() => change((d) => { d.panel = d.panel === 'formulas' ? null : 'formulas'; })} /></Group>
      </>
    ),
    Data: (
      <>
        <Group name="Sort & Filter">
          <Tool t="sort-up" label={upWords ?? ''} icon={<TextSortAscending16Regular />} on={sortUp} />
          <Tool t="sort-down" label={downWords ?? ''} icon={<TextSortDescending16Regular />} on={sortDown} />
          <Tool t="sort" label="Sort" words icon={<ArrowSort16Regular />} on={run((pc) => askSort(pc, id))} />
          <Tool t="filter" label="Filter" words keys="Ctrl+Shift+L" pressed={Boolean(sheet.filter)} icon={<Filter16Regular />} on={run((pc) => switchFilter(pc, id))} />
          <Tool t="clear-filter" label="Clear" words off={!Object.keys(sheet.filter?.off ?? {}).length} icon={<FilterDismiss16Regular />} on={clearFilter} />
        </Group>
        <Group name="Data Tools"><Tool t="text-to-columns" label="Text to Columns" words icon={<Table16Regular />} on={notPart('Text to Columns')} /><Tool t="validation" label="Data Validation" words icon={<Checkmark16Regular />} on={notPart('Data Validation')} /></Group>
      </>
    ),
    View: <Group name="Window"><DropTool t="freeze" label="Freeze Panes" icon={<TableFreezeColumnAndRow20Regular />} entries={[
      sheet.topRow ? { label: 'Unfreeze Panes', on: run((pc) => changeSheet(pc, id, (s) => ({ ...s, topRow: false }))) } : { label: 'Freeze Panes', on: notPart('Freezing at a cell') },
      { label: 'Freeze Top Row', on: run((pc) => changeSheet(pc, id, (s) => ({ ...s, topRow: true }))) },
      { label: 'Freeze First Column', on: notPart('Freeze First Column') },
    ]} /></Group>,
  };
}
