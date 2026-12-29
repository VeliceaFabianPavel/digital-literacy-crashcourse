import { z } from 'zod';
import { COMPETENCE_IDS } from './competences.ts';
import { DAYS, SKILLS } from './days/index.ts';
import { FINAL } from './final.ts';
import { TERMS, termKey } from './glossary.ts';
import { REAL_TASKS } from './real/index.ts';

const WORDS_PER_SCREEN = 150;
const wordsIn = (text: string): number => text.split(/\s+/).filter(Boolean).length;
const LINK = /\[\[(.+?)\]\]/g;
/** Words that the brief forbids, because they promise and do not explain. */
const EMPTY_WORDS = /\b(unlock|seamless|journey|empower|dive into|amazing|effortless|game.?changer|leverage)\b/i;

const plainText = z.string().min(1).refine((s) => !EMPTY_WORDS.test(s), { error: (issue) => `This text uses an empty word: "${issue.input}"` });
/** The error values of a spreadsheet, such as #VALUE!, are names and not shouting. */
const ERROR_VALUES = /#(VALUE|DIV\/0|REF|NUM|NULL)!/g;
const instruction = plainText.refine((s) => !s.replace(ERROR_VALUES, '').includes('!'), { error: 'An instruction has no exclamation mark.' });
const competence = z.enum(COMPETENCE_IDS as [string, ...string[]]);
const competences = z.array(competence).min(1);
const test = z.custom<(...args: never[]) => unknown>((f) => typeof f === 'function');
const target = z.string().min(1);

const action = z.discriminatedUnion('do', [
  z.object({ do: z.enum(['click', 'double', 'right', 'hover']), t: target, ctrl: z.boolean().optional(), shift: z.boolean().optional() }),
  z.object({ do: z.literal('type'), t: target, text: z.string(), add: z.boolean().optional(), enter: z.boolean().optional() }),
  z.object({ do: z.literal('write'), t: target, text: z.string().min(1) }),
  z.object({ do: z.literal('press'), keys: z.string().min(1), t: target.optional() }),
  z.object({ do: z.literal('drag'), t: target, to: target }),
  z.object({ do: z.literal('select'), t: target, text: z.string().min(1) }),
  z.object({ do: z.literal('slide'), t: target, value: z.number() }),
  z.object({ do: z.literal('wait'), ms: z.number().positive() }),
]);

const task = z.object({
  id: z.string().regex(/^[a-z-]+\.(practice|alone|again)$/),
  title: plainText,
  minutes: z.number().positive(),
  competences,
  from: z.enum(['ines', 'tomas', 'priya', 'owen', 'ruth']),
  ask: plainText,
  start: test,
  goal: test,
  guide: z.array(z.object({ say: instruction, act: action, until: test.optional() })).min(1),
  other: z.array(action).optional(),
  wrong: z.object({ act: z.array(action), expect: z.string().min(1) }),
  hints: z.object({ question: instruction, area: instruction }),
  mishaps: z.array(z.object({ when: test, say: instruction })).optional(),
  reply: plainText,
  keep: z.string().optional(),
});

const question = z.object({
  id: z.string().min(1),
  competence,
  ask: plainText,
  options: z.array(z.object({ text: plainText, right: z.boolean().optional(), because: plainText })).min(2).refine((o) => o.filter((x) => x.right).length === 1, { error: 'A question has exactly one right answer.' }),
});

const screen = z
  .object({ title: instruction, text: z.array(instruction).min(1), keys: z.array(z.object({ keys: z.string(), does: instruction })).optional() })
  .refine((s) => wordsIn([s.title, ...s.text, ...(s.keys ?? []).map((k) => `${k.keys} ${k.does}`)].join(' ')) <= WORDS_PER_SCREEN, { error: (issue) => `The page "${(issue.input as { title: string }).title}" has more than ${WORDS_PER_SCREEN} words.` })
  .refine((s) => s.text.every((p) => [...p.matchAll(LINK)].every((m) => TERMS[termKey(m[1]?.split('|')[0] ?? '')])), { error: (issue) => `A word in "${(issue.input as { title: string }).title}" has no meaning in the glossary.` });

const skill = z.object({
  id: z.string().regex(/^[a-z-]+$/),
  day: z.number().int().min(1).max(7),
  title: instruction,
  minutes: z.number().positive(),
  competences,
  can: instruction,
  lesson: z.array(screen).min(1),
  questions: z.array(question).min(1),
  practice: task,
  alone: task,
  again: task,
});

const real = z.object({
  id: z.string().regex(/^real-/),
  day: z.number().int().min(1).max(7),
  title: instruction,
  minutes: z.number().positive(),
  competences,
  skills: z.array(z.enum(SKILLS.map((s) => s.id) as [string, ...string[]])),
  why: instruction,
  steps: z.array(instruction).min(1),
  file: z.string().optional(),
  check: z.object({ accept: z.enum(['docx', 'xlsx', 'zip']), run: test }).optional(),
  confirm: z.array(instruction).optional(),
}).refine((r) => r.check || r.confirm, { error: 'Work on the own PC needs a check or lines to tick.' });

const day = z.object({ n: z.number().int(), title: instruction, goal: instruction, sheet: z.array(z.object({ heading: instruction, lines: z.array(instruction).min(1) })) });

const request = z.object({
  id: z.string().min(1),
  title: plainText,
  from: z.enum(['ines', 'tomas', 'priya', 'owen', 'ruth']),
  ask: plainText,
  start: test,
  tasks: z.array(z.object({
    id: z.string().regex(/^[a-z-]+\.final$/),
    title: instruction,
    competences,
    skills: z.array(z.enum(SKILLS.map((s) => s.id) as [string, ...string[]])).min(1),
    goal: test,
    way: z.array(action).min(1),
    wrong: z.object({ act: z.array(action), expect: z.string().min(1) }),
  })).min(1),
});

const course = z.object({ days: z.array(day), skills: z.array(skill), real: z.array(real), final: z.array(request) }).superRefine((c, ctx) => {
  const ids = [...c.skills.flatMap((s) => [s.id, s.practice.id, s.alone.id, s.again.id, ...s.questions.map((q) => q.id)]), ...c.real.map((r) => r.id), ...c.final.flatMap((r) => r.tasks.map((x) => x.id))];
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) ctx.addIssue({ code: 'custom', message: `The id ${id} is used twice.` });
  for (const s of c.skills) if (![s.practice, s.alone, s.again].every((x) => x.id.startsWith(`${s.id}.`))) ctx.addIssue({ code: 'custom', message: `The tasks of ${s.id} must start with its id.` });
});

/** Runs before every build. A mistake in the lessons stops the build with a sentence that says where. */
export function validateContent(): void {
  const result = course.safeParse({ days: DAYS, skills: SKILLS, real: REAL_TASKS, final: FINAL });
  if (!result.success) throw new Error(`The course content has mistakes:\n${z.prettifyError(result.error)}`);
}
