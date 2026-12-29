import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import css from './course/course.module.css';
import { Assessment } from './pages/Assessment.tsx';
import { Check } from './pages/Check.tsx';
import { DayEnd } from './pages/DayEnd.tsx';
import { Files } from './pages/Files.tsx';
import { Learn } from './pages/Learn.tsx';
import { Real } from './pages/Real.tsx';
import { Report } from './pages/Report.tsx';
import { Review } from './pages/Review.tsx';
import { Settings } from './pages/Settings.tsx';
import { Skills } from './pages/Skills.tsx';
import { Today } from './pages/Today.tsx';
import { Words } from './pages/Words.tsx';
import { t } from './text/en.ts';

/** Pages for building and testing the course. They are not in the finished app. */
const DEV_PAGES = import.meta.env.DEV || import.meta.env.MODE === 'e2e';
const OwnPc = lazy(() => import('./pages/OwnPc.tsx'));
const Parity = lazy(() => import('./pages/Parity.tsx'));
const DevTask = lazy(() => import('./pages/DevTask.tsx'));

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
      <Suspense fallback={<p style={{ padding: 24 }}>{t.bench.loading}</p>}>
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
          {DEV_PAGES && <Route path="/dev/parity" element={<Parity />} />}
          {DEV_PAGES && <Route path="/dev/task/:id/:mode" element={<DevTask />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PageChange />
      </Suspense>
    </BrowserRouter>
  </Guard>
);
