import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { HAS_SERVER, startSync } from './course/account.ts';
import { loadCourse } from './course/store.ts';
import './tokens.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no place for the course.');
// Without https a browser gives no numbers for new entries and does not work offline. GitHub Pages can send him to such an address.
if (!HAS_SERVER && !window.isSecureContext) window.location.replace(window.location.href.replace(/^http:/, 'https:'));
else {
  await loadCourse();
  await startSync();
  // The finished app also works without a connection. The worker keeps a copy of all its files.
  if (import.meta.env.PROD && import.meta.env.MODE !== 'e2e' && 'serviceWorker' in navigator) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  createRoot(root).render(<App />);
}
