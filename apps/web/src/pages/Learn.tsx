import { nextStep, shownOptions, skillById, type LearnStep, type Question, type Skill } from '@lumen/content';
import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import css from '../course/course.module.css';
import { courseState, record, useCourse } from '../course/store.ts';
import { Head, Page, Prose } from '../course/ui.tsx';
import { KeyCaps } from '../player/parts.tsx';
import { TooSmall, useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';

const Practice = lazy(() => import('./Practice.tsx'));
const NEXT: Record<LearnStep, LearnStep | null> = { lesson: 'see', see: 'help', help: 'alone', alone: 'questions', questions: null };
const STEP_NAMES: [LearnStep, string][] = [['lesson', 'Read'], ['see', t.modes.see], ['help', t.modes.help], ['alone', t.modes.alone], ['questions', 'Questions']];

const Crumb = ({ skill }: { skill: Skill }) => <Link to={`/day/${skill.day}`}>{t.learn.back(skill.day)}</Link>;

function Lesson({ skill }: { skill: Skill }) {
  const [params, setParams] = useSearchParams();
  const go = useNavigate();
  const course = useCourse();
  const wide = useWide();
  const at = Math.min(Math.max(Number(params.get('page') ?? 1), 1), skill.lesson.length);
  const page = skill.lesson[at - 1];
  const last = at === skill.lesson.length;
  const finish = async () => {
    if (!courseState().skills[skill.id]?.lesson) await record({ kind: 'step', skill: skill.id, step: 'lesson' });
    await go(`/learn/${skill.id}/${wide ? 'see' : 'questions'}`);
  };
  if (!page) return null;
  const done = nextStep(course, skill) === null;
  return (
    <Page>
      <Head crumb={<Crumb skill={skill} />} title={skill.title} />
      <article className={css.sheet}>
        <div className={css.body}>
          {skill.lesson.length > 1 && <p className={`${css.small} ${css.soft}`}>{t.learn.part(at, skill.lesson.length)}</p>}
          <h2>{page.title}</h2>
          {page.text.map((p) => <Prose key={p} text={p} />)}
          {page.keys && (
            <dl className={css.keys} aria-label={t.learn.keys}>
              {page.keys.map((k) => <div key={k.keys} style={{ display: 'contents' }}><dt><KeyCaps keys={k.keys} /></dt><dd>{k.does}</dd></div>)}
            </dl>
          )}
          <div className={css.actions}>
            {last ? <button type="button" className={css.next} data-next="" onClick={() => void finish()}>{wide ? t.learn.watch : t.learn.toQuestions}</button> : <button type="button" className={css.next} data-next="" onClick={() => setParams({ page: String(at + 1) })}>{t.learn.nextPage}</button>}
            {at > 1 && <button type="button" className={css.link} onClick={() => setParams({ page: String(at - 1) })}>{t.learn.backPage}</button>}
          </div>
          {!wide && <p className={css.meaning}>{t.small.text}</p>}
          {done && wide && (
            <div className={css.small}>
              <p className={css.soft}>{t.learn.more}</p>
              <p className={css.actions}>{STEP_NAMES.slice(1).map(([step, name]) => <Link key={step} to={`/learn/${skill.id}/${step}`}>{name}</Link>)}</p>
            </div>
          )}
        </div>
      </article>
    </Page>
  );
}

export function QuestionCard({ question, answered, next, nextLabel }: { question: Question; answered: (right: boolean) => void; next: () => void; nextLabel: string }) {
  const [picked, setPicked] = useState<number[]>([]);
  const options = shownOptions(question);
  const right = picked.some((i) => options[i]?.right);
  const pick = (i: number) => {
    if (!picked.length) answered(Boolean(options[i]?.right));
    setPicked([...picked, i]);
  };
  return (
    <div className={css.body}>
      <h2>{question.ask}</h2>
      <ul className={css.options}>
        {options.map((o, i) => {
          const was = picked.includes(i);
          return (
            <li key={o.text}>
              <button type="button" className={css.option} data-option={o.right ? 'right' : 'other'} data-picked={was ? (o.right ? 'right' : 'wrong') : undefined} disabled={was || right} onClick={() => pick(i)}>
                <span>{o.text}</span>
                {was && <span className={css.small} role="status"><b>{o.right ? t.learn.right : t.learn.wrong}</b> {o.because}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {right && <div className={css.actions}><button type="button" className={css.next} data-next="" onClick={next}>{nextLabel}</button></div>}
    </div>
  );
}

function Questions({ skill }: { skill: Skill }) {
  const go = useNavigate();
  const [at, setAt] = useState(() => Math.max(0, skill.questions.findIndex((q) => !courseState().answers[q.id])));
  const question = skill.questions[at];
  if (!question) return <Navigate to={`/day/${skill.day}`} replace />;
  const last = at === skill.questions.length - 1;
  return (
    <Page>
      <Head crumb={<Crumb skill={skill} />} title={skill.title} />
      <section className={css.sheet}>
        {skill.questions.length > 1 && <p className={`${css.small} ${css.soft}`} style={{ padding: '16px 24px 0' }}>{t.learn.question(at + 1, skill.questions.length)}</p>}
        <QuestionCard key={question.id} question={question} answered={(right) => void record({ kind: 'answer', question: question.id, right })} next={() => (last ? void go('/') : setAt(at + 1))} nextLabel={last ? t.learn.toDay : t.learn.nextQuestion} />
      </section>
    </Page>
  );
}

export function Learn() {
  const { skill: id = '', step = 'lesson' } = useParams();
  const go = useNavigate();
  const wide = useWide();
  const skill = skillById(id);
  if (!skill) return <Navigate to="/" replace />;
  if (step === 'lesson') return <Lesson skill={skill} />;
  if (step === 'questions') return <Questions key={skill.id} skill={skill} />;
  if (step !== 'see' && step !== 'help' && step !== 'alone') return <Navigate to={`/learn/${id}/lesson`} replace />;
  const toQuestions = <Link className={css.next} to={`/learn/${id}/questions`}>{t.learn.toQuestions}</Link>;
  if (!wide) return <Page><TooSmall>{toQuestions}</TooSmall></Page>;
  const next = NEXT[step] ?? 'questions';
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>{t.bench.loading}</p>}>
      <Practice key={`${id}.${step}`} task={step === 'alone' ? skill.alone : skill.practice} day={skill.day} mode={step} leave={() => void go('/')} next={() => void go(`/learn/${id}/${next}`)} />
    </Suspense>
  );
}
