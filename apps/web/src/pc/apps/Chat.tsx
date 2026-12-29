import { Dismiss12Regular, Send16Regular, ThumbLike16Filled, ThumbLike16Regular } from '@fluentui/react-icons';
import { channelOf, ME_IN_CHAT, online, openChannel, react, say, type ChatData } from '@lumen/sim';
import { useEffect, useRef } from 'react';
import { SnipPicture } from '../pictures.tsx';
import { usePc, usePcStore, useWinAct } from '../store.ts';
import { TitleBar } from '../Window.tsx';
import { Face } from './Meet.tsx';
import css from './talk.module.css';

export default function Chat({ id }: { id: string }) {
  const { update } = usePcStore();
  const change = useWinAct(id, 'chat');
  const data = usePc((pc) => pc.windows.find((w) => w.id === id)?.data) as ChatData;
  const channels = usePc((pc) => pc.chat.channels);
  const channel = usePc((pc) => channelOf(pc, data.channel));
  const connected = usePc(online);
  const end = useRef<HTMLLIElement>(null);
  const count = channel?.lines.length ?? 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls when a line is added
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [count, data.channel]);
  const send = () => change((d, pc) => {
    if (say(pc, d.channel, d.draft, ME_IN_CHAT, d.picture)) Object.assign(d, { draft: '', picture: null });
  });
  const group = (many: boolean) => channels.filter((c) => c.people.length > 1 === many).map((c) => (
    <button key={c.id} type="button" data-t={`channel:${c.name}`} aria-current={c.id === data.channel} data-unread={c.unread || undefined} onClick={() => update((pc) => openChannel(pc, c.id))}>
      {many ? <span className={css.hash}>#</span> : <Face name={c.name} size={24} />}<span>{c.name}</span>
    </button>
  ));
  return (
    <>
      <TitleBar id={id} />
      <div className={css.chat}>
        <nav aria-label="Chats"><h3>Groups</h3>{group(true)}<h3>People</h3>{group(false)}</nav>
        {channel ? (
          <section aria-label={channel.name}>
            <header><b>{channel.name}</b><span>{channel.people.length > 1 ? `${channel.people.length + 1} people read this: ${channel.people.join(', ')} and you` : `Only you and ${channel.name}`}</span></header>
            <ul>
              {channel.lines.map((l) => (
                <li key={l.id} data-mine={l.who === ME_IN_CHAT || undefined}>
                  <p><b>{l.who}</b> <time>{l.at.slice(11, 16)}</time></p>
                  {l.picture && <SnipPicture snip={l.picture} className={css.shot} />}
                  {l.text && <p className={css.bubble}>{l.text}</p>}
                  {l.who !== ME_IN_CHAT && <button type="button" aria-pressed={Boolean(l.reaction)} aria-label="Like" data-t={`like:${l.id}`} onClick={() => update((pc) => react(pc, channel.id, l.id))}>{l.reaction ? <ThumbLike16Filled /> : <ThumbLike16Regular />}</button>}
                </li>
              ))}
              <li ref={end} aria-hidden="true" />
            </ul>
            {!connected && <p className={css.offline} role="alert">No internet connection. Your message is sent when you are connected and press Send again.</p>}
            {data.picture && <p className={css.ready}><SnipPicture snip={data.picture} className={css.shot} /><button type="button" aria-label="Remove the picture" data-t="remove-picture" onClick={() => change((d) => { d.picture = null; })}><Dismiss12Regular /></button></p>}
            <form onSubmit={(e) => { e.preventDefault(); send(); }}>
              <textarea rows={Math.min(5, data.draft.split('\n').length)} data-t="chat-text" aria-label={`Message to ${channel.name}`} placeholder={`Write to ${channel.name}`} value={data.draft} spellCheck={false} autoComplete="off" onChange={(e) => { const draft = e.target.value; change((d) => { d.draft = draft; }); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <button type="submit" aria-label="Send" data-t="chat-send"><Send16Regular /></button>
            </form>
          </section>
        ) : <p className={css.none}>Choose a group or a person on the left.</p>}
      </div>
    </>
  );
}
