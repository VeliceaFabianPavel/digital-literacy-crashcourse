import { ALL_TASKS, AREAS, COMPETENCE_IDS, COMPETENCES, REAL_TASKS, SKILLS, type CourseState } from '@lumen/content';
import { Link } from 'react-router';
import css from '../course/course.module.css';
import { useCourse } from '../course/store.ts';
import { DoneBox, Head, Page } from '../course/ui.tsx';
import { t } from '../text/en.ts';

interface Proof { title: string; at: string; how: string }

export function proofFor(course: CourseState, competence: string): Proof[] {
  const tasks = new Map(ALL_TASKS.map((x) => [x.id, x]));
  const fromPc = Object.values(course.skills).flatMap((s) =>
    s.attempts.filter((a) => a.done && a.mode !== 'help' && tasks.get(a.task)?.competences.includes(competence)).map((a) => ({ title: tasks.get(a.task)?.title ?? a.task, at: a.at, how: a.help > 1 ? t.skills.withHelp : a.help === 1 ? t.skills.withHint : t.skills.alone })),
  );
  const fromReal = REAL_TASKS.flatMap((r) => {
    const done = course.real[r.id];
    return done?.done && r.competences.includes(competence) ? [{ title: r.title, at: done.at, how: t.skills.real }] : [];
  });
  return [...fromPc, ...fromReal].sort((a, b) => b.at.localeCompare(a.at));
}

const dayText = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function Skills() {
  const course = useCourse();
  return (
    <Page>
      <Head title={t.skills.title}><p>{t.skills.intro}</p></Head>
      {Object.entries(AREAS).map(([area, name]) => (
        <section key={area} className={css.sheet} style={{ marginBottom: 20 }}>
          <div className={css.body}>
            <h2>{name}</h2>
            <div className={css.rows}>
              {COMPETENCE_IDS.filter((id) => id.startsWith(area)).map((id) => {
                const c = COMPETENCES[id];
                const proof = proofFor(course, id);
                const where = SKILLS.filter((s) => s.competences.includes(id));
                return (
                  <details key={id}>
                    <summary style={{ cursor: 'pointer' }}>
                      <b>{c.plain}</b> <span className={css.soft}>{id} {c.name}</span><br />
                      <span className={css.small}>{proof.length ? t.skills.count(proof.length) : t.skills.none}</span>
                    </summary>
                    <ul className={css.points} style={{ marginTop: 10 }}>
                      {proof.map((p) => <li key={p.title + p.at} data-ok="true"><DoneBox done /><span>{p.title}<br /><span className={`${css.small} ${css.soft}`}>{dayText(p.at)}, {p.how}</span></span></li>)}
                      {!proof.length && where.map((s) => <li key={s.id}><DoneBox done={false} /><Link to={`/learn/${s.id}/lesson`}>{t.today.day(s.day)}: {s.title}</Link></li>)}
                    </ul>
                  </details>
                );
              })}
            </div>
          </div>
        </section>
      ))}
    </Page>
  );
}
