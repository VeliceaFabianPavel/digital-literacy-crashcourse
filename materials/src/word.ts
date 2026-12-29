import type { Block, Doc, Run } from '@lumen/sim';
import { AlignmentType, BorderStyle, Document, HeadingLevel, LevelFormat, Packer, PageBreak, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, type FileChild } from 'docx';
import { unzipSync, zipSync, type Zippable } from 'fflate';

const HEADING = { title: HeadingLevel.TITLE, h1: HeadingLevel.HEADING_1, h2: HeadingLevel.HEADING_2 } as const;
const ALIGN = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT } as const;
const FONT = 'Calibri';
/** The date that all practice files carry. */
export const DATE = new Date('2027-04-09T08:00:00');

const run = (r: Run): TextRun => new TextRun({ text: r.text, ...(r.b && { bold: true }), ...(r.i && { italics: true }), ...(r.u && { underline: {} }), ...(r.size && { size: r.size * 2 }) });

/** The width of the text on the page, in twentieths of a point. */
const TEXT_WIDTH = 9426;

/** A table over the whole width. `parts` says how the columns share it, for example [1, 5]. */
export function tableOf(rows: string[][], header: boolean, parts: number[] = (rows[0] ?? []).map(() => 1)): Table {
  const line = { style: BorderStyle.SINGLE, size: 4, color: '8A8F98' };
  const all = parts.reduce((n, p) => n + p, 0);
  const widths = parts.map((p) => Math.round((TEXT_WIDTH * p) / all));
  return new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: rows.map((row, r) => new TableRow({
      cantSplit: true,
      tableHeader: header && r === 0,
      children: row.map((text, c) => new TableCell({ width: { size: widths[c] ?? 0, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 100, right: 100 }, children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text, bold: header && r === 0 })] })] })),
    })),
  });
}

function block(b: Block): FileChild[] {
  if (b.kind === 'break') return [new Paragraph({ children: [new PageBreak()] })];
  if (b.kind === 'picture') return [];
  if (b.kind === 'table') return [tableOf(b.rows, b.header), new Paragraph({})];
  return [
    new Paragraph({
      children: b.runs.map(run),
      ...(b.style !== 'normal' && { heading: HEADING[b.style] }),
      ...(b.align && { alignment: ALIGN[b.align] }),
      ...(b.list === 'bullet' && { bullet: { level: 0 } }),
      ...(b.list === 'number' && { numbering: { reference: 'steps', level: 0 } }),
    }),
  ];
}

/** Writes the zip inside a Word or Excel file again with fixed dates, so that the same source always gives the same file. */
export function steady(bytes: Uint8Array, comment = ''): Uint8Array {
  const parts = unzipSync(bytes);
  const again: Zippable = {};
  for (const [path, part] of Object.entries(parts)) {
    const isCore = path === 'docProps/core.xml';
    const text = isCore ? new TextDecoder().decode(part).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, DATE.toISOString()) : '';
    again[path] = [isCore ? new TextEncoder().encode(text) : part, { mtime: DATE, ...(path === '[Content_Types].xml' && comment && { comment }) }];
  }
  return zipSync(again);
}

export async function makeWord(title: string, children: FileChild[], comment = ''): Promise<Uint8Array> {
  const heading = (size: number, before: number) => ({ run: { font: FONT, size, bold: true, color: '1D2745' }, paragraph: { spacing: { before, after: 100 }, keepNext: true } });
  const file = new Document({
    title,
    creator: 'Lumen Bakery Supplies',
    styles: { default: { document: { run: { font: FONT, size: 22 }, paragraph: { spacing: { after: 120, line: 276 } } }, title: heading(44, 0), heading1: heading(30, 260), heading2: heading(25, 200) } },
    numbering: { config: [{ reference: 'steps', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 460, hanging: 360 } } } }] }] },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1240, bottom: 1240, left: 1240, right: 1240 } } }, children }],
  });
  return steady(new Uint8Array(await Packer.toBuffer(file)), comment);
}

export const wordOf = (title: string, doc: Doc, comment = ''): Promise<Uint8Array> => makeWord(title, doc.blocks.flatMap(block), comment);
