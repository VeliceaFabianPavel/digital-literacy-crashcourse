import { FINAL_TASKS, skillById } from '@lumen/content';
import { useState } from 'react';
import { Link } from 'react-router';
import css from '../course/course.module.css';
import { useCourse } from '../course/store.ts';
import { DoneBox, Head, Page } from '../course/ui.tsx';
import { byCompetence, countRight, endFolder, longDate, mornings, saveAs, SELF_TEST } from '../lib/report.ts';
import { t } from '../text/en.ts';

export function Report() {
  const course = useCourse();
  const [packing, setPacking] = useState(false);
  const all = mornings(course);
  const last = all.at(-1);
  const first = all[0];
  if (!last || !first) {
    return (
      <Page>
        <Head title={t.report.title}><p>{t.report.none2}</p></Head>
        <Link className={css.next} to="/assessment">{t.report.toMorning}</Link>
      </Page>
    );
  }
  const download = async () => {
    setPacking(true);
    try {
      saveAs(await endFolder(course, last), t.report.file.zip);
    } finally {
      setPacking(false);
    }
  };
  return (
    <Page>
      <Head title={t.report.title}>
        <p>{t.report.when(longDate(last.at), t.final.minutes(Math.round(last.seconds / 60)))}</p>
      </Head>
      <article className={css.sheet}>
        <div className={css.body}>
          <p className={css.result}>{t.report.result(countRight(last), last.results.length)}</p>
          {all.length > 1 && <p>{t.report.first(longDate(first.at), countRight(first), first.results.length)}</p>}
          <p className={css.meaning}>{t.report.not}</p>

          <h2>{t.report.tasks}</h2>
          <ul className={css.points}>
            {FINAL_TASKS.map((task) => {
              const result = last.results.find((r) => r.task === task.id);
              if (!result) return null;
              const repeat = task.skills.flatMap((id) => skillById(id) ?? []);
              return (
                <li key={task.id} data-result={task.id}>
                  <DoneBox done={result.done} />
                  <div>
                    <b>{task.title}</b>
                    <p>{result.why}</p>
                    {!result.done && <p>{t.report.repeat} {repeat.map((s, i) => <span key={s.id}>{i > 0 && ', '}<Link to={`/learn/${s.id}/lesson`}>{s.title}</Link></span>)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>

          <h2>{t.report.competences}</h2>
          <div className={css.scroll}>
            <table className={css.table}>
              <thead><tr><th scope="col">{t.report.competence}</th><th scope="col">{t.report.morning}</th><th scope="col">{t.report.week}</th></tr></thead>
              <tbody>
                {byCompetence(course, last).map((l) => (
                  <tr key={l.id}><td>{l.id} {l.plain}</td><td>{l.morning}</td><td>{t.report.pieces(l.week)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>{t.report.second}</h2>
          <p>{t.report.secondText}</p>
          <p><a href={SELF_TEST} target="_blank" rel="noreferrer">{t.report.test}</a></p>

          <h2>{t.report.folder}</h2>
          <p>{t.report.folderText}</p>
          <div className={`${css.actions} ${css.noPrint}`}>
            <button type="button" className={css.next} data-folder="" disabled={packing} onClick={() => void download()}>{packing ? t.report.making : t.report.download}</button>
            <button type="button" className={css.other} onClick={() => window.print()}>{t.report.print}</button>
            <Link to="/assessment">{t.report.again}</Link>
          </div>
        </div>
      </article>
    </Page>
  );
}
