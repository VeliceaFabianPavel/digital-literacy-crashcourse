import type { Pc, Turn } from './pc.ts';

/* The AI assistant. Its answers are prepared in the course content, and no real model is asked. */

export function ask(pc: Pc, text: string, file: string | null): void {
  const name = file ? pc.fs.nodes[file]?.name : undefined;
  pc.assistant.turns.push({ who: 'me', text: text.trim(), ...(name && file && { attached: name, file }) });
}

export function answer(pc: Pc, text: string): void {
  pc.assistant.turns.push({ who: 'assistant', text });
}

/** Everything that he gave to the assistant, also what was inside the files. */
export function givenAway(pc: Pc, textOfFile: (id: string) => string): string {
  return pc.assistant.turns.filter((t) => t.who === 'me').map((t) => `${t.text}\n${t.file ? textOfFile(t.file) : ''}`).join('\n');
}

export const lastAnswer = (pc: Pc): Turn | undefined => pc.assistant.turns.findLast((t) => t.who === 'assistant');
