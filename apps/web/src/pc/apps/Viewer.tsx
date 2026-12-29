import { Print20Regular, Save20Regular, ZoomIn20Regular, ZoomOut20Regular } from '@fluentui/react-icons';
import { win, type WinOf } from '@lumen/sim';
import { DocView } from '../DocView.tsx';
import { Picture } from '../pictures.tsx';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { TitleBar } from '../Window.tsx';
import css from './viewer.module.css';

/** Opens PDF files and pictures. */
export default function Viewer({ id }: { id: string }) {
  const { update } = usePcStore();
  const data = usePc((pc) => (win(pc, id) as WinOf<'viewer'>).data);
  const node = usePc((pc) => (data.file ? pc.fs.nodes[data.file] : undefined));
  const change = useWinAct(id, 'viewer');
  const notPart = useNotPart();
  const print = () => update((pc) => { pc.dialog = { kind: 'print', win: id, printer: pc.system.defaultPrinter, copies: 1 }; });
  const zoom = (by: number) => () => change((d) => { d.zoom = Math.max(50, Math.min(200, d.zoom + by)); });
  useWinKeys(id, (e) => {
    if (!e.ctrlKey || e.key.toLowerCase() !== 'p') return false;
    print();
    return true;
  });
  const content = node?.content;
  return (
    <>
      <TitleBar id={id} />
      <div className={css.tools} role="toolbar" aria-label="Viewer tools">
        <button type="button" aria-label="Zoom out" onClick={zoom(-10)}><ZoomOut20Regular /></button>
        <span>{data.zoom}%</span>
        <button type="button" aria-label="Zoom in" onClick={zoom(10)}><ZoomIn20Regular /></button>
        <button type="button" style={{ marginLeft: 'auto' }} data-t="viewer-print" onClick={print}><Print20Regular /> Print</button>
        <button type="button" onClick={notPart('Save a copy')}><Save20Regular /> Save</button>
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the page scrolls with the arrow keys */}
      <div className={css.stage} tabIndex={0} role="document" aria-label={node?.name ?? 'File'}>
        {content?.type === 'pdf' && <div className={css.sheet} style={{ zoom: data.zoom / 100 }}><DocView doc={content.doc} /></div>}
        {content?.type === 'image' && <Picture className={css.photo} image={content.image} alt={content.alt} />}
        {!content && <p>This file was moved or deleted.</p>}
      </div>
    </>
  );
}
