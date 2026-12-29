import { COMPETENCE_IDS, COMPETENCES, FINAL_TASKS, type Attempt, type CourseState } from '@lumen/content';
import { docOf, para, type Block, type Doc } from '@lumen/sim';
import { writeDocx } from '@lumen/sim/office/docx';
import { zipSync } from 'fflate';
import { getThing } from '../course/db.ts';
import { materialUrl } from '../pages/Real.tsx';
import { proofFor } from '../pages/Skills.tsx';
import { t } from '../text/en.ts';

export const SELF_TEST = 'https://europass.europa.eu/en/europass-tools/test-your-digital-skills';

/** One morning: the results of all its tasks. */
export interface Morning { at: string; seconds: number; results: Attempt[] }

export function mornings(course: CourseState): Morning[] {
  const all: Morning[] = [];
  for (const a of course.final) {
    const last = all.at(-1);
    if (last && !last.results.some((r) => r.task === a.task)) last.results.push(a);
    else all.push({ at: a.at, seconds: a.seconds, results: [a] });
  }
  return all;
}

export const countRight = (m: Morning): number => m.results.filter((r) => r.done).length;
export const longDate = (iso: string): string => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export interface Line { id: string; plain: string; morning: string; week: number }
export const byCompetence = (course: CourseState, m: Morning): Line[] =>
  COMPETENCE_IDS.map((id) => {
    const asked = FINAL_TASKS.filter((x) => x.competences.includes(id));
    const right = asked.filter((x) => m.results.find((r) => r.task === x.id)?.done).length;
    const morning = !asked.length ? t.report.notAsked : right === asked.length ? t.report.all : right ? t.report.part : t.report.none;
    return { id, plain: COMPETENCES[id].plain, morning, week: proofFor(course, id).length };
  });

function reportDoc(course: CourseState, m: Morning): Doc {
  const lines: Block[] = [
    para(t.report.title, 'title'),
    para(t.report.when(longDate(m.at), t.final.minutes(Math.round(m.seconds / 60)))),
    para(t.report.result(countRight(m), m.results.length)),
    para(t.report.not),
    para(t.report.tasks, 'h1'),
    ...FINAL_TASKS.flatMap((x) => {
      const r = m.results.find((a) => a.task === x.id);
      return r ? [para(`${x.title}: ${r.done ? t.report.all : t.report.none}`, 'h2'), para(r.why ?? '')] : [];
    }),
    para(t.report.competences, 'h1'),
    { kind: 'table', header: true, rows: [[t.report.competence, t.report.morning, t.report.week], ...byCompetence(course, m).map((l) => [`${l.id} ${l.plain}`, l.morning, t.report.pieces(l.week)])] },
    para(t.report.second, 'h1'),
    para(`${t.report.secondText} ${SELF_TEST}`),
  ];
  return docOf(lines);
}

const material = async (file: string): Promise<Uint8Array | undefined> => {
  const answer = await fetch(materialUrl(file));
  // A server that knows only one page answers with that page.
  const isPage = answer.headers.get('content-type')?.startsWith('text/html');
  return answer.ok && !isPage ? new Uint8Array(await answer.arrayBuffer()) : undefined;
};

/** The folder that he keeps: his CV and budget when he handed them in, else the empty ones to fill in. */
export async function endFolder(course: CourseState, m: Morning): Promise<Blob> {
  const names = t.report.file;
  const parts: [string, Uint8Array | undefined][] = [
    [names.report, writeDocx(reportDoc(course, m))],
    [names.cv, (await getThing<Uint8Array>('handed:real-cv')) ?? (await material('my-cv.docx'))],
    [names.budget, (await getThing<Uint8Array>('handed:real-budget')) ?? (await material('monthly-budget.xlsx'))],
    [names.sheet, await material('wall-sheet.pdf')],
  ];
  const files = Object.fromEntries(parts.flatMap(([name, bytes]) => (bytes ? [[name, bytes]] : [])));
  return new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}

export function saveAs(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
