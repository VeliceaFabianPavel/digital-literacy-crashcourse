import { basePc } from '@lumen/content/base';
import { createRoot } from 'react-dom/client';
import { createPcStore } from './pc/store.ts';
import { Screen } from './pc/Screen.tsx';

const store = createPcStore(basePc(1));
const root = document.getElementById('root');
if (root) createRoot(root).render(<div style={{ position: 'fixed', inset: 0 }}><Screen store={store} /></div>);
