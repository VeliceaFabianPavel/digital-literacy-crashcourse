import { readFileSync } from 'node:fs';
import { marker, MESSY, type MessyFile } from '@lumen/content/real/folder';
import { zipSync, type Zippable } from 'fflate';
import { drawDoc, makePdf } from './pdf.ts';
import { wordOf } from './word.ts';

const encode = (text: string) => new TextEncoder().encode(text);

function crc(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) {
    c ^= byte;
    for (let i = 0; i < 8; i += 1) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Puts a comment into a PNG picture, directly before its last part. */
function pngWith(picture: Uint8Array, comment: string): Uint8Array {
  const body = encode(`tEXtComment\0${comment}`);
  const chunk = new Uint8Array(body.length + 8);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, body.length - 4);
  chunk.set(body, 4);
  view.setUint32(body.length + 4, crc(body));
  const end = picture.length - 12;
  const all = new Uint8Array(picture.length + chunk.length);
  all.set(picture.subarray(0, end));
  all.set(chunk, end);
  all.set(picture.subarray(end), end + chunk.length);
  return all;
}

function bytesOf(file: MessyFile): Promise<Uint8Array> | Uint8Array {
  const { content } = file;
  const mark = marker(file.no);
  if ('text' in content) return encode(`${content.text}\n\n(${mark})\n`.replaceAll('\n', '\r\n'));
  if ('picture' in content) return pngWith(readFileSync(new URL(`../pictures/${content.picture}.png`, import.meta.url)), mark);
  if (file.name.endsWith('.pdf')) return makePdf(mark, (pdf) => drawDoc(pdf, content.doc), mark);
  return wordOf('', content.doc, mark);
}

export async function messyZip(): Promise<Uint8Array> {
  const files: Zippable = {};
  for (const [i, file] of MESSY.entries()) files[`Messy folder/${file.name}`] = [await bytesOf(file), { mtime: new Date(2027, i % 4, 1 + ((i * 7) % 27), 9, i) }];
  return zipSync(files);
}
