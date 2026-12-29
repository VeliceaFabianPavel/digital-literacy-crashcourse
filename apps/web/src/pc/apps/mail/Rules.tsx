import { Delete16Regular } from '@fluentui/react-icons';
import { applyRules, type MailRule } from '@lumen/sim';
import { useState } from 'react';
import { Box } from '../../Dialogs.tsx';
import { usePc, usePcStore } from '../../store.ts';
import { Button, Field, Select } from '../../ui.tsx';
import css from '../mail.module.css';

const FIELDS: Record<MailRule['field'], string> = { subject: 'the subject contains', from: 'the sender contains' };
const ACTIONS: Record<MailRule['action'], string> = { move: 'move it to', flag: 'put a flag on it', delete: 'delete it' };

/** "When ..., then ...": the smallest program in the office. */
export function Rules({ close }: { close: () => void }) {
  const { update } = usePcStore();
  const box = usePc((pc) => pc.mail);
  const [rule, setRule] = useState<Omit<MailRule, 'id'> | null>(null);
  const [problem, setProblem] = useState('');
  const save = () => {
    if (!rule?.contains.trim()) return setProblem('Write the word that the rule must look for.');
    if (rule.action === 'move' && !rule.folder) return setProblem('Choose the folder.');
    setProblem('');
    update((pc) => { pc.mail.rules.push({ ...rule, id: `r${pc.mail.nextId}` }); pc.mail.nextId += 1; });
    return setRule(null);
  };
  const words = (r: Omit<MailRule, 'id'>) => `When ${FIELDS[r.field]} "${r.contains}", ${ACTIONS[r.action]}${r.action === 'move' ? ` ${r.folder}` : ''}`;
  return (
    <Box title="Rules" wide close={close} foot={<Button t="rules-close" onClick={close}>Close</Button>}>
      <p>A rule works on every new message, also when you are not at the PC.</p>
      <ul className={css.rules}>
        {box.rules.map((r) => <li key={r.id}><span>{words(r)}</span><button type="button" aria-label="Delete rule" data-t={`delete-rule:${r.contains}`} onClick={() => update((pc) => { pc.mail.rules = pc.mail.rules.filter((x) => x.id !== r.id); })}><Delete16Regular /></button></li>)}
      </ul>
      {rule ? (
        <div className={css.rule}>
          <span>When</span>
          <Select t="rule-field" label="When" value={rule.field} options={[{ value: 'subject', label: FIELDS.subject }, { value: 'from', label: FIELDS.from }]} set={(field) => setRule({ ...rule, field })} />
          <Field t="rule-text" aria-label="Word" value={rule.contains} onChange={(e) => setRule({ ...rule, contains: e.target.value })} />
          <span>then</span>
          <Select t="rule-action" label="Then" value={rule.action} options={[{ value: 'move', label: ACTIONS.move }, { value: 'flag', label: ACTIONS.flag }, { value: 'delete', label: ACTIONS.delete }]} set={(action) => setRule({ ...rule, action })} />
          {rule.action === 'move' && <Select t="rule-folder" label="Folder" value={rule.folder ?? ''} options={[...(rule.folder ? [] : [{ value: '', label: 'Choose a folder' }]), ...box.folders.map((f) => ({ value: f, label: f })), { value: 'archive', label: 'Archive' }]} set={(folder) => setRule({ ...rule, folder })} />}
          <Button t="rule-save" accent onClick={save}>Save rule</Button>
          {problem && <p role="alert">{problem}</p>}
        </div>
      ) : <Button t="add-rule" onClick={() => setRule({ field: 'subject', contains: '', action: 'move' })}>Add new rule</Button>}
      {box.rules.length > 0 && !rule && <p><Button t="rule-run" onClick={() => update((pc) => applyRules(pc.mail))}>Run rules on the inbox now</Button></p>}
    </Box>
  );
}
