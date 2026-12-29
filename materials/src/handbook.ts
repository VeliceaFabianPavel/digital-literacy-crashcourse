import { COMPETENCE_IDS, COMPETENCES, type CompetenceId, DAYS, REAL_TASKS } from '@lumen/content';
import { BEFORE, CALL_MINUTES, HANDBOOK, LATER, ON_THE_CALL, skillsForMentor } from '@lumen/content/mentor';
import { HeadingLevel, PageBreak, Paragraph, TextRun, type FileChild } from 'docx';
import { makeWord, tableOf } from './word.ts';

const words = (text: string) => new Paragraph({ children: [new TextRun(text)] });
const h1 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_1 });
const h2 = (text: string) => new Paragraph({ text, heading: HeadingLevel.HEADING_2 });
const list = (lines: string[]) => lines.map((text) => new Paragraph({ children: [new TextRun(text)], bullet: { level: 0 }, spacing: { after: 60 } }));
const nextPage = () => new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } });

const half = Math.ceil(COMPETENCE_IDS.length / 2);
const second = (id?: CompetenceId): string[] => (id ? [id, COMPETENCES[id].plain] : ['', '']);
const ONE_TO_REST = [6, 1.4, 2];

/** For each day: the goal, the plan of the call, questions with answers, typical mistakes, and the right results of the files. */
export function mentorHandbook(): Promise<Uint8Array> {
  const children: FileChild[] = [
    new Paragraph({ text: 'Handbook for the mentor', heading: HeadingLevel.TITLE }),
    words(`One call of ${CALL_MINUTES} minutes on each of the seven days. Read the two pages of the day before you call. You do not have to know everything: most questions have their answer here.`),
    h1('Before the first day'),
    ...list(BEFORE),
    h1('On the call'),
    ...list(ON_THE_CALL),
    h1('When something goes differently'),
    ...list(LATER),
    nextPage(),
    h1('The week'),
    tableOf([['Day', 'Subject', 'He can do this at the end'], ...DAYS.map((d) => [String(d.n), d.title, d.goal])], true, [1, 4, 8]),
    h1('The 21 competences'),
    words('The course follows DigComp 3.0 of the European Commission. The report of the assessment uses these numbers. It is not an official certificate.'),
    tableOf([['No.', 'In his words', 'No.', 'In his words'], ...COMPETENCE_IDS.slice(0, half).map((id, i) => [id, COMPETENCES[id].plain, ...second(COMPETENCE_IDS[i + half])])], true, [1, 7, 1, 7]),
  ];
  DAYS.forEach((d, i) => {
    const day = HANDBOOK[i];
    if (!day) throw new Error(`The handbook has no day ${d.n}.`);
    const real = REAL_TASKS.filter((r) => r.day === d.n).map((r) => [r.title, `${r.minutes} min`, r.extra ? 'if there is time' : 'needed']);
    children.push(
      nextPage(),
      h1(`Day ${d.n}: ${d.title}`),
      words(`Goal: ${d.goal}`),
      h2(`The call, ${CALL_MINUTES} minutes`),
      tableOf([['Minutes', 'What'], ...day.call.map(([minutes, what]) => [String(minutes), what])], true, [1, 8]),
      h2('Questions to ask'),
      tableOf([['Question', 'Answer'], ...day.ask.map(([question, answer]) => [question, answer])], true, [1, 1]),
      nextPage(),
      h2(`Day ${d.n}, typical mistakes`),
      tableOf([['What you see', 'What helps'], ...day.mistakes.map(([see, say]) => [see, say])], true, [2, 3]),
      h2('His work today'),
      tableOf([['In the practice PC', 'Time', ''], ...skillsForMentor(d.n)], true, ONE_TO_REST),
      new Paragraph({ spacing: { after: 0 } }),
      tableOf([['On his own PC', 'Time', ''], ...real], true, ONE_TO_REST),
      ...(day.files.length ? [h2('The right results'), ...list(day.files)] : []),
    );
  });
  return makeWord('Handbook for the mentor', children);
}
