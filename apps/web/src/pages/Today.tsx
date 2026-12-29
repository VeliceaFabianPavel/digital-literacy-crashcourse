import { canEnd, dayOf, DAYS, LAST_DAY, linesOf, type Line } from '@lumen/content';
import { Link, useParams } from 'react-router';
import css from '../course/course.module.css';
import { MentorNote } from '../course/MentorNote.tsx';
import { dayNow, today, useCourse } from '../course/store.ts';
import { BreadTag, DoneBox, Page } from '../course/ui.tsx';
import { t } from '../text/en.ts';

function LineRow({ line, no, now, waits }: { line: Line; no: number; now: boolean; waits: boolean }) {
  const inside = (
    <>
      <span className={css.no}>{no}</span>
      <span className={css.name}>{line.title}{(line.note || waits) && <small>{waits ? t.today.waits : line.note}</small>}</span>
      <span className={css.time}>{t.minutes(line.minutes)}</span>
      {now ? <span className={css.start}>{no === 1 ? t.today.start : t.today.continue}</span> : <DoneBox done={line.done} />}
    </>
  );
  return (
    <li className={now ? css.now : undefined}>
      {waits ? <div className={`${css.line} ${css.wait}`}>{inside}</div> : <Link className={css.line} to={line.to} {...(now && { 'data-next': '' })}>{inside}</Link>}
    </li>
  );
}

/** Above this many minutes the page says that a day may take two evenings. */
const LONG = 80;

/** One day as a delivery docket: its lines are the work, and the next line is printed on yellow. */
export function Today() {
  const params = useParams();
  const course = useCourse();
  const current = dayNow();
  const n = Number(params.n ?? current);
  const day = dayOf(n) ?? dayOf(1);
  if (!day) return null;
  const finished = Boolean(course.days[LAST_DAY]) && params.n === undefined;
  const isNow = finished || (n === current && !course.days[n]);
  // After the last day only reviews and open work on his own PC are left.
  const lines = linesOf(n, course, today(), isNow).filter((l) => !finished || l.kind === 'review' || (l.kind === 'real' && !l.done));
  const core = lines.filter((l) => !l.extra);
  const extra = lines.filter((l) => l.extra);
  const next = core.findIndex((l) => !l.done && (l.kind !== 'end' || canEnd(n, course)));
  const minutes = core.reduce((sum, l) => sum + l.minutes, 0);
  return (
    <Page>
      <div className={css.sheet}>
        <div className={css.head}>
          <BreadTag day={n} className={css.tag} />
          <h1>{finished ? t.today.finished : day.title}</h1>
          {!finished && <p className={css.meta}>{t.today.day(n)}, {t.today.about(minutes)}<br />{t.today.lines(core.filter((l) => l.done).length, core.length)}</p>}
          <p className={css.goal}>{finished ? t.today.finishedText : day.goal}</p>
          {finished && <p className={css.long}><Link to="/assessment/report">{t.today.result}</Link></p>}
          {!finished && isNow && minutes > LONG && <p className={css.long}>{t.today.long}</p>}
        </div>
        {finished && !core.length && <p className={css.body}>{t.today.noReview}</p>}
        <ol className={css.lines}>
          {core.map((line, i) => <LineRow key={`${line.kind}${line.id}`} line={line} no={i + 1} now={i === next && n <= current} waits={line.kind === 'end' && !canEnd(n, course)} />)}
        </ol>
        {extra.length > 0 && (
          <>
            <h2 className={css.ifTime}>{t.today.ifTime}</h2>
            <ol className={css.lines}>
              {extra.map((line, i) => <LineRow key={`${line.kind}${line.id}`} line={line} no={core.length + i + 1} now={false} waits={false} />)}
            </ol>
          </>
        )}
      </div>
      <MentorNote />
      <nav aria-label={t.today.days}>
        <ol className={css.days}>
          {DAYS.map((d) => (
            <li key={d.n}>
              <Link to={`/day/${d.n}`} aria-current={d.n === n ? 'page' : undefined} aria-label={`${t.today.day(d.n)}: ${d.title}`} title={d.title}>
                <BreadTag day={d.n} open={d.n > current} />
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </Page>
  );
}
