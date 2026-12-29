import { ChevronDown16Regular, Dismiss16Regular, DocumentPdf24Regular, ErrorCircle24Filled, Info24Filled, Link20Regular, Print24Regular, Warning24Filled } from '@fluentui/react-icons';
import {
  answerUnsaved, children, createPasskey, descendants, deleteForever, endTask, extract, finishSaveAs, folderSize, isDirty, note, pagesOf, pathOf, print, renameTo, restartPc, saveName, SCOPES, share, shareLink, sizeInKb,
  sorted, splitName, titleOf, transfer, typeName, win, windowsPath, docText, type Dialog, type FsNode, type Pc, type Scope,
} from '@lumen/sim';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx.ts';
import css from './dialogs.module.css';
import { finishOpen } from './dialogs/open.ts';
import { SortDialog, TableDialog } from './dialogs/SheetDialogs.tsx';
import { SendCheckDialog } from './dialogs/SendCheck.tsx';
import { shownDate, shownName } from './FileItem.tsx';
import { FileIcon } from './icons.tsx';
import { useNotPart, usePc, usePcStore } from './store.ts';
import { Button, Field, Select } from './ui.tsx';

type Of<K extends Dialog['kind']> = Extract<Dialog, { kind: K }>;

export function Box({ title, wide, close, foot, children: content }: { title: string; wide?: boolean; close?: () => void; foot?: ReactNode; children: ReactNode }) {
  const { update } = usePcStore();
  const box = useRef<HTMLDivElement>(null);
  const shut = close ?? (() => update((pc) => { pc.dialog = null; }));
  useEffect(() => {
    const first = box.current?.querySelector<HTMLElement>('[data-focus], input, [data-accent]') ?? box.current?.querySelector<HTMLElement>('button[data-t]');
    first?.focus({ preventScroll: true });
  }, []);
  return (
    <div className={css.veil} data-dialog>
      <div
        ref={box}
        className={cx(css.box, wide && css.wide)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            shut();
          }
          // Enter in a field does what the coloured button does, as in Windows.
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !e.defaultPrevented) box.current?.querySelector<HTMLButtonElement>('button[data-accent]')?.click();
        }}
      >
        <div className={css.bar}>
          <span>{title}</span>
          <button type="button" aria-label="Close" data-t="dialog-close" onClick={shut}><Dismiss16Regular /></button>
        </div>
        <div className={css.main}>{content}</div>
        {foot && <div className={css.foot}>{foot}</div>}
      </div>
    </div>
  );
}

const SIGNS = {
  info: <Info24Filled color="var(--w-accent)" />,
  warning: <Warning24Filled color="var(--w-amber)" />,
  error: <ErrorCircle24Filled color="var(--w-red)" />,
};

const Message = ({ sign, children: text }: { sign: keyof typeof SIGNS; children: ReactNode }) => (
  <div className={css.message}>
    {SIGNS[sign]}
    <div>{text}</div>
  </div>
);

export function useDialog() {
  const { update } = usePcStore();
  return {
    update,
    close: () => update((pc) => { pc.dialog = null; }),
    /** Closes the dialog and then does something. */
    after: (work: (pc: Pc) => void) => () => update((pc) => { pc.dialog = null; work(pc); }),
    change: (change: Record<string, unknown>) => update((pc) => { if (pc.dialog) Object.assign(pc.dialog, change); }),
  };
}

function Clash({ d }: { d: Of<'clash'> }) {
  const { after } = useDialog();
  const from = usePc((pc) => pathOf(pc.fs, pc.fs.nodes[d.ids[0] ?? '']?.parent ?? '').split('/').at(-1));
  const to = usePc((pc) => pc.fs.nodes[d.dest]?.name);
  return (
    <Box title="Replace or Skip Files">
      <p>{d.cut ? 'Moving' : 'Copying'} {d.ids.length} {d.ids.length === 1 ? 'item' : 'items'} from <b>{from}</b> to <b>{to}</b></p>
      <h2>The destination already has a file named “{d.name}”</h2>
      <button type="button" className={css.choice} data-t="replace" onClick={after((pc) => { note(pc, 'replaced-file'); transfer(pc, d.ids, d.dest, d.cut, 'replace'); })}>Replace the file in the destination</button>
      <button type="button" className={css.choice} data-t="skip" onClick={after((pc) => { transfer(pc, d.ids, d.dest, d.cut, 'skip'); })}>Skip this file</button>
    </Box>
  );
}

function Extension({ d }: { d: Of<'extension'> }) {
  const { after, close } = useDialog();
  return (
    <Box title="Rename" foot={<><Button t="yes" onClick={after((pc) => { note(pc, 'extension-changed'); renameTo(pc, d.id, d.name); })}>Yes</Button><Button t="no" data-focus="" onClick={close}>No</Button></>}>
      <Message sign="warning">
        <p>If you change a file name extension, the file might become unusable.</p>
        <p style={{ marginTop: 10 }}>Are you sure you want to change it?</p>
      </Message>
    </Box>
  );
}

function ConfirmDelete({ d }: { d: Of<'confirm-delete'> }) {
  const { after, close } = useDialog();
  const nodes = usePc((pc) => pc.fs.nodes);
  const items = d.ids ? d.ids.flatMap((id) => nodes[id] ?? []) : Object.values(nodes).filter((n) => n.parent === 'bin');
  const one = items.length === 1 ? items[0] : undefined;
  return (
    <Box title={one ? (one.kind === 'folder' ? 'Delete Folder' : 'Delete File') : 'Delete Multiple Items'} foot={<><Button t="yes" data-focus="" onClick={after((pc) => deleteForever(pc, d.ids))}>Yes</Button><Button t="no" onClick={close}>No</Button></>}>
      <Message sign="warning">
        <p>{one ? `Are you sure you want to permanently delete this ${one.kind === 'folder' ? 'folder' : 'file'}?` : `Are you sure you want to permanently delete these ${items.length} items?`}</p>
        {one && <p style={{ marginTop: 10 }}>{one.name}<br /><small>{typeName(one)}, {shownDate(one.modified)}</small></p>}
      </Message>
    </Box>
  );
}

/** The folder list on the left and the files on the right, as in Open and Save as. */
export function FilePicker({ folder, go, pick, picked, accept }: { folder: string; go: (id: string) => void; pick: (node: FsNode, open: boolean) => void; picked?: string | null; accept: (node: FsNode) => boolean }) {
  const fs = usePc((pc) => pc.fs);
  const extensions = usePc((pc) => pc.system.extensions);
  const roots = ['desktop', 'downloads', 'documents', 'pictures', ...(fs.nodes.usb ? ['usb'] : [])];
  return (
    <div className={css.files}>
      <div className={css.nav}>
        {roots.map((id) => {
          const node = fs.nodes[id];
          return node && (
            <button key={id} type="button" className={css.entry} aria-current={folder === id} data-t={`pick-nav:${node.name}`} onClick={() => go(id)}>
              <FileIcon node={node} size={16} /> {node.name}
            </button>
          );
        })}
      </div>
      <div className={css.list}>
        {sorted(children(fs, folder), { key: 'name', down: false }).filter((n) => n.kind === 'folder' || accept(n)).map((n) => (
          <button
            key={n.id}
            type="button"
            className={css.entry}
            aria-current={picked === n.id}
            data-t={`pick:${n.name}`}
            onClick={() => (n.kind === 'folder' ? undefined : pick(n, false))}
            onDoubleClick={() => (n.kind === 'folder' ? go(n.id) : pick(n, true))}
            onKeyDown={(e) => { if (e.key === 'Enter' && n.kind === 'folder') { e.preventDefault(); go(n.id); } }}
          >
            <FileIcon node={n} size={16} /> {shownName(n, extensions)}
          </button>
        ))}
      </div>
    </div>
  );
}

const Crumbs = ({ id }: { id: string }) => <span>{usePc((pc) => ['This PC', ...pathOf(pc.fs, id).split('/')].join(' > '))}</span>;

const TYPE_LABEL: Record<string, string> = { docx: 'Word Document (*.docx)', xlsx: 'Excel Workbook (*.xlsx)', txt: 'Text documents (*.txt)', png: 'PNG (*.png)', pdf: 'PDF (*.pdf)' };

function SaveAs({ d }: { d: Of<'save-as'> }) {
  const { update, change, close } = useDialog();
  const target = usePc((pc) => win(pc, d.win));
  const own = saveName(target, { ...d, type: 'same', name: '' }).slice(1);
  const canPdf = target?.app === 'word' || target?.app === 'sheet';
  const name = saveName(target, d);
  const [bad, setBad] = useState(false);
  const store = usePcStore();
  const go = () => {
    setBad(/[\\/:*?"<>|]/.test(d.name));
    update(finishSaveAs);
    if (!store.get().dialog) store.el?.focus({ preventScroll: true });
  };
  if (d.replace) {
    return (
      <Box title="Confirm Save As" close={() => change({ replace: false })} foot={<><Button t="yes" onClick={() => update(finishSaveAs)}>Yes</Button><Button t="no" data-focus="" onClick={() => change({ replace: false })}>No</Button></>}>
        <Message sign="warning"><p>{name} already exists.<br />Do you want to replace it?</p></Message>
      </Box>
    );
  }
  return (
    <Box title="Save As" wide foot={<><Button t="save" accent data-accent="" onClick={go}>Save</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <Crumbs id={d.folder} />
      <FilePicker folder={d.folder} go={(folder) => change({ folder })} pick={(n) => change({ name: splitName(n.name).base })} accept={(n) => splitName(n.name).ext === splitName(name).ext} />
      <div className={css.fields}>
        <label htmlFor="save-name">File name:</label>
        <Field id="save-name" t="save-name" value={d.name} data-focus="" onFocus={(e) => e.target.select()} onChange={(e) => change({ name: e.target.value })} />
        <span>Save as type:</span>
        {canPdf ? (
          <Select
            t="save-type"
            label="Save as type"
            value={d.type}
            options={[{ value: 'same', label: TYPE_LABEL[own] ?? own }, { value: 'pdf', label: 'PDF (*.pdf)' }]}
            set={(type) => change({ type })}
          />
        ) : (
          <span>{TYPE_LABEL[d.type === 'pdf' ? 'pdf' : own]}</span>
        )}
      </div>
      {bad && <p role="alert" style={{ color: 'var(--w-red)' }}>A file name can't contain any of these characters: \ / : * ? " &lt; &gt; |</p>}
    </Box>
  );
}

function Open({ d }: { d: Of<'open'> }) {
  const store = usePcStore();
  const { change, close } = useDialog();
  const accept = (n: FsNode) => d.filter.length === 0 || d.filter.includes(splitName(n.name).ext);
  const go = (id: string | null) => {
    if (!id) return;
    store.update((pc) => { if (pc.dialog?.kind === 'open') pc.dialog.pick = id; });
    store.update((pc) => finishOpen(pc, store.screen));
  };
  const verb = { open: 'Open', attach: 'Insert File', ask: 'Open', insert: 'Insert Picture' }[d.purpose];
  return (
    <Box title={verb} wide foot={<><Button t="open" accent disabled={!d.pick} onClick={() => go(d.pick)}>{verb.split(' ')[0]}</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <Crumbs id={d.folder} />
      <FilePicker folder={d.folder} go={(folder) => change({ folder, pick: null })} picked={d.pick} pick={(n, open) => (open ? go(n.id) : change({ pick: n.id }))} accept={accept} />
    </Box>
  );
}

function Print({ d }: { d: Of<'print'> }) {
  const { update, change, close } = useDialog();
  const printers = usePc((pc) => pc.system.printers);
  const store = usePcStore();
  const w = win(store.get(), d.win);
  const pages = w ? docText(pagesOf(store.get(), w)) : '';
  const printer = printers.find((p) => p.id === d.printer);
  const notPart = useNotPart();
  return (
    <Box title="Print" wide foot={<><Button t="print" accent data-accent="" onClick={() => update((pc) => print(pc, d.win, d.printer, d.copies))}>Print</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <div className={css.print}>
        <div>
          <label htmlFor="print-copies">
            Copies
            <Field id="print-copies" t="copies" type="number" min={1} max={20} value={d.copies} onChange={(e) => change({ copies: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} />
          </label>
          <div style={{ display: 'grid', gap: 4, marginBottom: 10 }}>
            Printer
            <Select t="printer" label="Printer" value={d.printer} options={printers.map((p) => ({ value: p.id, label: p.name }))} set={(id) => change({ printer: id })} />
            <small>{printer?.id === 'pdf' ? <><DocumentPdf24Regular /> Makes a PDF file</> : <><Print24Regular /> {printer?.online ? 'Ready' : 'Offline'}</>}</small>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            Pages
            <Button t="pages" onClick={notPart('Print a part of the pages')}>All pages</Button>
          </div>
        </div>
        <div className={css.preview}><div className={css.sheet}>{pages.slice(0, 1800)}</div></div>
      </div>
    </Box>
  );
}

function Properties({ d }: { d: Of<'properties'> }) {
  const { close } = useDialog();
  const node = usePc((pc) => pc.fs.nodes[d.id]);
  const fs = usePc((pc) => pc.fs);
  if (!node) return null;
  const inside = node.kind === 'file' ? [] : descendants(fs, node.id);
  const files = inside.filter((n) => n.kind === 'file').length;
  const size = node.kind === 'file' ? node.size : folderSize(fs, node.id);
  return (
    <Box title={`${node.name} Properties`} foot={<><Button t="ok" accent onClick={close}>OK</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <dl className={css.facts}>
        <dt>Name</dt><dd>{node.name}</dd>
        <dt>Type of file</dt><dd>{typeName(node)}{node.kind === 'file' && splitName(node.name).ext && ` (.${splitName(node.name).ext})`}</dd>
        <dt>Location</dt><dd>{node.origin ? 'Recycle Bin' : windowsPath(fs, node.parent ?? 'c')}</dd>
        {node.origin && <><dt>Origin</dt><dd>{node.origin.path}</dd></>}
        <dt>Size</dt><dd>{sizeInKb(size)}</dd>
        {node.kind !== 'file' && <><dt>Contains</dt><dd>{files} Files, {inside.length - files} Folders</dd></>}
        <dt>Modified</dt><dd>{shownDate(node.modified)}</dd>
      </dl>
    </Box>
  );
}

function Extract({ d }: { d: Of<'extract'> }) {
  const { after, close } = useDialog();
  const node = usePc((pc) => pc.fs.nodes[d.id]);
  const parent = usePc((pc) => windowsPath(pc.fs, node?.parent ?? 'downloads'));
  const [name, setName] = useState(d.name);
  const notPart = useNotPart();
  return (
    <Box title="Extract Compressed (Zipped) Folders" foot={<><Button t="extract" accent onClick={after((pc) => extract(pc, d.id, name))}>Extract</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <h2>Select a Destination and Extract Files</h2>
      <label htmlFor="extract-to">Files will be extracted to this folder:</label>
      <span style={{ display: 'flex', gap: 8 }}>
        <Field id="extract-to" t="extract-to" value={`${parent}\\${name}`} onChange={(e) => setName(e.target.value.split('\\').at(-1) ?? '')} />
        <Button t="browse" onClick={notPart('Browse')}>Browse...</Button>
      </span>
    </Box>
  );
}

const APP_OF = { notepad: 'Notepad', word: 'Word processor', sheet: 'Spreadsheet', snip: 'Snipping Tool' } as Record<string, string>;

function Unsaved({ d }: { d: Of<'unsaved'> }) {
  const { update } = useDialog();
  const w = usePc((pc) => win(pc, d.win));
  const name = usePc((pc) => (w && 'file' in w.data && w.data.file ? pc.fs.nodes[w.data.file]?.name : null)) ?? (w?.app === 'notepad' ? 'Untitled' : 'this file');
  const answer = (a: 'save' | 'discard' | 'cancel') => () => update((pc) => answerUnsaved(pc, a));
  return (
    <Box title={APP_OF[w?.app ?? ''] ?? ''} close={answer('cancel')} foot={<><Button t="save" accent data-accent="" onClick={answer('save')}>Save</Button><Button t="dont-save" onClick={answer('discard')}>Don't save</Button><Button t="cancel" onClick={answer('cancel')}>Cancel</Button></>}>
      <h2>Do you want to save changes to {name}?</h2>
      <p>If you choose “Don't save”, your changes since the last save are lost.</p>
    </Box>
  );
}

function Share({ d }: { d: Of<'share'> }) {
  const { update, change } = useDialog();
  const node = usePc((pc) => pc.fs.nodes[d.file]);
  const contacts = usePc((pc) => pc.mail.contacts);
  const [problem, setProblem] = useState<string | null>(null);
  const store = usePcStore();
  const send = (how: 'send' | 'link') => () => {
    let said: string | null = null;
    update((pc) => { said = share(pc, how); });
    setProblem(said);
    if (!said && how === 'link') store.update((pc) => { pc.dialog = { kind: 'note', icon: 'info', title: 'Link copied', text: `${node ? shareLink(node) : ''}\n${d.scope === 'people' ? 'Only the people you chose' : SCOPES[d.scope]} can ${d.access === 'edit' ? 'edit' : 'view'}.` }; });
  };
  if (!node) return null;
  if (d.step === 'settings') {
    return (
      <Box title={`Share “${node.name}”`} close={() => change({ step: 'main' })} foot={<Button t="apply" accent data-accent="" onClick={() => change({ step: 'main' })}>Apply</Button>}>
        <h2>Link settings</h2>
        <p>Who would you like this link to work for?</p>
        <div role="radiogroup" aria-label="Who" style={{ display: 'grid', gap: 6 }}>
          {(Object.keys(SCOPES) as Scope[]).map((s) => (
            <button key={s} type="button" role="radio" aria-checked={d.scope === s} className={css.radio} data-t={`scope:${s}`} onClick={() => change({ scope: s })}><i />{SCOPES[s]}</button>
          ))}
        </div>
        <p>More settings</p>
        <Select t="access" label="What can they do" value={d.access} options={[{ value: 'edit', label: 'Can edit' }, { value: 'view', label: 'Can view' }]} set={(access) => change({ access })} />
      </Box>
    );
  }
  return (
    <Box title={`Share “${node.name}”`} foot={<><Button t="copy-link" onClick={send('link')}><Link20Regular /> Copy link</Button><Button t="send-share" accent onClick={send('send')}>Send</Button></>}>
      <Field t="share-who" list="contacts" placeholder="Add a name or email" aria-label="Add a name or email" value={d.who} onChange={(e) => change({ who: e.target.value })} />
      <datalist id="contacts">{contacts.map((c) => <option key={c.address} value={c.address}>{c.name}</option>)}</datalist>
      <button type="button" className={css.radio} data-t="link-settings" onClick={() => change({ step: 'settings' })}>
        <span>{SCOPES[d.scope]}<small>{d.access === 'edit' ? 'Can edit' : 'Can view'}</small></span>
        <ChevronDown16Regular style={{ marginLeft: 'auto' }} />
      </button>
      {problem && <p role="alert" style={{ color: 'var(--w-red)' }}>{problem}</p>}
    </Box>
  );
}

function Run({ d }: { d: Of<'run'> }) {
  const { after, close } = useDialog();
  const node = usePc((pc) => pc.fs.nodes[d.file]);
  if (node?.content?.type !== 'program') return null;
  const { title, bad } = node.content;
  return (
    <Box title="Open File - Security Warning" foot={<><Button t="run" onClick={after((pc) => { note(pc, bad ? 'ran-bad-program' : 'ran-program'); if (bad) pc.security.threat = { name: title, file: node.name, removed: false }; })}>Run</Button><Button t="cancel" data-focus="" onClick={close}>Cancel</Button></>}>
      <Message sign="warning">
        <h2>The publisher could not be verified. Are you sure you want to run this software?</h2>
        <dl className={css.facts} style={{ marginTop: 12 }}><dt>Name</dt><dd>{node.name}</dd><dt>Publisher</dt><dd>Unknown Publisher</dd><dt>Type</dt><dd>Application</dd></dl>
      </Message>
    </Box>
  );
}

/** Windows asks for the PIN before it makes a passkey. The PIN stays in this window and is thrown away. */
function Passkey({ d }: { d: Of<'passkey'> }) {
  const { after, close } = useDialog();
  const service = usePc((pc) => pc.accounts[d.site]?.service ?? d.site);
  const [pin, setPin] = useState('');
  return (
    <Box title="Windows Security" foot={<><Button t="ok" accent data-accent="" disabled={pin.length < 4} onClick={after((pc) => createPasskey(pc, d.site))}>OK</Button><Button t="cancel" onClick={close}>Cancel</Button></>}>
      <h2>Making sure it's you</h2>
      <p>Set up your passkey to sign in to “{d.site}” ({service}).</p>
      <p>Enter the PIN of this PC. In this exercise, any four numbers work.</p>
      <Field t="pin" type="password" inputMode="numeric" autoComplete="off" aria-label="PIN" data-focus="" value={pin} onChange={(e) => setPin(e.target.value)} />
    </Box>
  );
}

function Hung({ d }: { d: Of<'hung'> }) {
  const { update, close } = useDialog();
  const name = usePc((pc) => win(pc, d.win)?.title);
  return (
    <Box title={name ?? ''}>
      <h3>{name} is not responding</h3>
      <p>If you close the program, you might lose information.</p>
      <div className={css.choices}>
        <button type="button" data-t="close-program" onClick={() => { close(); update((pc) => endTask(pc, d.win)); }}>Close the program</button>
        <button type="button" data-t="wait-program" onClick={close}>Wait for the program to respond</button>
      </div>
    </Box>
  );
}

function Restart() {
  const { update, close } = useDialog();
  const windows = usePc((pc) => pc.windows);
  const pc = usePcStore().get();
  return (
    <Box title="Restart" foot={<><Button t="restart-anyway" onClick={() => update(restartPc)}>Restart anyway</Button><Button t="cancel" accent data-accent="" onClick={close}>Cancel</Button></>}>
      <h2>Closing apps and restarting</h2>
      <p>To go back and save your work, select Cancel.</p>
      <ul>{windows.filter(isDirty).map((w) => <li key={w.id}>{titleOf(pc, w)}</li>)}</ul>
    </Box>
  );
}

function Note({ d }: { d: Of<'note'> }) {
  const { close } = useDialog();
  return (
    <Box title={d.title} foot={<Button t="ok" accent data-accent="" onClick={close}>OK</Button>}>
      <Message sign={d.icon}><p style={{ whiteSpace: 'pre-line' }}>{d.text}</p></Message>
    </Box>
  );
}

export function DialogHost({ dialog: d }: { dialog: Dialog }) {
  switch (d.kind) {
    case 'clash': return <Clash d={d} />;
    case 'extension': return <Extension d={d} />;
    case 'note': return <Note d={d} />;
    case 'confirm-delete': return <ConfirmDelete d={d} />;
    case 'save-as': return <SaveAs d={d} />;
    case 'open': return <Open d={d} />;
    case 'print': return <Print d={d} />;
    case 'properties': return <Properties d={d} />;
    case 'extract': return <Extract d={d} />;
    case 'unsaved': return <Unsaved d={d} />;
    case 'hung': return <Hung d={d} />;
    case 'restart': return <Restart />;
    case 'send-check': return <SendCheckDialog d={d} />;
    case 'share': return <Share d={d} />;
    case 'sort': return <SortDialog d={d} />;
    case 'table': return <TableDialog d={d} />;
    case 'passkey': return <Passkey d={d} />;
    case 'run': return <Run d={d} />;
  }
}
