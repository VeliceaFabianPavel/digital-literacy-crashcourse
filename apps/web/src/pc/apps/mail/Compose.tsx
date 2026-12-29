import { Attach16Regular, Delete16Regular, Dismiss12Regular, Send16Regular } from '@fluentui/react-icons';
import { acceptPerson, messageOf, partText, suggest, trySend, type Compose, type MailData, type Pc } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { FileIcon } from '../../icons.tsx';
import { useNotPart, usePc, usePcStore } from '../../store.ts';
import { Drop } from '../../ui.tsx';
import css from '../mail.module.css';

type Change = (change: (data: MailData, pc: Pc) => void) => void;
type PeopleField = 'to' | 'cc' | 'bcc';

function People({ field, label, compose, set }: { field: PeopleField; label: string; compose: Compose; set: (change: Partial<Compose>) => void }) {
  const box = usePc((pc) => pc.mail);
  const [here, setHere] = useState(false);
  const found = here ? suggest(box, compose[field]) : [];
  const take = (n: number) => {
    const person = found[n];
    if (person) set({ [field]: acceptPerson(compose[field], person) });
    return Boolean(person);
  };
  return (
    <div className={css.row}>
      <label htmlFor={`mail-${field}`}>{label}</label>
      <input id={`mail-${field}`} data-t={field} value={compose[field]} spellCheck={false} autoComplete="off" onFocus={() => setHere(true)} onBlur={() => setTimeout(() => setHere(false), 150)} onChange={(e) => { setHere(true); set({ [field]: e.target.value }); }} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === 'Tab') && take(0)) e.preventDefault(); }} />
      {found.length > 0 && (
        <ul className={css.suggest}>
          {found.map((p, i) => <li key={p.address}><button type="button" data-t={`suggest:${p.name}`} onPointerDown={(e) => e.preventDefault()} onClick={() => take(i)}><b>{p.name}</b> {p.address}</button></li>)}
        </ul>
      )}
    </div>
  );
}

export function ComposePane({ compose, change }: { compose: Compose; change: Change }) {
  const { update } = usePcStore();
  const notPart = useNotPart();
  const source = usePc((pc) => messageOf(pc, compose.source ?? null));
  const signature = usePc((pc) => pc.mail.signature);
  const [problem, setProblem] = useState<string | null>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const set = (part: Partial<Compose>) => {
    setProblem(null);
    change((d) => { if (d.compose) Object.assign(d.compose, part); });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the message opens
  useEffect(() => { if (compose.mode.startsWith('reply')) text.current?.focus({ preventScroll: true }); }, []);
  const go = () => update((pc) => {
    const p = trySend(pc);
    if (p?.kind === 'offline') setProblem('You are not connected to the internet. The message was not sent. It stays here.');
    if (p?.kind === 'nobody') setProblem('Add at least one person in "To".');
    if (p?.kind === 'address') setProblem(`"${p.text}" is not a complete address. An address looks like name@company.example.`);
  });
  return (
    <div className={css.compose} role="group" aria-label="New message" onKeyDown={(e) => { if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); go(); } }}>
      <div className={css.answers}>
        <button type="button" className={css.primary} data-t="send" title="Send (Ctrl+Enter)" onClick={go}><Send16Regular /> Send</button>
        <Drop t="attach" label="Attach file" className={css.command} entries={[
          { label: 'Browse this computer', on: () => change((_, pc) => { const w = pc.windows.find((x) => x.app === 'mail'); if (w) pc.dialog = { kind: 'open', win: w.id, folder: 'documents', filter: [], pick: null, purpose: 'attach' }; }) },
          { label: 'Cloud files', on: notPart('Attaching cloud files') },
        ]}><Attach16Regular /> <span>Attach file</span></Drop>
        <button type="button" className={css.command} data-t="discard" onClick={() => change((d) => { d.compose = null; d.writing = false; })}><Delete16Regular /> <span>Discard</span></button>
      </div>
      {problem && <p className={css.problem} role="alert">{problem}</p>}
      <People field="to" label="To" compose={compose} set={set} />
      {compose.showCc ? <People field="cc" label="Cc" compose={compose} set={set} /> : null}
      {compose.showBcc ? <People field="bcc" label="Bcc" compose={compose} set={set} /> : null}
      <div className={css.copies}>
        {!compose.showCc && <button type="button" data-t="show-cc" onClick={() => set({ showCc: true })}>Cc</button>}
        {!compose.showBcc && <button type="button" data-t="show-bcc" onClick={() => set({ showBcc: true })}>Bcc</button>}
      </div>
      <div className={css.row}><label htmlFor="mail-subject">Subject</label><input id="mail-subject" data-t="subject" value={compose.subject} spellCheck={false} autoComplete="off" onChange={(e) => set({ subject: e.target.value })} /></div>
      {compose.attachments.length > 0 && (
        <ul className={css.files}>
          {compose.attachments.map((a, i) => (
            <li key={`${a.name}${i}`}><span><FileIcon node={{ kind: 'file', name: a.name }} size={20} /> {a.name}</span><button type="button" aria-label={`Remove ${a.name}`} data-t={`remove-attachment:${a.name}`} onClick={() => set({ attachments: compose.attachments.filter((_, n) => n !== i) })}><Dismiss12Regular /></button></li>
          ))}
        </ul>
      )}
      <textarea ref={text} data-t="mail-body" aria-label="Message" value={compose.body} spellCheck={false} onChange={(e) => set({ body: e.target.value })} />
      <footer>
        <p>{signature}</p>
        {source && <blockquote><b>{source.from.name}</b>, {source.at.slice(0, 10).split('-').reverse().join('/')}<br />{source.body.map(partText).join(' ')}</blockquote>}
      </footer>
    </div>
  );
}
