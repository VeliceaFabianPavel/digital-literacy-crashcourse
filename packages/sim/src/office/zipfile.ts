import { unzipSync, zipSync, strFromU8, strToU8, type UnzipFileInfo } from 'fflate';

export const MAX_FILE = 10 * 1024 * 1024;
const MAX_ENTRIES = 1500;
const MAX_UNPACKED = 60 * 1024 * 1024;

export type ZipProblem = 'too-big' | 'too-many' | 'not-a-zip' | 'locked';
export type Unpacked = { ok: true; files: Record<string, Uint8Array> } | { ok: false; problem: ZipProblem };

/** Unpacks a file from outside. Limits are checked before anything is unpacked, and nothing in it is ever run. */
export function unpack(data: Uint8Array, wanted: (name: string) => boolean = () => true): Unpacked {
  if (data.length > MAX_FILE) return { ok: false, problem: 'too-big' };
  // An Office file with a password is not a zip; it starts with the old OLE signature.
  if (data[0] === 0xd0 && data[1] === 0xcf) return { ok: false, problem: 'locked' };
  if (data[0] !== 0x50 || data[1] !== 0x4b) return { ok: false, problem: 'not-a-zip' };
  let count = 0;
  let size = 0;
  let problem: ZipProblem | null = null;
  const filter = (file: UnzipFileInfo): boolean => {
    count += 1;
    if (count > MAX_ENTRIES) problem = 'too-many';
    if (!problem && wanted(file.name)) {
      size += file.originalSize;
      if (size > MAX_UNPACKED) problem = 'too-big';
      return !problem;
    }
    return false;
  };
  try {
    const files = unzipSync(data, { filter });
    return problem ? { ok: false, problem } : { ok: true, files };
  } catch {
    return { ok: false, problem: 'not-a-zip' };
  }
}

export const text = (files: Record<string, Uint8Array>, name: string): string => {
  const data = files[name];
  return data ? strFromU8(data) : '';
};

export const pack = (files: Record<string, string | Uint8Array>): Uint8Array =>
  zipSync(Object.fromEntries(Object.entries(files).map(([name, data]) => [name, typeof data === 'string' ? strToU8(data) : data])), { level: 6 });
