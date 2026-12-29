import { useEffect, useState } from 'react';
import { t } from '../text/en.ts';
import css from './course.module.css';
import { getThing } from './db.ts';

export interface Note { from: string; text: string; at: string }

export function MentorNote() {
  const [note, setNote] = useState<Note | null>(null);
  useEffect(() => {
    const read = () => void getThing<Note>('note').then((n) => setNote(n ?? null));
    read();
    window.addEventListener('lumen-note', read);
    return () => window.removeEventListener('lumen-note', read);
  }, []);
  return note && (
    <section className={css.note}>
      <b>{t.today.note(note.from)}</b>
      <p style={{ whiteSpace: 'pre-line' }}>{note.text}</p>
    </section>
  );
}
