import { fold, realById, type CourseEvent, type CourseState } from '@lumen/content';
import { useCallback, useEffect, useState } from 'react';
import css from '../course/course.module.css';
import type { Note } from '../course/MentorNote.tsx';
import { today } from '../course/store.ts';
import { DoneBox, Head, Page } from '../course/ui.tsx';
import { api, ApiError, OfflineError } from '../lib/api.ts';
import { dayRows, easySkills, hardRows } from '../lib/overview.ts';
import { countRight, longDate, mornings } from '../lib/report.ts';
import { t } from '../text/en.ts';
import { materialUrl } from './Real.tsx';

const text = t.mentor;

interface SentFile { id: string; task: string; name: string; size: number; at: string }
interface Progress { role: 'learner' | 'mentor'; learner: string; mentor: string; events: CourseEvent[]; files: SentFile[]; note: Note | null }

const moment = (iso: string): string => new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sizeOf = (bytes: number): string => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const Where = ({ course }: { course: CourseState }) => (
  <>
    <h2>{text.where}</h2>
    <p>{course.lastSeen ? text.last(moment(course.lastSeen)) : text.notStarted}</p>
    <div className={css.scroll}>
      <table className={css.table}>
        <thead><tr><th scope="col">{text.day}</th><th scope="col">{text.lines}</th><th scope="col">{text.finished}</th></tr></thead>
        <tbody>
          {dayRows(course, today()).map((d) => (
            <tr key={d.n}><td>{t.today.day(d.n)}: {d.title}</td><td>{text.of(d.done, d.of)}</td><td>{d.finished ? moment(d.finished) : text.open}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  </>
);

function Hard({ course }: { course: CourseState }) {
  const rows = hardRows(course);
  const easy = easySkills(course);
  return (
    <>
      <h2>{text.hard}</h2>
      {rows.length ? (
        <div className={css.scroll}>
          <table className={css.table}>
            <thead><tr><th scope="col">{text.task}</th><th scope="col">{text.started}</th><th scope="col">{text.checks}</th><th scope="col">{text.help}</th></tr></thead>
            <tbody>
              {rows.map((r) => <tr key={r.task}><td>{r.title}</td><td>{text.times(r.started)}</td><td>{text.times(r.open)}</td><td>{r.help ? t.bench.helpTitles[r.help - 1] : text.noHelp}</td></tr>)}
            </tbody>
          </table>
        </div>
      ) : <p>{text.nothingHard}</p>}
      {easy.length > 0 && <p><b>{text.easy}</b> {easy.join(', ')}.</p>}
    </>
  );
}

function Morning({ course }: { course: CourseState }) {
  const last = mornings(course).at(-1);
  return last && (
    <>
      <h2>{text.final}</h2>
      <p>{longDate(last.at)}: {t.report.result(countRight(last), last.results.length)}</p>
    </>
  );
}

function NoteForm({ note, to }: { note: Note | null; to: string }) {
  const [words, setWords] = useState(note?.text ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const save = async () => {
    setSaved(null);
    try {
      await api('PUT', 'note', { text: words });
      setSaved(words.trim() ? text.noteSaved(to) : text.noteGone);
    } catch (error) {
      if (!(error instanceof OfflineError)) throw error;
      setSaved(t.join.offline);
    }
  };
  return (
    <>
      <div className={css.field} style={{ maxWidth: '40rem' }}>
        <h2 id="note-title">{text.noteTo(to)}</h2>
        <textarea aria-labelledby="note-title" rows={4} maxLength={1000} value={words} onChange={(e) => setWords(e.target.value)} />
      </div>
      <div className={css.actions}><button type="button" className={css.next} onClick={() => void save()}>{text.saveNote}</button><span role="status">{saved}</span></div>
    </>
  );
}

function Files({ files, own, drop }: { files: SentFile[]; own: boolean; drop: (id: string) => void }) {
  return (
    <>
      <h2>{text.files}</h2>
      {files.length ? (
        <ul className={css.points}>
          {files.map((f) => (
            <li key={f.id}>
              <DoneBox done />
              <span>
                <a href={`/api/files/${f.id}`} download={f.name}>{f.name}</a> <span className={css.soft}>{sizeOf(f.size)}, {realById(f.task)?.title}, {moment(f.at)}</span>
                {own && <><br /><button type="button" className={css.link} onClick={() => drop(f.id)}>{text.takeBack}</button></>}
              </span>
            </li>
          ))}
        </ul>
      ) : <p>{text.noFiles}</p>}
      {!own && files.length > 0 && <p className={css.soft}>{text.careful}</p>}
    </>
  );
}

/** The page of the mentor. The learner opens the same page and sees the same things. */
export default function Mentor() {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setProgress(await api<Progress>('GET', 'progress'));
      setProblem(null);
    } catch (error) {
      if (error instanceof OfflineError) setProblem(t.join.offline);
      else if (error instanceof ApiError) setProblem(text.signIn);
      else throw error;
    }
  }, []);
  useEffect(() => {
    void load();
    const again = () => !document.hidden && void load();
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [load]);
  if (!progress) return <Page><Head title={text.title}>{problem && <p role="alert">{problem}</p>}</Head></Page>;
  const own = progress.role === 'learner';
  const course = fold(progress.events);
  const drop = (id: string) => void api('DELETE', `files/${id}`).then(load);
  return (
    <Page>
      <Head title={own ? text.sees(progress.mentor) : text.courseOf(progress.learner)}><p>{own ? text.introOwn(progress.mentor) : text.intro(progress.learner)}</p></Head>
      {problem && <p className={css.meaning} role="alert">{problem}</p>}
      <section className={css.sheet}>
        <div className={css.body}>
          <Where course={course} />
          {own ? progress.note && <><h2>{t.today.note(progress.note.from)}</h2><p style={{ whiteSpace: 'pre-line' }}>{progress.note.text}</p></> : <NoteForm note={progress.note} to={progress.learner} />}
          <Hard course={course} />
          <Morning course={course} />
          <Files files={progress.files} own={own} drop={drop} />
          {!own && <div className={css.actions}><a className={css.other} href={materialUrl('mentor-handbook.docx')} download>{text.handbook}</a></div>}
        </div>
      </section>
    </Page>
  );
}
