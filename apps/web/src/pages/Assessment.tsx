import { useCourse } from '../course/store.ts';
import { getThing } from '../course/db.ts';
import type { Pc } from '@lumen/sim';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import css from '../course/course.module.css';
import { Head, Page } from '../course/ui.tsx';
import { TooSmall, useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';

const Morning = lazy(() => import('../player/Morning.tsx'));

/** The morning as he left it. */
export interface Saved { pc: Pc; ticked: string[]; seconds: number }
export const MORNING = 'morning';

export function Assessment() {
  const go = useNavigate();
  const course = useCourse();
  const wide = useWide();
  const [saved, setSaved] = useState<Saved | null | undefined>(undefined);
  const [working, setWorking] = useState<{ from: Saved | null } | null>(null);
  useEffect(() => {
    void getThing<Saved>(MORNING).then((s) => setSaved(s ?? null));
  }, []);
  if (!wide) return <TooSmall><Link className={css.other} to="/">{t.learn.toDay}</Link></TooSmall>;
  if (working) {
    return (
      <Suspense fallback={<p style={{ padding: 24 }}>{t.bench.loading}</p>}>
        <Morning from={working.from} leave={() => void go('/')} finished={() => void go('/assessment/report')} />
      </Suspense>
    );
  }
  return (
    <Page>
      <Head title={t.final.title} />
      <section className={css.sheet}>
        <div className={css.body}>
          {t.final.text.map((p) => <p key={p}>{p}</p>)}
          {saved !== undefined && (
            <div className={css.actions}>
              <button type="button" className={css.next} data-next="" onClick={() => setWorking({ from: saved })}>{saved ? t.final.goOn : t.final.start}</button>
              {saved && <button type="button" className={css.link} data-fresh="" onClick={() => setWorking({ from: null })}>{t.final.fresh}</button>}
              {course.finalDone && <Link to="/assessment/report">{t.final.toReport}</Link>}
            </div>
          )}
        </div>
      </section>
    </Page>
  );
}
