import { CHECK_END, FIRST_LOOK, skillById } from '@lumen/content';
import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router';
import css from '../course/course.module.css';
import { record, useCourse } from '../course/store.ts';
import { Head, Page } from '../course/ui.tsx';
import { TooSmall, useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';

const Practice = lazy(() => import('./Practice.tsx'));
const NOTHING = { done: false, help: 0, tries: 0, seconds: 0 };

/** The hands-on check before day 1. What he can do already is left out of the course. */
export function Check() {
  const go = useNavigate();
  const course = useCourse();
  const wide = useWide();
  const tried = (id: string) => course.skills[id]?.attempts.some((a) => a.mode === 'check') ?? false;
  const [working, setWorking] = useState(false);
  const [at, setAt] = useState(() => {
    const open = FIRST_LOOK.findIndex((id) => !tried(id));
    return open < 0 ? FIRST_LOOK.length : open;
  });
  const skill = skillById(FIRST_LOOK[at] ?? '');

  if (!skill) {
    const known = FIRST_LOOK.flatMap((id) => (course.skills[id]?.known ? (skillById(id) ?? []) : []));
    const finish = async () => {
      if (!course.checked) await record({ kind: 'task', task: CHECK_END, mode: 'check', ...NOTHING });
      await go('/');
    };
    return (
      <Page>
        <Head title={t.check.end} />
        <section className={css.sheet}>
          <div className={css.body}>
            {known.length > 0 && <><p>{t.check.knows}</p><ul>{known.map((s) => <li key={s.id}>{s.title}</li>)}</ul></>}
            <p>{known.length ? t.check.learns : t.check.none}</p>
            <div className={css.actions}><button type="button" className={css.next} data-next="" onClick={() => void finish()}>{t.check.toDay}</button></div>
          </div>
        </section>
      </Page>
    );
  }
  if (!wide) return <TooSmall />;
  if (!working) {
    return (
      <Page>
        <Head title={t.check.title} />
        <section className={css.sheet}>
          <div className={css.body}>
            {t.check.text.map((p) => <p key={p}>{p}</p>)}
            <div className={css.actions}><button type="button" className={css.next} data-next="" onClick={() => setWorking(true)}>{at ? t.today.continue : t.check.start}</button></div>
          </div>
        </section>
      </Page>
    );
  }
  const skip = async () => {
    await record({ kind: 'task', task: skill.alone.id, mode: 'check', ...NOTHING });
    setAt(at + 1);
  };
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>{t.bench.loading}</p>}>
      <Practice key={skill.id} task={skill.alone} day={skill.day} mode="check" heading={t.check.job(at + 1, FIRST_LOOK.length)} leave={() => void go('/')} next={() => setAt(at + 1)} skip={() => void skip()} />
    </Suspense>
  );
}
