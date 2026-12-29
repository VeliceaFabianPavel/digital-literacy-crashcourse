import {
  ArrowLeft20Regular, ArrowRedo16Regular, ArrowUndo16Regular, ChevronDown12Regular, DocumentPdf16Regular, FolderOpen16Regular, Info16Regular, Print16Regular, Save16Regular, SaveEditRegular, Share16Regular, Dismiss16Regular, DocumentAdd16Regular,
} from '@fluentui/react-icons';
import { askSaveAs, isDirty, openApp, requestClose, save, titleOf, win, type Pc } from '@lumen/sim';
import { useState, type ReactNode } from 'react';
import { cx } from '../../../lib/cx.ts';
import { AppIcon } from '../../icons.tsx';
import { useNotPart, usePc, usePcStore, type PcStore } from '../../store.ts';
import { Button, Drop, useOutside, type MenuEntry } from '../../ui.tsx';
import { TitleBar } from '../../Window.tsx';
import css from './office.module.css';

const FILTER = { word: ['docx'], sheet: ['xlsx'] };
type Office = keyof typeof FILTER;

const askOpen = (pc: Pc, id: string, app: Office): void => {
  pc.dialog = { kind: 'open', win: id, folder: 'documents', filter: FILTER[app], pick: null, purpose: 'open' };
};
const askPrint = (pc: Pc, id: string): void => {
  pc.dialog = { kind: 'print', win: id, printer: pc.system.defaultPrinter, copies: 1 };
};
/** Only a saved file can be shared. */
function askShare(pc: Pc, id: string): void {
  const w = win(pc, id);
  const file = w && 'file' in w.data ? w.data.file : null;
  if (file) pc.dialog = { kind: 'share', file, access: 'edit', scope: 'anyone', who: '', step: 'main' };
  else askSaveAs(pc, id);
}

/** Shortcuts that both office programs know. */
export function officeKey(e: KeyboardEvent, store: PcStore, id: string, app: Office): boolean {
  const key = e.key.toLowerCase();
  const run = (change: (pc: Pc) => void) => {
    store.update(change);
    return true;
  };
  if (e.key === 'F12') return run((pc) => askSaveAs(pc, id));
  if (!e.ctrlKey || e.altKey) return false;
  if (key === 's') return run((pc) => (e.shiftKey ? askSaveAs(pc, id) : save(pc, id)));
  if (key === 'p') return run((pc) => askPrint(pc, id));
  if (key === 'o') return run((pc) => askOpen(pc, id, app));
  if (key === 'n') return run((pc) => { openApp(pc, app, undefined, store.screen); });
  return false;
}

interface FrameProps {
  id: string;
  app: Office;
  tab: string;
  setTab: (tab: string) => void;
  /** All tabs in their order. A tab without a ribbon says that it is not part of the exercise. */
  tabs: string[];
  ribbon: Record<string, ReactNode>;
  undo: { can: boolean; run: () => void };
  redo: { can: boolean; run: () => void };
  /** What "Info" in the File tab shows. */
  info: ReactNode;
  children: ReactNode;
}

export function Frame({ id, app, tab, setTab, tabs, ribbon, undo, redo, info, children }: FrameProps) {
  const store = usePcStore();
  const notPart = useNotPart();
  const [page, setPage] = useState<'info' | 'export'>('info');
  const name = usePc((pc) => titleOf(pc, win(pc, id) as NonNullable<ReturnType<typeof win>>).replace(/ - [^-]+$/, ''));
  const saved = usePc((pc) => {
    const w = win(pc, id);
    return Boolean(w && 'file' in w.data && w.data.file && !isDirty(w));
  });
  const frozen = usePc((pc) => win(pc, id)?.frozen ?? false);
  const run = (change: (pc: Pc) => void) => () => store.update(change);
  const leave = (change: (pc: Pc) => void) => () => {
    setTab('Home');
    store.update(change);
  };
  return (
    <>
      <TitleBar id={id}>
        <div className={css.quick}>
          <AppIcon app={app} size={16} />
          <button type="button" data-t="save-button" aria-label="Save" title="Save (Ctrl+S)" onClick={run((pc) => save(pc, id))}><Save16Regular /></button>
          <button type="button" data-t="undo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!undo.can} onClick={undo.run}><ArrowUndo16Regular /></button>
          <button type="button" data-t="redo" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!redo.can} onClick={redo.run}><ArrowRedo16Regular /></button>
        </div>
        <p className={css.name} data-t="file-title"><b>{name}</b>{frozen ? <span>(Not Responding)</span> : saved && <span>Saved to this PC</span>}</p>
      </TitleBar>
      {tab === 'File' ? (
        <div className={css.backstage}>
          <nav aria-label="File">
            <button type="button" data-t="file-back" aria-label="Back to the document" onClick={() => setTab('Home')}><ArrowLeft20Regular /></button>
            <button type="button" data-t="office-new" onClick={leave((pc) => { openApp(pc, app, undefined, store.screen); })}><DocumentAdd16Regular /> New</button>
            <button type="button" data-t="office-open" onClick={leave((pc) => askOpen(pc, id, app))}><FolderOpen16Regular /> Open</button>
            <button type="button" data-t="office-info" aria-current={page === 'info'} onClick={() => setPage('info')}><Info16Regular /> Info</button>
            <button type="button" data-t="office-save" onClick={leave((pc) => save(pc, id))}><Save16Regular /> Save</button>
            <button type="button" data-t="office-save-as" onClick={leave((pc) => askSaveAs(pc, id))}><SaveEditRegular fontSize={16} /> Save As</button>
            <button type="button" data-t="office-print" onClick={leave((pc) => askPrint(pc, id))}><Print16Regular /> Print</button>
            <button type="button" data-t="office-share" onClick={leave((pc) => askShare(pc, id))}><Share16Regular /> Share</button>
            <button type="button" data-t="office-export" aria-current={page === 'export'} onClick={() => setPage('export')}><DocumentPdf16Regular /> Export</button>
            <button type="button" data-t="office-close" onClick={leave((pc) => requestClose(pc, id))}><Dismiss16Regular /> Close</button>
          </nav>
          <section>
            <h2>{page === 'info' ? 'Info' : 'Export'}</h2>
            {page === 'info' ? <><p><b>{name}</b></p>{info}</> : (
              <>
                <h3>Create PDF/XPS Document</h3>
                <p>The layout stays the same on every PC. Nobody can change the text by mistake.</p>
                <Button t="create-pdf" onClick={leave((pc) => askSaveAs(pc, id, 'pdf'))}>Create PDF/XPS</Button>
              </>
            )}
          </section>
        </div>
      ) : (
        <>
          <div className={css.tabs}>
            <div role="tablist" aria-label="Ribbon">
              <button type="button" role="tab" aria-selected={false} data-t="tab-File" onClick={() => { setPage('info'); setTab('File'); }}>File</button>
              {tabs.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} data-t={`tab-${t}`} onClick={ribbon[t] ? () => setTab(t) : notPart(`The tab ${t}`)}>{t}</button>)}
            </div>
            <button type="button" className={css.share} data-t="share-button" onClick={run((pc) => askShare(pc, id))}><Share16Regular /> Share</button>
          </div>
          {/* A click on a button must not take the cursor out of the text. */}
          <div className={css.ribbon} role="toolbar" aria-label={tab} onMouseDown={(e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); }}>{ribbon[tab]}</div>
          {children}
        </>
      )}
    </>
  );
}

export const Group = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className={css.group} role="group" aria-label={name}><div>{children}</div><small>{name}</small></div>
);

interface ToolProps { t: string; label: string; icon: ReactNode; on: () => void; pressed?: boolean; words?: boolean; keys?: string; off?: boolean }
export const Tool = ({ t, label, icon, on, pressed, words, keys, off }: ToolProps) => (
  <button type="button" className={cx(css.tool, words && css.words)} data-t={t} aria-label={label} aria-pressed={pressed} title={keys ? `${label} (${keys})` : label} disabled={off} onClick={on}>{icon}{words && <span>{label}</span>}</button>
);

export const DropTool = ({ t, label, icon, entries, words = true }: { t: string; label: string; icon: ReactNode; entries: MenuEntry[]; words?: boolean }) => (
  <Drop t={t} label={label} className={cx(css.tool, words && css.words)} entries={entries}>{icon}{words && <span>{label}</span>}<ChevronDown12Regular /></Drop>
);

/** A button that opens something other than a list. */
export function PanelTool({ t, label, icon, children }: { t: string; label: string; icon: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useOutside(open, () => setOpen(false));
  return (
    <div ref={box} className={css.panelTool}>
      <button type="button" className={cx(css.tool, css.words)} data-t={t} aria-expanded={open} onClick={() => setOpen(!open)}>{icon}<span>{label}</span><ChevronDown12Regular /></button>
      {open && <div className={css.panelBox}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
