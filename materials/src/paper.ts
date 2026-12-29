import { PAPER, type PaperMessage } from '@lumen/content/real/paper';
import { makePdf, type Pdf } from './pdf.ts';

const INK = '#1d2745';
const SOFT = '#515a75';
const LEFT = 56;
const PER_PAGE = 2;
const TOP = 104;

/** Squares that look like a code for a phone. No phone can read them. */
function squares(pdf: Pdf, x: number, y: number): void {
  const size = 6;
  const n = 13;
  const corner = (r: number, c: number) => (r < 5 && (c < 5 || c > n - 6)) || (r > n - 6 && c < 5);
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) if (!corner(r, c) && (r * 5 + c * 3 + r * c * c) % 7 < 3) pdf.rect(x + c * size, y + r * size, size, size).fill(INK);
  }
  for (const [r, c] of [[0, 0], [0, n - 4], [n - 4, 0]] as const) {
    pdf.rect(x + c * size + 2, y + r * size + 2, 4 * size - 4, 4 * size - 4).lineWidth(4).stroke(INK);
    pdf.rect(x + (c + 1.5) * size, y + (r + 1.5) * size, size, size).fill(INK);
  }
  pdf.rect(x - 6, y - 6, n * size + 12, n * size + 12).lineWidth(1).stroke(INK);
}

function head(pdf: Pdf, title: string, text: string): void {
  pdf.fillColor(INK).font('Helvetica-Bold').fontSize(20).text(title, LEFT, 44);
  pdf.font('Helvetica').fontSize(11).fillColor(SOFT).text(text, LEFT, pdf.y + 4, { width: pdf.page.width - 2 * LEFT });
}

function message(pdf: Pdf, m: PaperMessage, no: number, top: number, height: number): void {
  const width = pdf.page.width - 2 * LEFT;
  const x = LEFT + 16;
  const inner = width - 32;
  pdf.rect(LEFT, top, width, height).lineWidth(1).strokeColor(INK).stroke();
  pdf.fillColor(SOFT).font('Helvetica').fontSize(10).text(`${no}. ${m.kind}`, x, top + 14);
  pdf.fillColor(INK).font('Helvetica-Bold').fontSize(14).text(m.from, x, pdf.y + 6, { width: inner });
  pdf.font('Helvetica').fontSize(12).fillColor(SOFT).text(m.address, { width: inner });
  if (m.subject) pdf.fillColor(INK).font('Helvetica-Bold').fontSize(16).text(m.subject, x, pdf.y + 8, { width: inner });
  pdf.y += 8;
  for (const words of m.text) pdf.fillColor(INK).font('Helvetica').fontSize(13.5).text(words, x, pdf.y, { width: inner, paragraphGap: 7, lineGap: 2 });
  if (m.link) {
    pdf.fillColor('#1a4fb0').fontSize(13.5).text(m.link.shows, x, pdf.y + 2, { underline: true });
    pdf.fillColor(SOFT).fontSize(11.5).text(`When the pointer rests on the link, this appears: ${m.link.goes}`, x, pdf.y + 6, { width: inner });
  }
  if (m.kind === 'Paper on the car') squares(pdf, x + 6, pdf.y + 12);
  const y = top + height - 30;
  for (const [i, words] of ['Real', 'Fraud', 'I saw it because:'].entries()) {
    const at = x + i * 80;
    if (i < 2) pdf.rect(at, y - 1, 12, 12).lineWidth(1).strokeColor(INK).stroke();
    pdf.fillColor(INK).font('Helvetica').fontSize(11).text(words, i < 2 ? at + 18 : at, y);
  }
  pdf.moveTo(x + 254, y + 11).lineTo(LEFT + width - 16, y + 11).lineWidth(0.6).stroke();
}

export const phishingPaper = (): Promise<Uint8Array> =>
  makePdf('Real or fraud?', (pdf) => {
    const height = (pdf.page.height - TOP - 62 - 16) / PER_PAGE;
    PAPER.forEach((m, i) => {
      if (i % PER_PAGE === 0) {
        if (i) pdf.addPage();
        head(pdf, 'Real or fraud?', `Page ${i / PER_PAGE + 1} of ${PAPER.length / PER_PAGE}. Tick, and write down the first sign that you saw. All names are invented.`);
      }
      message(pdf, m, i + 1, TOP + (i % PER_PAGE) * (height + 16), height);
    });
    pdf.addPage();
    head(pdf, 'Answers', 'Read this only when all messages have a tick.');
    pdf.y += 14;
    PAPER.forEach((m, i) => {
      if (pdf.y > pdf.page.height - 170) pdf.addPage();
      pdf.fillColor(INK).font('Helvetica-Bold').fontSize(13).text(`${i + 1}. ${m.real ? 'Real' : 'Fraud'}. ${m.subject ?? m.from}`, LEFT, pdf.y);
      pdf.y += 3;
      for (const sign of m.signs) pdf.font('Helvetica').fontSize(11.5).text(sign, LEFT + 16, pdf.y, { width: pdf.page.width - 2 * LEFT - 16, paragraphGap: 3 });
      pdf.y += 9;
    });
  });
