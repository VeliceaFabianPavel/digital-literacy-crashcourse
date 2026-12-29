import { docOf, joinRuns, type Block, type Doc, type ParaStyle, type Paragraph, type Run } from '../doc.ts';
import { all, child, elements, encode, parseXml, textOf, type Xml } from './xml.ts';
import { pack, text, unpack, type ZipProblem } from './zipfile.ts';

export type DocxResult = { ok: true; doc: Doc; pictures: number; links: number } | { ok: false; problem: ZipProblem | 'not-word' };

const LEVELS: [RegExp, ParaStyle][] = [[/^title$/i, 'title'], [/^heading ?1$/i, 'h1'], [/^heading ?[2-9]$/i, 'h2']];

function styleNames(xml: string): Map<string, ParaStyle> {
  const map = new Map<string, ParaStyle>();
  for (const style of all(parseXml(xml), 'w:style')) {
    const id = style.attrs['w:styleId'] ?? '';
    // Word stores the built-in name in English in every language version, so this also works on a Romanian or German PC.
    const name = child(style, 'w:name')?.attrs['w:val'] ?? id;
    const hit = LEVELS.find(([pattern]) => pattern.test(name));
    if (hit) map.set(id, hit[1]);
  }
  return map;
}

const on = (props: Xml | undefined, name: string): boolean => {
  const mark = child(props, name);
  return mark !== undefined && !/^(0|false|none)$/.test(mark.attrs['w:val'] ?? '');
};

function readRun(run: Xml): Run {
  const props = child(run, 'w:rPr');
  const words = elements(run).map((c) => (c.name === 'w:t' ? textOf(c) : c.name === 'w:tab' ? '\t' : c.name === 'w:br' ? '\n' : '')).join('');
  const size = Number(child(props, 'w:sz')?.attrs['w:val'] ?? 0) / 2;
  return {
    text: words,
    ...(on(props, 'w:b') && { b: true }),
    ...(on(props, 'w:i') && { i: true }),
    ...(on(props, 'w:u') && { u: true }),
    ...(size > 0 && { size }),
  };
}

function readParagraph(p: Xml, styles: Map<string, ParaStyle>, numbered: (id: string) => 'bullet' | 'number'): Block[] {
  const props = child(p, 'w:pPr');
  const style = styles.get(child(props, 'w:pStyle')?.attrs['w:val'] ?? '') ?? 'normal';
  const list = child(child(props, 'w:numPr'), 'w:numId')?.attrs['w:val'];
  const align = child(props, 'w:jc')?.attrs['w:val'];
  const paragraph: Paragraph = {
    kind: 'p',
    style,
    runs: joinRuns(all(p, 'w:r').map(readRun)),
    ...(list && list !== '0' && { list: numbered(list) }),
    ...((align === 'center' || align === 'right') && { align }),
  };
  const breaks = all(p, 'w:br').some((b) => b.attrs['w:type'] === 'page') || on(props, 'w:pageBreakBefore');
  return breaks ? [{ kind: 'break' }, paragraph] : [paragraph];
}

export function readDocx(data: Uint8Array): DocxResult {
  const zip = unpack(data, (name) => /^word\/(document|styles|numbering)\.xml$|^word\/media\//.test(name));
  if (!zip.ok) return zip;
  const source = text(zip.files, 'word/document.xml');
  if (!source) return { ok: false, problem: 'not-word' };
  const styles = styleNames(text(zip.files, 'word/styles.xml'));
  const numbering = parseXml(text(zip.files, 'word/numbering.xml'));
  const abstract = new Map(all(numbering, 'w:abstractNum').map((n) => [n.attrs['w:abstractNumId'], child(child(n, 'w:lvl'), 'w:numFmt')?.attrs['w:val']]));
  const kinds = new Map(all(numbering, 'w:num').map((n) => [n.attrs['w:numId'], abstract.get(child(n, 'w:abstractNumId')?.attrs['w:val'])]));
  const numbered = (id: string) => (kinds.get(id) === 'bullet' ? 'bullet' : 'number');
  const root = parseXml(source);
  const body = all(root, 'w:body')[0];
  const blocks = (node: Xml | undefined): Block[] =>
    (node ? elements(node) : []).flatMap((c): Block[] => {
      if (c.name === 'w:p') return readParagraph(c, styles, numbered);
      if (c.name === 'w:tbl') {
        const rows = all(c, 'w:tr').map((row) => elements(row).filter((x) => x.name === 'w:tc').map((cell) => all(cell, 'w:p').map((p) => all(p, 'w:t').map(textOf).join('')).join('\n')));
        return [{ kind: 'table', rows, header: true }];
      }
      return c.name === 'w:sdt' ? blocks(child(c, 'w:sdtContent')) : [];
    });
  const pictures = Object.keys(zip.files).filter((n) => n.startsWith('word/media/')).length;
  return { ok: true, doc: docOf(blocks(body)), pictures, links: all(root, 'w:hyperlink').length };
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const STYLE_IDS: Record<ParaStyle, string> = { normal: 'Normal', title: 'Title', h1: 'Heading1', h2: 'Heading2' };

const styleXml = (id: string, name: string, size: number, bold: boolean, before: number, after: number) =>
  `<w:style w:type="paragraph" ${id === 'Normal' ? 'w:default="1" ' : ''}w:styleId="${id}"><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:qFormat/><w:pPr>${id === 'Normal' ? '' : '<w:keepNext/>'}<w:spacing w:before="${before}" w:after="${after}"/>${id.startsWith('Heading') ? `<w:outlineLvl w:val="${Number(id.at(-1)) - 1}"/>` : ''}</w:pPr><w:rPr>${bold ? '<w:b/>' : ''}<w:sz w:val="${size * 2}"/></w:rPr></w:style>`;

const STYLES = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos" w:cs="Arial"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault></w:docDefaults>${styleXml('Normal', 'Normal', 11, false, 0, 160)}${styleXml('Title', 'Title', 26, false, 0, 80)}${styleXml('Heading1', 'heading 1', 16, true, 320, 80)}${styleXml('Heading2', 'heading 2', 13, true, 200, 60)}<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/></w:style></w:styles>`;

const level = (id: number, format: string, mark: string) =>
  `<w:abstractNum w:abstractNumId="${id}"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${mark}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`;
const NUMBERING = `${HEAD}<w:numbering ${W}>${level(0, 'bullet', '•')}${level(1, 'decimal', '%1.')}<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;

function runXml(run: Run): string {
  const props = `${run.b ? '<w:b/>' : ''}${run.i ? '<w:i/>' : ''}${run.u ? '<w:u w:val="single"/>' : ''}${run.size ? `<w:sz w:val="${run.size * 2}"/>` : ''}`;
  return `<w:r>${props && `<w:rPr>${props}</w:rPr>`}<w:t xml:space="preserve">${encode(run.text)}</w:t></w:r>`;
}

function blockXml(block: Block): string {
  switch (block.kind) {
    case 'p': {
      const list = block.list ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${block.list === 'bullet' ? 1 : 2}"/></w:numPr>` : '';
      const align = block.align && block.align !== 'left' ? `<w:jc w:val="${block.align}"/>` : '';
      return `<w:p><w:pPr><w:pStyle w:val="${STYLE_IDS[block.style]}"/>${list}${align}</w:pPr>${block.runs.map(runXml).join('')}</w:p>`;
    }
    case 'break':
      return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    case 'picture':
      return `<w:p><w:r><w:rPr><w:i/></w:rPr><w:t>${encode(`[Picture: ${block.alt}]`)}</w:t></w:r></w:p>`;
    case 'table': {
      const width = Math.floor(9000 / Math.max(1, block.rows[0]?.length ?? 1));
      const side = (name: string) => `<w:${name} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`;
      const rows = block.rows.map((row, r) => `<w:tr>${row.map((cell) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/></w:tcPr><w:p>${runXml({ text: cell, ...(block.header && r === 0 && { b: true }) })}</w:p></w:tc>`).join('')}</w:tr>`);
      return `<w:tbl><w:tblPr><w:tblW w:w="9000" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(side).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${(block.rows[0] ?? []).map(() => `<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl><w:p/>`;
    }
  }
}

export function writeDocx(doc: Doc): Uint8Array {
  const type = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return pack({
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${type}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${type}.numbering+xml"/></Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${rel}/numbering" Target="numbering.xml"/></Relationships>`,
    'word/document.xml': `${HEAD}<w:document ${W}><w:body>${doc.blocks.map(blockXml).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1304" w:right="1304" w:bottom="1304" w:left="1304" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    'word/styles.xml': STYLES,
    'word/numbering.xml': NUMBERING,
  });
}
