import { Add16Regular, Copy16Regular, Crop16Regular, Highlight16Regular, Pen16Regular, Save16Regular, Share16Regular } from '@fluentui/react-icons';
import { askSaveAs, winOf } from '@lumen/sim';
import { SnipPicture } from '../pictures.tsx';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { TitleBar } from '../Window.tsx';
import css from './snip.module.css';

export default function Snip({ id }: { id: string }) {
  const { update } = usePcStore();
  const change = useWinAct(id, 'snip');
  const notPart = useNotPart();
  const image = usePc((pc) => winOf(pc, 'snip')?.data.image ?? null);
  const copy = () => update((pc) => { if (image) pc.clipboard = { kind: 'snip', snip: image }; });
  const save = () => update((pc) => { if (image) askSaveAs(pc, id); });
  useWinKeys(id, (e) => {
    if (!e.ctrlKey) return false;
    const jobs: Record<string, () => void> = { c: copy, s: save, n: () => change((d) => { d.choosing = true; }) };
    const job = jobs[e.key.toLowerCase()];
    job?.();
    return Boolean(job);
  });
  return (
    <>
      <TitleBar id={id} />
      <div className={css.tools} role="toolbar" aria-label="Snipping Tool">
        <button type="button" data-t="snip-new" title="New snip (Ctrl+N)" onClick={() => change((d) => { d.choosing = true; })}><Add16Regular /> New</button>
        <i />
        {image && (
          <>
            <button type="button" aria-label="Pen" title="Pen" onClick={notPart('Drawing on a screenshot')}><Pen16Regular /></button>
            <button type="button" aria-label="Highlighter" title="Highlighter" onClick={notPart('Drawing on a screenshot')}><Highlight16Regular /></button>
            <button type="button" aria-label="Crop" title="Crop" onClick={notPart('Cutting a screenshot')}><Crop16Regular /></button>
            <i />
            <button type="button" aria-label="Save as" title="Save as (Ctrl+S)" data-t="snip-save" onClick={save}><Save16Regular /></button>
            <button type="button" aria-label="Copy" title="Copy (Ctrl+C)" data-t="snip-copy" onClick={copy}><Copy16Regular /></button>
            <button type="button" aria-label="Share" title="Share" onClick={notPart('Sharing a screenshot')}><Share16Regular /></button>
          </>
        )}
      </div>
      <div className={css.stage}>
        {image ? <SnipPicture snip={image} /> : <p>Press Windows logo key + Shift + S to start a snip.</p>}
      </div>
    </>
  );
}
