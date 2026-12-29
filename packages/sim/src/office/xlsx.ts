import type { Book, Cell, Sheet } from '../sheet/book.ts';
import { DEFAULT_WIDTH, emptySheet } from '../sheet/book.ts';
import { calculate } from '../sheet/calc.ts';
import { shiftFormula } from '../sheet/parse.ts';
import { colIndex, colName, parseCell } from '../sheet/refs.ts';
import { formatDate, isError, readEntry, type ErrorCode, type NumberFormat, type Value } from '../sheet/values.ts';
import { all, child, elements, encode, parseXml, textOf, type Xml } from './xml.ts';
import { pack, text, unpack, type ZipProblem } from './zipfile.ts';

export type XlsxResult = { ok: true; book: Book } | { ok: false; problem: ZipProblem | 'not-excel' };

const DATE_IDS = new Set([14, 15, 16, 17, 22]);

function readFormats(xml: string): NumberFormat[] {
  const root = parseXml(xml);
  const custom = new Map(all(root, 'numFmt').map((f) => [Number(f.attrs.numFmtId), f.attrs.formatCode ?? '']));
  const cellXfs = all(root, 'cellXfs')[0];
  return (cellXfs ? elements(cellXfs) : []).map((xf) => {
    const id = Number(xf.attrs.numFmtId ?? 0);
    const code = (custom.get(id) ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, (m) => (/[€$£]|lei|ron|eur/i.test(m) ? '€' : ''));
    if (/[€$£]/.test(code) || (id >= 5 && id <= 8) || id === 42 || id === 44) return 'currency';
    if (id === 9 || id === 10 || code.includes('%')) return 'percent';
    if (DATE_IDS.has(id) || /[dy]/i.test(code)) return 'date';
    if (id === 49) return 'text';
    return id >= 1 && id <= 4 ? 'number' : /0/.test(code) ? 'number' : 'general';
  });
}

function savedValue(c: Xml, strings: string[]): Value {
  const v = child(c, 'v');
  const type = c.attrs.t ?? 'n';
  if (type === 'inlineStr') return textOf(child(c, 'is'));
  if (!v) return null;
  const raw = textOf(v);
  if (type === 's') return strings[Number(raw)] ?? '';
  if (type === 'str') return raw;
  if (type === 'b') return raw === '1';
  if (type === 'e') return { error: raw as ErrorCode };
  return Number(raw);
}

function rawText(value: Value, format: NumberFormat): string {
  if (value === null) return '';
  if (isError(value)) return value.error;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return format === 'date' && value > 0 ? formatDate(value) : format === 'percent' ? `${Number((value * 100).toFixed(6))}%` : String(value);
  // A text that looks like a number must stay a text.
  return typeof readEntry(value).value === 'string' || value === '' ? value : `'${value}`;
}

function readSheet(name: string, xml: string, strings: string[], formats: NumberFormat[]): Sheet {
  const sheet = emptySheet(name);
  const root = parseXml(xml);
  const shared = new Map<string, { formula: string; col: number; row: number }>();
  for (const col of all(root, 'col')) {
    for (let i = Number(col.attrs.min); i <= Math.min(Number(col.attrs.max), 60); i += 1) sheet.widths[colName(i - 1)] = Number(col.attrs.width ?? DEFAULT_WIDTH);
  }
  for (const c of all(root, 'c')) {
    const at = c.attrs.r;
    if (!at) continue;
    const format = formats[Number(c.attrs.s ?? 0)] ?? 'general';
    const saved = savedValue(c, strings);
    const f = child(c, 'f');
    let raw = rawText(saved, format);
    if (f) {
      const { col, row } = parseCell(at);
      const id = f.attrs.si ?? '';
      const own = textOf(f);
      const master = shared.get(id);
      if (f.attrs.t === 'shared' && own) shared.set(id, { formula: `=${own}`, col, row });
      raw = own ? `=${own}` : master ? shiftFormula(master.formula, col - master.col, row - master.row) : raw;
    }
    if (raw === '' && format === 'general') continue;
    const cell: Cell = { raw, saved, ...(format !== 'general' && { format }) };
    sheet.cells[at] = cell;
  }
  const filter = all(root, 'autoFilter')[0];
  if (filter?.attrs.ref) sheet.filter = { range: filter.attrs.ref, off: {} };
  return sheet;
}

const relations = (files: Record<string, Uint8Array>, part: string): Map<string, { target: string; type: string }> => {
  const slash = part.lastIndexOf('/');
  const folder = part.slice(0, slash);
  const xml = text(files, `${folder}/_rels/${part.slice(slash + 1)}.rels`);
  return new Map(
    all(parseXml(xml), 'Relationship').map((r) => {
      const target = r.attrs.Target ?? '';
      const parts = target.startsWith('/') ? [] : folder.split('/');
      for (const step of target.split('/').filter(Boolean)) {
        if (step === '..') parts.pop();
        else parts.push(step);
      }
      return [r.attrs.Id ?? '', { target: parts.join('/'), type: r.attrs.Type?.split('/').at(-1) ?? '' }];
    }),
  );
};

export function readXlsx(data: Uint8Array): XlsxResult {
  const zip = unpack(data, (name) => name.startsWith('xl/') && /\.(xml|rels)$/.test(name));
  if (!zip.ok) return zip;
  const { files } = zip;
  const workbook = text(files, 'xl/workbook.xml');
  if (!workbook) return { ok: false, problem: 'not-excel' };
  const strings = all(parseXml(text(files, 'xl/sharedStrings.xml')), 'si').map((si) =>
    elements(si).flatMap((c) => (c.name === 't' ? [textOf(c)] : c.name === 'r' ? [textOf(child(c, 't'))] : [])).join(''),
  );
  const formats = readFormats(text(files, 'xl/styles.xml'));
  const targets = relations(files, 'xl/workbook.xml');
  const sheets = all(parseXml(workbook), 'sheet').flatMap((s) => {
    const part = targets.get(s.attrs['r:id'] ?? '')?.target;
    if (!part || !files[part]) return [];
    const sheet = readSheet(s.attrs.name ?? 'Sheet1', text(files, part), strings, formats);
    for (const { target, type } of relations(files, part).values()) {
      if (type === 'table') {
        const table = all(parseXml(text(files, target)), 'table')[0];
        if (table?.attrs.ref) sheet.tables.push({ name: table.attrs.displayName ?? table.attrs.name ?? 'Table1', range: table.attrs.ref });
      }
      if (type === 'drawing') {
        for (const chart of relations(files, target).values()) {
          if (chart.type !== 'chart') continue;
          // Excel writes c:title, some other programs write title.
          const xml = parseXml(text(files, chart.target).replace(/(<\/?)c:/g, '$1'));
          const kind = all(xml, 'pieChart').length ? 'pie' : all(xml, 'lineChart').length ? 'line' : 'column';
          const refs = all(xml, 'f').map((f) => textOf(f).split('!').at(-1)?.replaceAll('$', '') ?? '');
          const title = all(xml, 'title')[0];
          sheet.charts.push({ id: chart.target, kind, range: refs.at(-1) ?? '', title: title ? all(title, 'a:t').map(textOf).join('') : '', at: { col: 0, row: 0 } });
        }
      }
    }
    return [sheet];
  });
  return sheets.length ? { ok: true, book: { sheets } } : { ok: false, problem: 'not-excel' };
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const FORMAT_ORDER: NumberFormat[] = ['general', 'number', 'currency', 'percent', 'date', 'text'];
const FORMAT_IDS: Record<NumberFormat, number> = { general: 0, number: 4, currency: 164, percent: 9, date: 14, text: 49 };

const STYLES = `${HEAD}<styleSheet ${MAIN}><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;€&quot;#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Aptos Narrow"/></font><font><b/><sz val="11"/><name val="Aptos Narrow"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${FORMAT_ORDER.length * 2}">${[0, 1].map((font) => FORMAT_ORDER.map((f) => `<xf numFmtId="${FORMAT_IDS[f]}" fontId="${font}" applyNumberFormat="1" applyFont="1"/>`).join('')).join('')}</cellXfs></styleSheet>`;

function cellXml(name: string, cell: Cell, value: Value): string {
  const style = FORMAT_ORDER.indexOf(cell.format ?? 'general') + (cell.bold ? FORMAT_ORDER.length : 0);
  const formula = cell.raw.startsWith('=') ? `<f>${encode(cell.raw.slice(1))}</f>` : '';
  if (value === null) return `<c r="${name}" s="${style}">${formula}</c>`;
  if (isError(value)) return `<c r="${name}" s="${style}" t="e">${formula}<v>${encode(value.error)}</v></c>`;
  if (typeof value === 'boolean') return `<c r="${name}" s="${style}" t="b">${formula}<v>${value ? 1 : 0}</v></c>`;
  if (typeof value === 'number') return `<c r="${name}" s="${style}">${formula}<v>${value}</v></c>`;
  if (formula) return `<c r="${name}" s="${style}" t="str">${formula}<v>${encode(value)}</v></c>`;
  return `<c r="${name}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${encode(value)}</t></is></c>`;
}

export function writeXlsx(book: Book, today: number): Uint8Array {
  const results = calculate(book, today);
  const files: Record<string, string> = {
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${book.sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${book.sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${book.sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/workbook.xml': `${HEAD}<workbook ${MAIN} xmlns:r="${REL}"><bookViews><workbookView/></bookViews><sheets>${book.sheets.map((s, i) => `<sheet name="${encode(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`,
    'xl/styles.xml': STYLES,
  };
  book.sheets.forEach((sheet, i) => {
    const rows = new Map<number, string[]>();
    for (const name of Object.keys(sheet.cells).sort((a, b) => parseCell(a).row - parseCell(b).row || parseCell(a).col - parseCell(b).col)) {
      const cell = sheet.cells[name] as Cell;
      const { row } = parseCell(name);
      rows.set(row, [...(rows.get(row) ?? []), cellXml(name, cell, results.value(sheet.name, name))]);
    }
    const widths = Object.entries(sheet.widths).sort((a, b) => colIndex(a[0]) - colIndex(b[0])).map(([col, w]) => `<col min="${colIndex(col) + 1}" max="${colIndex(col) + 1}" width="${w}" customWidth="1"/>`).join('');
    files[`xl/worksheets/sheet${i + 1}.xml`] = `${HEAD}<worksheet ${MAIN}>${sheet.topRow ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ''}${widths && `<cols>${widths}</cols>`}<sheetData>${[...rows].map(([row, cells]) => `<row r="${row + 1}">${cells.join('')}</row>`).join('')}</sheetData>${sheet.filter ? `<autoFilter ref="${sheet.filter.range}"/>` : ''}</worksheet>`;
  });
  return pack(files);
}

