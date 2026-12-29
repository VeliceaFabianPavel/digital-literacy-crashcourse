import { basePc, taskbarOn } from '@lumen/content/base';
import { mail, put } from '@lumen/content/build';
import { PEOPLE } from '@lumen/content/company';
import type { Task } from '@lumen/content/types';
import { find, notify, type FileContent, type Pc } from '@lumen/sim';
import { getThing, putThing } from './db.ts';

/** Something from a task that arrives on his own practice PC. */
interface Arrival {
  task: string;
  file?: { path: string; content: FileContent };
  from: Task['from'];
  subject: string;
  text: string;
}

/** His own practice PC. It keeps what he made in the tasks and the settings that he chose. */
export async function ownPc(day: number): Promise<Pc> {
  const pc = (await getThing<Pc>('own-pc')) ?? basePc(day);
  pc.pinned = [...new Set([...pc.pinned, ...taskbarOn(day)])];
  const arrivals = (await getThing<Arrival[]>('arrivals')) ?? [];
  const news = arrivals.filter((a) => !pc.facts.includes(`arrived:${a.task}`));
  for (const a of news) {
    pc.facts.push(`arrived:${a.task}`);
    if (a.file && !find(pc.fs, a.file.path)) put(pc, a.file.path, a.file.content);
    mail(pc, { id: `own-${a.task}`, from: PEOPLE[a.from], subject: a.subject, body: [a.text] });
  }
  if (news.length) notify(pc, 'Mail', news.length === 1 ? 'New message' : `${news.length} new messages`, news.map((a) => PEOPLE[a.from].name).join(', '));
  return pc;
}

export const saveOwnPc = (pc: Pc): Promise<void> => putThing('own-pc', pc);

/** After a task: the reply of the colleague and the finished file go to his own PC. */
export async function sendToOwnPc(task: Task, pc: Pc): Promise<void> {
  const known = (await getThing<Arrival[]>('arrivals')) ?? [];
  const node = task.keep ? find(pc.fs, task.keep) : undefined;
  const arrival: Arrival = { task: task.id, from: task.from, subject: `Re: ${task.title}`, text: task.reply, ...(task.keep && node?.content && { file: { path: task.keep, content: node.content } }) };
  await putThing('arrivals', [...known.filter((a) => a.task !== task.id), arrival]);
}

/** The settings that he chose for his eyes and hands go with him into every task. */
export const ownLooks = async (): Promise<Pc['system'] | undefined> => (await getThing<Pc>('own-pc'))?.system;
