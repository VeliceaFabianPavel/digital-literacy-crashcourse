import type { Block, Doc, Run } from '@lumen/sim';
import PDFDocument from 'pdfkit';

const DATE = new Date('2027-04-09T08:00:00Z');
const MARGIN = 62;
const INK = '#1d2745';

export type Pdf = InstanceType<typeof PDFDocument>;

/** A PDF as bytes. The date inside is fixed, so that the same source always gives the same file. */
export function makePdf(title: string, draw: (pdf: Pdf) => void, keywords = ''): Promise<Uint8Array> {
  const pdf = new PDFDocument({ size: 'A4', margin: MARGIN, info: { Title: title, Author: 'Lumen Bakery Supplies', Keywords: keywords, CreationDate: DATE, ModDate: DATE }, lang: 'en-GB' });
  const parts: Buffer[] = [];
  const done = new Promise<Uint8Array>((resolve, reject) => {
    pdf.on('data', (part: Buffer) => parts.push(part));
    pdf.on('end', () => resolve(new Uint8Array(Buffer.concat(parts))));
    pdf.on('error', reject);
  });
  draw(pdf);
  pdf.end();
  return done;
}

const SIZE = { title: 22, h1: 16, h2: 13, normal: 11 } as const;

function runs(pdf: Pdf, all: Run[], bold: boolean): void {
  all.forEach((run, i) => {
    const face = run.b || bold ? (run.i ? 'Helvetica-BoldOblique' : 'Helvetica-Bold') : run.i ? 'Helvetica-Oblique' : 'Helvetica';
    pdf.font(face).text(run.text, { continued: i < all.length - 1, underline: run.u ?? false });
  });
}

function table(pdf: Pdf, rows: string[][], header: boolean): void {
  const width = pdf.page.width - 2 * MARGIN;
  // Each column gets room for its longest words, and the rest of the line is shared.
  pdf.font('Helvetica-Bold').fontSize(10.5);
  const needs = (rows[0] ?? []).map((_, c) => Math.max(...rows.map((r) => pdf.widthOfString(r[c] ?? ''))) + 14);
  const spare = Math.max(0, width - needs.reduce((n, w) => n + w, 0)) / needs.length;
  const starts = needs.map((_, c) => MARGIN + needs.slice(0, c).reduce((n, w) => n + w + spare, 0));
  rows.forEach((row, r) => {
    const top = pdf.y;
    row.forEach((text, c) => {
      pdf.font(header && r === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(10.5).text(text, (starts[c] ?? MARGIN) + 4, top + 6, { width: (needs[c] ?? 0) + spare - 8, align: c > 0 && /^[€\d]/.test(rows[1]?.[c] ?? '') ? 'right' : 'left', lineBreak: false });
    });
    pdf.moveTo(MARGIN, top + 23).lineTo(MARGIN + width, top + 23).lineWidth(r === 0 ? 1 : 0.4).strokeColor(INK).stroke();
    pdf.x = MARGIN;
    pdf.y = top + 24;
  });
  pdf.moveDown(1);
}

function block(pdf: Pdf, b: Block, number: number): void {
  if (b.kind === 'break') pdf.addPage();
  else if (b.kind === 'table') table(pdf, b.rows, b.header);
  else if (b.kind === 'p') {
    pdf.fontSize(SIZE[b.style]).fillColor(INK);
    if (b.style !== 'normal') pdf.moveDown(b.style === 'title' ? 0 : 0.4);
    if (b.list) pdf.font('Helvetica').text(b.list === 'number' ? `${number}. ` : '•  ', { continued: true });
    runs(pdf, b.runs.length ? b.runs : [{ text: ' ' }], b.style !== 'normal');
    pdf.moveDown(b.style === 'normal' ? 0.5 : 0.4);
  }
}

export function drawDoc(pdf: Pdf, doc: Doc): void {
  let number = 0;
  for (const b of doc.blocks) {
    number = b.kind === 'p' && b.list === 'number' ? number + 1 : 0;
    block(pdf, b, number);
  }
}
