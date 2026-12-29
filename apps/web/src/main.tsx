import '@fontsource-variable/atkinson-hyperlegible-next/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { loadCourse } from './course/store.ts';
import './tokens.css';

const root = document.getElementById('root');
if (!root) throw new Error('The page has no place for the course.');
await loadCourse();
createRoot(root).render(<App />);
