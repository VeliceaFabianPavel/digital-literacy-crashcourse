import type { CourseEvent } from '@lumen/content/progress';
import { z } from 'zod';

const id = z.string().max(80);
const base = { id: z.uuid(), at: z.iso.datetime() };
const count = z.number().int().min(0).max(1_000_000);

/**
 * What the server takes from the browser. Every other field is thrown away.
 * The text of a check (`why`) can repeat words that he typed, so it is not on this list and never gets here.
 */
export const courseEvent = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('step'), skill: id, step: z.enum(['lesson', 'see']) }),
  z.object({ ...base, kind: z.literal('task'), task: id, mode: z.enum(['help', 'alone', 'again', 'check', 'final']), done: z.boolean(), help: z.number().int().min(0).max(4), tries: count, seconds: count }),
  z.object({ ...base, kind: z.literal('answer'), question: id, right: z.boolean() }),
  z.object({ ...base, kind: z.literal('real'), task: id, how: z.enum(['file', 'ticked']), done: z.boolean(), tries: count }),
  z.object({ ...base, kind: z.literal('day'), day: z.number().int().min(1).max(7) }),
]) satisfies z.ZodType<CourseEvent>;
