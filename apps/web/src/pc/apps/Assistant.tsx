import { Add16Regular, Attach16Regular, Copy16Regular, Dismiss12Regular, Send16Regular } from '@fluentui/react-icons';
import { assistantAnswer } from '@lumen/content/assistant';
import { answer, ask, type AssistantData } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { usePc, usePcStore, useWinAct } from '../store.ts';
import { TitleBar } from '../Window.tsx';
import css from './assistant.module.css';

const THINKS = 1100;

export default function Assistant({ id }: { id: string }) {
  const { update } = usePcStore();
  const change = useWinAct(id, 'assistant');
  const data = usePc((pc) => pc.windows.find((w) => w.id === id)?.data) as AssistantData;
  const turns = usePc((pc) => pc.assistant.turns);
  const attached = usePc((pc) => (data.attached ? pc.fs.nodes[data.attached]?.name : undefined));
  const [copied, setCopied] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const waiting = turns.at(-1)?.who === 'me';

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => update((pc) => answer(pc, assistantAnswer(pc))), THINKS);
    return () => window.clearTimeout(timer);
  }, [waiting, update]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls when somebody has written
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [turns.length]);

  const send = () => {
    if (waiting || (!data.draft.trim() && !data.attached)) return;
    change((d, pc) => {
      ask(pc, d.draft, d.attached);
      Object.assign(d, { draft: '', attached: null });
    });
  };
  const copy = (text: string, i: number) => () => {
    update((pc) => { pc.clipboard = { kind: 'text', text }; });
    setCopied(i);
  };
  return (
    <>
      <TitleBar id={id} />
      <div className={css.chat}>
        <header>
          <p><b>Prepared answers.</b> This is no real AI, and nothing leaves the practice PC. A real one stores what you write.</p>
          <button type="button" data-t="new-chat" onClick={() => update((pc) => { pc.assistant.turns = []; })}><Add16Regular /> New chat</button>
        </header>
        <div className={css.turns} role="log" aria-label="Chat with the AI assistant">
          {turns.length === 0 && <p className={css.empty}>What can I help you with?</p>}
          {turns.map((turn, i) => (
            <section key={i} data-who={turn.who} aria-label={turn.who === 'me' ? 'You' : 'AI assistant'}>
              {turn.attached && <span className={css.file}><Attach16Regular /> {turn.attached}</span>}
              {turn.text && <p>{turn.text}</p>}
              {turn.who === 'assistant' && (
                <footer>
                  <button type="button" data-t={i === turns.length - 1 ? 'copy-answer' : `copy-answer-${i}`} onClick={copy(turn.text, i)}><Copy16Regular /> {copied === i ? 'Copied' : 'Copy'}</button>
                  <small>Written by a program. It can be wrong.</small>
                </footer>
              )}
            </section>
          ))}
          {waiting && <p className={css.empty} role="status">Writing…</p>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }}>
          {attached && <span className={css.file}><Attach16Regular /> {attached} <button type="button" aria-label={`Remove ${attached}`} data-t="remove-file" onClick={() => change((d) => { d.attached = null; })}><Dismiss12Regular /></button></span>}
          <textarea data-t="ask-text" rows={3} aria-label="Message to the AI assistant" placeholder="Ask something" value={data.draft} spellCheck={false} onChange={(e) => { const draft = e.target.value; change((d) => { d.draft = draft; }); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <div>
            <button type="button" data-t="ask-attach" onClick={() => update((pc) => { pc.dialog = { kind: 'open', win: id, folder: 'documents', filter: [], pick: null, purpose: 'ask' }; })}><Attach16Regular /> Add a file</button>
            <button type="submit" aria-label="Send" title="Send" data-t="ask-send" disabled={waiting}><Send16Regular /></button>
          </div>
        </form>
      </div>
    </>
  );
}
