import { unzipSync, type UnzipFileInfo } from 'fflate';
import type { HandedIn } from '@lumen/content/types';
import { t } from '../text/en.ts';

const MB = 1024 * 1024;
const LARGEST_FILE = 20 * MB;
const LARGEST_UNPACKED = 60 * MB;
const MOST_PARTS = 2000;

/** A problem that he can fix himself. The text is shown to him. */
export class HandInError extends Error {}

/**
 * Opens a Word, Excel or zip file that he brings back. All three are zip files.
 * The file is untrusted: its size is limited before unpacking, and nothing in it is ever run.
 */
export async function readHandIn(file: File, accept: 'docx' | 'xlsx' | 'zip'): Promise<HandedIn> {
  if (!file.name.toLowerCase().endsWith(`.${accept}`)) throw new HandInError(t.real.wrongKind(accept));
  if (file.size > LARGEST_FILE) throw new HandInError(t.real.tooBig);
  let left = LARGEST_UNPACKED;
  let count = 0;
  const filter = (info: UnzipFileInfo): boolean => {
    left -= info.originalSize;
    count += 1;
    if (left < 0 || count > MOST_PARTS) throw new HandInError(t.real.tooBig);
    return !info.name.endsWith('/') && !info.name.startsWith('__MACOSX/');
  };
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return { name: file.name, bytes, parts: unzipSync(bytes, { filter }) };
  } catch (error) {
    if (error instanceof HandInError) throw error;
    throw new HandInError(t.real.broken, { cause: error });
  }
}
