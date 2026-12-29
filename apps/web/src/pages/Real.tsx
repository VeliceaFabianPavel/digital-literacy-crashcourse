import { realById, type HandedIn, type Point, type RealTask } from '@lumen/content';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useAccount } from '../course/account.ts';
import css from '../course/course.module.css';
import { putThing } from '../course/db.ts';
import { record, useCourse } from '../course/store.ts';
import { DoneBox, Head, Page } from '../course/ui.tsx';
import { api, ApiError, OfflineError } from '../lib/api.ts';
import { HandInError, readHandIn } from '../lib/handin.ts';
import { play } from '../lib/sound.ts';
import { Tick } from '../player/parts.tsx';
import { t } from '../text/en.ts';

const Cross = () => <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="3" /></svg>;

export const materialUrl = (file: string): string => `${import.meta.env.BASE_URL}materials/${file}`;

const Points = ({ points }: { points: Point[] }) => (
  <ul className={css.points}>
    {[...points].sort((a, b) => Number(a.ok) - Number(b.ok)).map((p) => (
      <li key={p.text} data-ok={p.ok}>{p.ok ? <Tick size={18} /> : <Cross />}<span>{p.text}</span></li>
    ))}
  </ul>
);

/** Sends a file only after this click. */
function Send({ task, file }: { task: string; file: HandedIn }) {
  const [said, setSaid] = useState<string | null>(null);
  const send = async () => {
    try {
      await api('POST', `files?task=${task}&name=${encodeURIComponent(file.name)}`, file.bytes as Uint8Array<ArrayBuffer>);
      setSaid(t.real.sent);
    } catch (error) {
      if (error instanceof OfflineError) setSaid(t.real.notSent);
      else if (error instanceof ApiError) setSaid(t.real.signedOut);
      else throw error;
    }
  };
  return (
    <div className={css.actions}>
      {said !== t.real.sent && <button type="button" className={css.other} onClick={() => void send()}>{t.real.send}</button>}
      <span role="status">{said}</span>
    </div>
  );
}

function HandIn({ task, tries, checked }: { task: RealTask; tries: number; checked: (ok: boolean) => void }) {
  const [points, setPoints] = useState<Point[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [file, setFile] = useState<HandedIn | null>(null);
  const { account } = useAccount();
  const canSend = account?.role === 'learner';
  const { check } = task;
  if (!check) return null;
  const take = async (picked: File | undefined) => {
    if (!picked) return;
    setProblem(null);
    try {
      const handed = await readHandIn(picked, check.accept);
      const found = check.run(handed);
      const ok = found.every((p) => p.ok);
      // His best file goes into the folder that he downloads at the end. It stays in this browser.
      if (ok) await putThing(`handed:${task.id}`, handed.bytes);
      setPoints(found);
      setFile(handed);
      play(ok ? 'done' : 'look');
      checked(ok);
    } catch (error) {
      if (!(error instanceof HandInError)) throw error;
      setPoints(null);
      setFile(null);
      setProblem(error.message);
    }
  };
  const left = points?.filter((p) => !p.ok).length ?? 0;
  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: dropping a file is a second way, the file button below does the same */}
      <div
        className={css.drop}
        data-over={over ? '' : undefined}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
      >
        <label htmlFor="hand-in"><b>{t.real.drop}</b></label>
        <input id="hand-in" type="file" accept={`.${check.accept}`} onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
        <p className={`${css.small} ${css.soft}`}>{canSend ? t.real.staysOr : t.real.stays}</p>
      </div>
      <div role="status">
        {problem && <p className={css.meaning}>{problem}</p>}
        {points && (
          <>
            <h2>{left ? t.real.almost(left) : t.real.good}</h2>
            <Points points={points} />
            {left > 0 && <p>{t.real.fix}</p>}
          </>
        )}
      </div>
      {canSend && file && <Send key={`${file.name}${tries}`} task={task.id} file={file} />}
      {left > 0 && tries > 1 && <button type="button" className={css.link} onClick={() => checked(true)}>{t.real.finishAnyway}</button>}
    </>
  );
}

function Confirm({ lines, all }: { lines: string[]; all: () => void }) {
  const [ticked, setTicked] = useState<string[]>([]);
  return (
    <>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend><b>{t.real.tick}</b></legend>
        {lines.map((line) => (
          <label key={line} className={css.check}>
            <input type="checkbox" checked={ticked.includes(line)} onChange={(e) => setTicked(e.target.checked ? [...ticked, line] : ticked.filter((x) => x !== line))} />
            {line}
          </label>
        ))}
      </fieldset>
      <div className={css.actions}><button type="button" className={css.next} data-next="" disabled={ticked.length < lines.length} onClick={all}>{t.real.finish}</button></div>
    </>
  );
}

export function Real() {
  const { id = '' } = useParams();
  const go = useNavigate();
  const course = useCourse();
  const [tries, setTries] = useState(0);
  const task = realById(id);
  if (!task) return <Navigate to="/" replace />;
  const done = course.real[id]?.done ?? false;
  const checked = (ok: boolean) => {
    setTries(tries + 1);
    void record({ kind: 'real', task: task.id, how: 'file', done: ok, tries: tries + 1 });
  };
  const ticked = async () => {
    await record({ kind: 'real', task: task.id, how: 'ticked', done: true, tries: 1 });
    await go('/');
  };
  return (
    <Page>
      <Head crumb={<Link to={`/day/${task.day}`}>{t.learn.back(task.day)}</Link>} title={task.title}><p>{t.real.own}, {t.minutes(task.minutes)}</p></Head>
      <section className={css.sheet}>
        <div className={css.body}>
          <p>{task.why}</p>
          {task.file && <div className={css.actions}><a className={tries || done ? css.other : css.next} href={materialUrl(task.file)} download>{tries || done ? t.real.again : t.real.download}</a></div>}
          {task.file && /\.(docx|xlsx)$/.test(task.file) && <p className={`${css.small} ${css.soft}`}>{t.real.noOffice}</p>}
          <ol className={css.steps}>{task.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <HandIn task={task} tries={tries} checked={checked} />
          {task.confirm && <Confirm lines={task.confirm} all={() => void ticked()} />}
          {done && <div className={css.actions}><DoneBox done /><Link className={css.next} to="/">{t.learn.toDay}</Link></div>}
        </div>
      </section>
    </Page>
  );
}
