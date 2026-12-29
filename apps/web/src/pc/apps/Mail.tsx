import {
  Archive16Regular, ArrowForward16Regular, ArrowReply16Regular, ArrowReplyAll16Regular, Attach16Regular, ChevronDown16Regular, Delete16Regular, Dismiss12Regular, Drafts16Regular, Flag16Filled, Flag16Regular,
  Folder16Regular, FolderArrowRight16Regular, Mail16Regular, MailInbox16Regular, MailInboxDismiss16Regular, MailUnread16Regular, Search16Regular, Send16Regular, ShieldError16Regular,
} from '@fluentui/react-icons';
import {
  FIXED_FOLDERS, focus, folderName, inFolder, messageOf, navigate, newTab, note, openApp, openMessage, partText, patchMessage, putAway, reportMessage, saveAttachment, searchMail, winOf, write, type MailData, type Message, type Pc,
} from '@lumen/sim';
import { useState, type ReactNode } from 'react';
import { dragLabel, MAIL_DROP } from '../drag.ts';
import { FileIcon } from '../icons.tsx';
import { usePc, usePcStore, useNotPart, useWinAct, useWinKeys } from '../store.ts';
import { Drop, type MenuEntry } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import { ComposePane } from './mail/Compose.tsx';
import { Rules } from './mail/Rules.tsx';
import css from './mail.module.css';

const ICONS: Record<string, ReactNode> = {
  inbox: <MailInbox16Regular />, drafts: <Drafts16Regular />, sent: <Send16Regular />, deleted: <Delete16Regular />, junk: <MailInboxDismiss16Regular />, archive: <Archive16Regular />,
};
const shownTime = (at: string, now: string): string => (at.slice(0, 10) === now.slice(0, 10) ? at.slice(11, 16) : at.slice(5, 10).split('-').reverse().join('/'));

function openLink(pc: Pc, href: string, screen: { w: number; h: number }): void {
  if (href.startsWith('meet.')) {
    openApp(pc, 'meet', undefined, screen);
    return;
  }
  const old = winOf(pc, 'browser');
  if (old) focus(pc, old.id);
  const { data } = old ?? openApp(pc, 'browser', undefined, screen);
  if (old) newTab(pc, data, href);
  else navigate(pc, data, href);
}

function Reading({ message }: { message: Message }) {
  const { update, screen } = usePcStore();
  const [over, setOver] = useState<string | null>(null);
  const look = (href: string) => {
    setOver(href);
    update((pc) => note(pc, `looked-at:${href}`));
  };
  const line = (label: string, people: Message['to']) => people.length > 0 && <p>{label}: {people.map((p) => p.name).join('; ')}</p>;
  return (
    <article className={css.reading} aria-label={message.subject}>
      <h2>{message.subject}</h2>
      <header>
        <p className={css.from} data-t="sender"><b>{message.from.name}</b> <span>&lt;{message.from.address}&gt;</span></p>
        {line('To', message.to)}
        {line('Cc', message.cc)}
        {line('Bcc', message.bcc)}
        <time>{message.at.slice(0, 10).split('-').reverse().join('/')} {message.at.slice(11, 16)}</time>
      </header>
      {message.attachments.length > 0 && (
        <ul className={css.files}>
          {message.attachments.map((a) => (
            <li key={a.name}>
              <button type="button" data-t={`attachment:${a.name}`} title="Open" onClick={() => update((pc) => saveAttachment(pc, message, a, true, screen))}><FileIcon node={{ kind: 'file', name: a.name }} size={20} /> {a.name}</button>
              <Drop t={`attachment-menu:${a.name}`} label={`More for ${a.name}`} entries={[
                { label: 'Open', on: () => update((pc) => saveAttachment(pc, message, a, true, screen)) },
                { label: 'Download', on: () => update((pc) => saveAttachment(pc, message, a, false, screen)) },
              ]}><ChevronDown16Regular /></Drop>
            </li>
          ))}
        </ul>
      )}
      <div className={css.text}>
        {message.body.map((part, i) => (typeof part === 'string' ? <p key={i}>{part}</p> : (
          <p key={i}>
            <a
              className={part.button ? css.linkButton : undefined}
              href={`#${part.href}`}
              data-t={`mail-link:${part.text}`}
              onPointerEnter={() => look(part.href)}
              onPointerLeave={() => setOver(null)}
              onFocus={() => look(part.href)}
              onBlur={() => setOver(null)}
              onClick={(e) => { e.preventDefault(); update((pc) => openLink(pc, part.href, screen)); }}
            >
              {part.text}
            </a>
          </p>
        )))}
      </div>
      {over && <div className={css.over}>{over}</div>}
    </article>
  );
}

export default function Mail({ id }: { id: string }) {
  const store = usePcStore();
  const { update } = store;
  const change = useWinAct(id, 'mail');
  const notPart = useNotPart();
  const box = usePc((pc) => pc.mail);
  const now = usePc((pc) => pc.now);
  const data = usePc((pc) => pc.windows.find((w) => w.id === id)?.data) as MailData;
  const [naming, setNaming] = useState<string | null>(null);
  const message = usePc((pc) => messageOf(pc, data.open));
  const list = data.query.trim() ? searchMail(box, data.query) : inFolder(box, data.folder);
  const reading = message && !data.writing ? message : null;
  const start = (mode: 'reply' | 'reply-all' | 'forward') => () => update((pc) => write(pc, mode, message?.id));

  useWinKeys(id, (e) => {
    const key = e.key.toLowerCase();
    if (e.ctrlKey && key === 'n') update((pc) => write(pc, 'new'));
    else if (reading && e.ctrlKey && key === 'r') start(e.shiftKey ? 'reply-all' : 'reply')();
    else if (reading && e.ctrlKey && key === 'f') start('forward')();
    else if (reading && key === 'delete') update((pc) => putAway(pc, reading.id, 'deleted'));
    else return false;
    return true;
  });

  const unread = (folder: string) => box.messages.filter((m) => m.folder === folder && !m.read).length;
  const folders = [...FIXED_FOLDERS, ...box.folders.map((name) => ({ id: name, name }))];
  const command = (t: string, label: string, icon: ReactNode, on: () => void, words = false) => (
    <button type="button" className={css.command} data-t={t} title={label} aria-label={label} disabled={!reading} onClick={on}>{icon}{words && <span>{label}</span>}</button>
  );
  const moveEntries: MenuEntry[] = folders.filter((f) => f.id !== data.folder && f.id !== 'drafts' && f.id !== 'sent').map((f) => ({ label: f.name, icon: ICONS[f.id] ?? <Folder16Regular />, on: () => update((pc) => { if (reading) putAway(pc, reading.id, f.id); }) }));
  const addFolder = () => {
    const name = naming?.trim();
    if (name) change((_, pc) => { if (!pc.mail.folders.includes(name)) pc.mail.folders.push(name); });
    setNaming(null);
  };

  return (
    <>
      <TitleBar id={id}>
        <label className={css.search}><Search16Regular /><input data-t="mail-search" aria-label="Search mail" placeholder="Search" value={data.query} spellCheck={false} onChange={(e) => { const query = e.target.value; change((d) => { d.query = query; }); }} /></label>
      </TitleBar>
      <div className={css.commands} role="toolbar" aria-label="Mail commands">
        <button type="button" className={css.primary} data-t="new-mail" title="New mail (Ctrl+N)" onClick={() => update((pc) => write(pc, 'new'))}><Mail16Regular /> New mail</button>
        {command('mail-delete', 'Delete', <Delete16Regular />, () => update((pc) => { if (reading) putAway(pc, reading.id, 'deleted'); }), true)}
        {command('archive', 'Archive', <Archive16Regular />, () => update((pc) => { if (reading) putAway(pc, reading.id, 'archive'); }), true)}
        {reading && <Drop t="report" label="Report" className={css.command} entries={[{ label: 'Report phishing', icon: <ShieldError16Regular />, on: () => update((pc) => reportMessage(pc, reading.id, 'phishing')) }, { label: 'Report junk', icon: <MailInboxDismiss16Regular />, on: () => update((pc) => reportMessage(pc, reading.id, 'junk')) }]}><ShieldError16Regular /> <span>Report</span> <ChevronDown16Regular /></Drop>}
        {reading && <Drop t="move-to" label="Move to" className={css.command} entries={moveEntries}><FolderArrowRight16Regular /> <span>Move to</span> <ChevronDown16Regular /></Drop>}
        {command('flag', reading?.flagged ? 'Remove flag' : 'Flag', reading?.flagged ? <Flag16Filled className={css.flagged} /> : <Flag16Regular />, () => update((pc) => { if (reading) patchMessage(pc.mail, reading.id, { flagged: !reading.flagged }); }))}
        {command('unread', 'Mark as unread', <MailUnread16Regular />, () => update((pc) => { if (reading) { patchMessage(pc.mail, reading.id, { read: false }); change((d) => { d.open = null; }); } }))}
        <button type="button" className={css.command} data-t="rules" onClick={() => change((d) => { d.rules = true; })}>Rules</button>
        <button type="button" className={css.command} aria-label="Mail settings" onClick={notPart('Mail settings')}>…</button>
      </div>
      <div className={css.panes}>
        <nav className={css.folders} aria-label="Folders">
          {folders.map((f) => (
            <button key={f.id} type="button" data-t={`mail-folder:${f.name}`} data-drop={f.id === 'drafts' || f.id === 'sent' ? undefined : MAIL_DROP + f.id} aria-current={!data.query && data.folder === f.id} onClick={() => change((d) => Object.assign(d, { folder: f.id, open: null, query: '', writing: false }))}>
              {ICONS[f.id] ?? <Folder16Regular />}<span>{f.name}</span>{unread(f.id) > 0 && f.id !== 'deleted' && <b>{unread(f.id)}</b>}
            </button>
          ))}
          {naming === null ? <button type="button" className={css.newFolder} data-t="new-folder" onClick={() => setNaming('')}>Create new folder</button> : (
            <input className={css.folderName} data-t="folder-name" aria-label="Name of the new folder" value={naming} ref={(el) => el?.focus({ preventScroll: true })} onChange={(e) => setNaming(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addFolder(); if (e.key === 'Escape') setNaming(null); }} onBlur={addFolder} />
          )}
        </nav>
        <section className={css.list} aria-label={data.query ? 'Search results' : folderName(data.folder)}>
          <h2>{data.query ? 'Search results' : folderName(data.folder)}</h2>
          <ul>
            {list.map((m) => (
              <li key={m.id}>
                <button type="button" data-t={`mail:${m.subject || '(no subject)'}`} aria-current={reading?.id === m.id} data-unread={!m.read || undefined} onClick={() => update((pc) => openMessage(pc, m.id))} onPointerDown={(e) => dragLabel(e, store, m.subject || '(no subject)', (target) => { if (target.startsWith(MAIL_DROP)) update((pc) => putAway(pc, m.id, target.slice(MAIL_DROP.length))); })}>
                  <b>{m.folder === 'sent' ? `To: ${m.to.map((p) => p.name).join('; ')}` : m.from.name}</b>
                  <time>{shownTime(m.at, now)}</time>
                  <span>{m.subject || '(no subject)'}</span>
                  <small>{m.body.map(partText).join(' ')}</small>
                  <i>{m.attachments.length > 0 && <Attach16Regular aria-label="With attachment" />}{m.flagged && <Flag16Filled className={css.flagged} aria-label="Flagged" />}</i>
                </button>
              </li>
            ))}
          </ul>
          {!list.length && <p className={css.empty}>{data.query ? 'No message with these words.' : 'Nothing in this folder.'}</p>}
        </section>
        <div className={css.pane}>
          {data.compose && data.writing ? <ComposePane key={data.compose.source ?? 'new'} compose={data.compose} change={change} /> : reading ? (
            <>
              <div className={css.answers}>
                {command('reply', 'Reply', <ArrowReply16Regular />, start('reply'), true)}
                {command('reply-all', 'Reply all', <ArrowReplyAll16Regular />, start('reply-all'), true)}
                {command('forward', 'Forward', <ArrowForward16Regular />, start('forward'), true)}
              </div>
              <Reading key={reading.id} message={reading} />
            </>
          ) : <p className={css.empty}>Select a message to read it.</p>}
          {data.compose && !data.writing && (
            <div className={css.draft}>
              <button type="button" data-t="draft" onClick={() => change((d) => { d.writing = true; })}><Drafts16Regular /> {data.compose.subject || '(no subject)'}: go on writing</button>
              <button type="button" aria-label="Discard the draft" onClick={() => change((d) => { d.compose = null; })}><Dismiss12Regular /></button>
            </div>
          )}
        </div>
      </div>
      {data.rules && <Rules close={() => change((d) => { d.rules = false; })} />}
    </>
  );
}
