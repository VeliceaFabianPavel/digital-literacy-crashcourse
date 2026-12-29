import { DAYS, REAL_TASKS } from '@lumen/content';
import { Link } from 'react-router';
import css from '../course/course.module.css';
import { dayNow, useCourse } from '../course/store.ts';
import { DoneBox, Head, Page } from '../course/ui.tsx';
import { t } from '../text/en.ts';
import { materialUrl } from './Real.tsx';

export function Files() {
  const course = useCourse();
  const now = dayNow();
  return (
    <Page>
      <Head title={t.files.title}><p>{t.files.intro}</p></Head>
      <section className={css.sheet}>
        <div className={css.body}>
          {DAYS.filter((d) => d.n <= now).map((d) => (
            <div key={d.n}>
              <h2>{t.today.day(d.n)}: {d.title}</h2>
              <ul className={css.points}>
                {REAL_TASKS.filter((r) => r.day === d.n && r.file).map((r) => (
                  <li key={r.id}><DoneBox done={course.real[r.id]?.done ?? false} /><span><Link to={`/real/${r.id}`}>{r.title}</Link> <a className={css.small} href={materialUrl(r.file ?? '')} download>{r.file}</a></span></li>
                ))}
                <li><span /><a href={materialUrl(`cheat-sheet-day-${d.n}.pdf`)} target="_blank" rel="noreferrer">{t.files.sheet(d.n)}</a></li>
              </ul>
            </div>
          ))}
          <p><a href={materialUrl('wall-sheet.pdf')} target="_blank" rel="noreferrer">{t.files.wall}</a></p>
        </div>
      </section>
    </Page>
  );
}
