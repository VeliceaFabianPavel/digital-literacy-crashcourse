import { reviewTask, skillById, taskById } from '@lumen/content';
import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import css from '../course/course.module.css';
import { courseState, dayNow, record } from '../course/store.ts';
import { Head, Page } from '../course/ui.tsx';
import { useWide } from '../player/Workbench.tsx';
import { t } from '../text/en.ts';
import { QuestionCard } from './Learn.tsx';

const Practice = lazy(() => import('./Practice.tsx'));

/** A skill comes back in another form: a new task on the PC, or a question on the phone. */
export function Review() {
  const { skill: id = '' } = useParams();
  const go = useNavigate();
  const wide = useWide();
  const skill = skillById(id);
  const [task] = useState(() => taskById(reviewTask(id, courseState().skills[id]?.stage ?? 0)));
  if (!skill || !task) return <Navigate to="/" replace />;
  const question = skill.questions[0];
  if (!wide && question) {
    return (
      <Page>
        <Head crumb={<Link to="/">{t.learn.toDay}</Link>} title={`${t.review.title}: ${skill.title}`} />
        <section className={css.sheet}>
          <QuestionCard question={question} answered={(right) => void record({ kind: 'answer', question: question.id, right })} next={() => void go('/')} nextLabel={t.review.done} />
        </section>
      </Page>
    );
  }
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>{t.bench.loading}</p>}>
      <Practice task={task} day={Math.max(skill.day, dayNow())} mode="again" leave={() => void go('/')} next={() => void go('/')} nextLabel={t.review.done} />
    </Suspense>
  );
}
