import { canEnd, dayOf, doneOn, LAST_DAY, linesOf, skillById } from '@lumen/content';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import css from '../course/course.module.css';
import { getThing } from '../course/db.ts';
import { record, today, useCourse } from '../course/store.ts';
import { BreadTag, Page } from '../course/ui.tsx';
import type { Recording } from '../player/bench.ts';
import { Tick } from '../player/parts.tsx';
import { useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';
import { materialUrl } from './Real.tsx';

const Replay = lazy(() => import('../player/Replay.tsx').then((m) => ({ default: m.Replay })));
const SHOWN = 3;

function WhatYouDid({ skills }: { skills: string[] }) {
  const [recording, setRecording] = useState<Recording | null>(null);
  const [playing, setPlaying] = useState(false);
  const wide = useWide();
  const ended = useCallback(() => setPlaying(false), []);
  useEffect(() => {
    void getThing<Record<string, Recording>>('replays').then((all) => {
      const mine = skills.flatMap((s) => all?.[`${s}.alone`] ?? []);
      // The longest one shows most of his work.
      setRecording(mine.sort((a, b) => b.frames.length - a.frames.length)[0] ?? null);
    });
  }, [skills]);
  if (!recording || !wide) return null;
  const title = skillById(recording.task.split('.')[0] ?? '')?.alone.title ?? '';
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className={css.actions}><button type="button" className={css.other} data-replay="" onClick={() => setPlaying(!playing)}>{playing ? t.end.stop : t.end.replay}</button></div>
      {playing && <><p>{t.end.replayOf(title)}</p><Suspense><Replay recording={recording} ended={ended} /></Suspense></>}
    </div>
  );
}

export function DayEnd() {
  const n = Number(useParams().n);
  const go = useNavigate();
  const course = useCourse();
  const day = dayOf(n);
  const [skills] = useState(() => doneOn(course, n).map((s) => s.id));
  if (!day) return <Navigate to="/" replace />;
  const ready = canEnd(n, course);
  const ended = Boolean(course.days[n]);
  const open = linesOf(n, course, today(), true).filter((l) => !l.done && !l.extra && l.kind !== 'end');
  const shown = skills.slice(-SHOWN).flatMap((id) => skillById(id) ?? []);
  const finish = async () => {
    if (!ended) await record({ kind: 'day', day: n });
    await go('/');
  };
  return (
    <Page>
      <div className={css.sheet}>
        <div className={css.head}>
          <BreadTag day={n} className={css.tag} />
          <h1>{t.end.title(n)}</h1>
          <p className={css.meta}>{day.title}</p>
        </div>
        <div className={css.body}>
          {!ready && <><p>{t.end.notYet}</p><div className={css.actions}><Link className={css.next} to="/">{t.end.backToDay}</Link></div></>}
          {ready && (
            <>
              {shown.length > 0 && (
                <>
                  <h2>{t.end.before}</h2>
                  <ul className={css.points}>{shown.map((s) => <li key={s.id} data-ok="true"><Tick size={18} /><span>{s.can.charAt(0).toUpperCase() + s.can.slice(1)}.</span></li>)}</ul>
                </>
              )}
              <WhatYouDid skills={skills} />
              <p><a href={materialUrl(`cheat-sheet-day-${n}.pdf`)} target="_blank" rel="noreferrer">{t.end.sheet}</a></p>
              {open.length > 0 && <div><p>{n === LAST_DAY ? t.end.leftAtTheEnd : t.end.left}</p><ul>{open.map((l) => <li key={l.kind + l.id}>{l.title}</li>)}</ul></div>}
              {!ended && <p className={css.soft}>{n === LAST_DAY ? t.end.seeAtTheEnd : t.end.see}</p>}
              <div className={css.actions}><button type="button" className={css.next} data-next="" onClick={() => void finish()}>{ended ? t.end.backToDay : t.end.finish(n)}</button></div>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
