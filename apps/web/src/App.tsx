import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { HAS_SERVER } from './course/account.ts';
import css from './course/course.module.css';
import { Today } from './pages/Today.tsx';
import { t } from './text/en.ts';

/** Pages for building and testing the course. They are not in the finished app. */
const DEV_PAGES = import.meta.env.DEV || import.meta.env.MODE === 'e2e';
/* Each page is loaded when he opens it, and the practice PC only with the first task. */
const Assessment = lazy(() => import('./pages/Assessment.tsx').then((m) => ({ default: m.Assessment })));
const Check = lazy(() => import('./pages/Check.tsx').then((m) => ({ default: m.Check })));
const DayEnd = lazy(() => import('./pages/DayEnd.tsx').then((m) => ({ default: m.DayEnd })));
const Files = lazy(() => import('./pages/Files.tsx').then((m) => ({ default: m.Files })));
const Learn = lazy(() => import('./pages/Learn.tsx').then((m) => ({ default: m.Learn })));
const Real = lazy(() => import('./pages/Real.tsx').then((m) => ({ default: m.Real })));
const Report = lazy(() => import('./pages/Report.tsx').then((m) => ({ default: m.Report })));
const Review = lazy(() => import('./pages/Review.tsx').then((m) => ({ default: m.Review })));
const Settings = lazy(() => import('./pages/Settings.tsx').then((m) => ({ default: m.Settings })));
const Skills = lazy(() => import('./pages/Skills.tsx').then((m) => ({ default: m.Skills })));
const Words = lazy(() => import('./pages/Words.tsx').then((m) => ({ default: m.Words })));
const OwnPc = lazy(() => import('./pages/OwnPc.tsx'));
const Join = lazy(() => import('./pages/Join.tsx'));
const Mentor = lazy(() => import('./pages/Mentor.tsx'));
const Parity = DEV_PAGES ? lazy(() => import('./pages/Parity.tsx')) : null;
const DevTask = DEV_PAGES ? lazy(() => import('./pages/DevTask.tsx')) : null;

/** React needs a class for this. It shows a way out when a part of the course breaks. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError(): { broken: boolean } {
    return { broken: true };
  }
  override render(): ReactNode {
    if (!this.state.broken) return this.props.children;
    return (
      <main className={css.page} style={{ paddingTop: 48 }}>
        <div className={css.plainHead}><h1>{t.errors.title}</h1><p>{t.errors.text}</p></div>
        <button type="button" className={css.next} onClick={() => window.location.reload()}>{t.errors.reload}</button>
      </main>
    );
  }
}

/** A new page starts at the top, and screen readers hear its title. */
function PageChange() {
  const { pathname } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the address is what makes it a new page
  useEffect(() => {
    window.scrollTo(0, 0);
    const heading = document.querySelector('h1')?.textContent;
    document.title = heading ? `${heading} - ${t.appName}` : t.appName;
  }, [pathname]);
  return null;
}

export const App = () => (
  <Guard>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense fallback={<p style={{ padding: 24 }}>{t.loading}</p>}>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/day/:n" element={<Today />} />
          <Route path="/day/:n/end" element={<DayEnd />} />
          <Route path="/learn/:skill/:step" element={<Learn />} />
          <Route path="/review/:skill" element={<Review />} />
          <Route path="/check" element={<Check />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="/assessment/report" element={<Report />} />
          <Route path="/real/:id" element={<Real />} />
          <Route path="/pc" element={<OwnPc />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="/files" element={<Files />} />
          <Route path="/words" element={<Words />} />
          <Route path="/settings" element={<Settings />} />
          {HAS_SERVER && <Route path="/join" element={<Join />} />}
          {HAS_SERVER && <Route path="/mentor" element={<Mentor />} />}
          {Parity && <Route path="/dev/parity" element={<Parity />} />}
          {DevTask && <Route path="/dev/task/:id/:mode" element={<DevTask />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PageChange />
      </Suspense>
    </BrowserRouter>
  </Guard>
);
