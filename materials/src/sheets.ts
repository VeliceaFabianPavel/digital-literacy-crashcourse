import { DAYS, WALL, WALL_NUMBERS } from '@lumen/content/days/info';
import { makePdf, type Pdf } from './pdf.ts';

const INK = '#1d2745';
const SOFT = '#515a75';
const TAGS = ['#2f62b0', '#2c7a4b', '#c65a11', '#b3261e', '#ffffff', '#f2c200', '#7a4a21'];
const LEFT = 56;

/** The bread tag with the number of the day, as in the course. */
function tag(pdf: Pdf, day: number, x: number, y: number): void {
  pdf.save().translate(x, y).scale(0.85);
  pdf.path('M6 6h16v13a8 8 0 0 0 16 0V6h16l3 8v44l-6 7H9l-6-7V14z').lineWidth(2).fillAndStroke(TAGS[day - 1] ?? INK, INK);
  pdf.fillColor(day === 5 || day === 6 ? INK : '#ffffff').font('Helvetica-Bold').fontSize(24).text(String(day), 0, 36, { width: 60, align: 'center' });
  pdf.restore();
}

/** One line. The part before the colon is what he looks for, so it is bold. */
function line(pdf: Pdf, text: string, size: number, width: number): void {
  const [first = '', ...rest] = text.split(': ');
  const top = pdf.y;
  pdf.moveTo(LEFT, top - 6).lineTo(LEFT + width, top - 6).lineWidth(0.4).strokeColor('#b9c1c6').stroke();
  pdf.fillColor(INK).fontSize(size);
  if (rest.length) pdf.font('Helvetica-Bold').text(`${first}:  `, LEFT, top, { width, continued: true }).font('Helvetica').text(rest.join(': '));
  else pdf.font('Helvetica').text(first, LEFT, top, { width });
  pdf.y += 9;
}

export const cheatSheet = (n: number) => (): Promise<Uint8Array> => {
  const day = DAYS.find((d) => d.n === n);
  if (!day) throw new Error(`There is no day ${n}.`);
  return makePdf(`Cheat sheet, day ${n}: ${day.title}`, (pdf) => {
    const width = pdf.page.width - 2 * LEFT;
    tag(pdf, n, LEFT, 48);
    pdf.fillColor(INK).font('Helvetica-Bold').fontSize(27).text(day.title, LEFT + 68, 56, { width: width - 68 });
    pdf.font('Helvetica').fontSize(11).fillColor(SOFT).text(`Day ${n}. Keep this page beside the keyboard.`, LEFT + 68);
    pdf.y = Math.max(128, pdf.y + 18);
    for (const part of day.sheet) {
      pdf.fillColor(INK).font('Helvetica-Bold').fontSize(15).text(part.heading, LEFT, pdf.y);
      pdf.y += 12;
      for (const l of part.lines) line(pdf, l, 12, width);
      pdf.y += 10;
    }
  });
};

/** The page for the wall: two columns, large letters, and lines for telephone numbers. */
export const wallSheet = (): Promise<Uint8Array> =>
  makePdf('For the wall beside the desk', (pdf) => {
    const gap = 26;
    const width = (pdf.page.width - 2 * LEFT - gap) / 2;
    pdf.fillColor(INK).font('Helvetica-Bold').fontSize(27).text('Stop, look, then click', LEFT, 48);
    const top = 100;
    const half = Math.ceil(WALL.length / 2);
    [WALL.slice(0, half), WALL.slice(half)].forEach((parts, column) => {
      const x = LEFT + column * (width + gap);
      pdf.y = top;
      for (const part of parts) {
        pdf.rect(x, pdf.y, width, 26).fill(INK);
        pdf.fillColor('#ffffff').font('Helvetica-Bold').fontSize(14).text(part.heading, x + 9, pdf.y + 7);
        pdf.y += 10;
        for (const words of part.lines) {
          const [first = '', ...rest] = words.split(': ');
          const y = pdf.y;
          pdf.fillColor(INK).fontSize(13.5).font('Helvetica-Bold').text(rest.length ? `${first}:` : first, x, y, { width });
          if (rest.length) pdf.font('Helvetica').text(rest.join(': '), x, pdf.y + 1, { width });
          pdf.y += 8;
        }
        pdf.y += 10;
      }
    });
    const bottom = pdf.page.height - 170;
    pdf.moveTo(LEFT, bottom).lineTo(pdf.page.width - LEFT, bottom).lineWidth(1.5).strokeColor(INK).stroke();
    pdf.font('Helvetica-Bold').fontSize(14).fillColor(INK).text('Numbers to call', LEFT, bottom + 12);
    WALL_NUMBERS.forEach((name, i) => {
      const x = LEFT + (i % 2) * (width + gap);
      const y = bottom + 46 + Math.floor(i / 2) * 34;
      pdf.font('Helvetica').fontSize(12.5).text(name, x, y);
      pdf.moveTo(x + 104, y + 13).lineTo(x + width, y + 13).lineWidth(0.6).stroke();
    });
  });
