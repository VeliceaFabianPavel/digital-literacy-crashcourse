import { CallEnd20Regular, Chat24Regular, HandRight24Regular, Mic24Regular, MicOff24Regular, People24Regular, Send16Regular, ShareScreenStart20Regular, ShareScreenStart24Regular, Video24Regular, VideoOff24Regular } from '@fluentui/react-icons';
import { joinMeeting, leaveMeeting, presentWindow, shareableWindows, titleOf, writeInMeeting, type MeetData, type Meeting } from '@lumen/sim';
import { useState } from 'react';
import { AppIcon } from '../icons.tsx';
import { usePc, usePcStore, useWinAct } from '../store.ts';
import { Button } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './talk.module.css';

const initials = (name: string): string => name.split(' ').map((w) => w[0]).join('');
const COLOURS = ['#7a4a21', '#1f5c45', '#6a3154', '#17497a', '#6d5a0c'];
export const Face = ({ name, size = 72 }: { name: string; size?: number }) => (
  <span className={css.face} style={{ width: size, height: size, fontSize: size * 0.36, background: COLOURS[name.length % COLOURS.length] }} aria-hidden="true">{initials(name)}</span>
);

type SetMeeting = (change: (meeting: Meeting) => void) => void;

function MicAndCamera({ meeting, set }: { meeting: Meeting; set: SetMeeting }) {
  return (
    <>
      <button type="button" data-t="meet-camera" aria-pressed={meeting.camera} onClick={() => set((m) => { m.camera = !m.camera; })}>{meeting.camera ? <Video24Regular /> : <VideoOff24Regular />}<span>Camera {meeting.camera ? 'on' : 'off'}</span></button>
      <button type="button" data-t="meet-mic" aria-pressed={meeting.mic} onClick={() => set((m) => { m.mic = !m.mic; })}>{meeting.mic ? <Mic24Regular /> : <MicOff24Regular />}<span>{meeting.mic ? 'Mute' : 'Unmute'}</span></button>
    </>
  );
}

function Picker({ id }: { id: string }) {
  const { update } = usePcStore();
  const change = useWinAct(id, 'meet');
  const pc = usePc((p) => p);
  return (
    <section className={css.picker} aria-label="Share content">
      <h3>What do you want to share?</h3>
      <button type="button" data-t="share-screen" onClick={() => update((p) => presentWindow(p, null))}><ShareScreenStart24Regular /><span><b>Entire screen</b><br />Everybody sees everything on your screen</span></button>
      <h4>One window</h4>
      {shareableWindows(pc).map((w) => <button key={w.id} type="button" data-t={`share-window:${titleOf(pc, w)}`} onClick={() => update((p) => presentWindow(p, w.id))}><AppIcon app={w.app} size={24} /><span><b>{titleOf(pc, w)}</b></span></button>)}
      {!shareableWindows(pc).length && <p>No window is open. Open the file first, then share.</p>}
      <Button t="cancel-share" onClick={() => change((d) => { d.picker = false; })}>Cancel</Button>
    </section>
  );
}

export default function Meet({ id }: { id: string }) {
  const { update } = usePcStore();
  const change = useWinAct(id, 'meet');
  const data = usePc((pc) => pc.windows.find((w) => w.id === id)?.data) as MeetData;
  const meeting = usePc((pc) => pc.meeting);
  const [side, setSide] = useState<'chat' | 'people' | null>('chat');
  const [text, setText] = useState('');
  const set: SetMeeting = (f) => update((pc) => { if (pc.meeting) f(pc.meeting); });
  const send = () => { update((pc) => writeInMeeting(pc, text)); setText(''); };

  if (!meeting) return <><TitleBar id={id} /><div className={css.lobby}><h2>No meetings today</h2></div></>;
  if (data.view !== 'call') {
    return (
      <>
        <TitleBar id={id} />
        <div className={css.lobby}>
          <h2>{meeting.title}</h2>
          <p>{data.view === 'left' ? 'You left the meeting.' : `${meeting.people.join(', ')} ${meeting.people.length === 1 ? 'is' : 'are'} in the meeting.`}</p>
          <div className={css.preview}>{meeting.camera ? <><Face name="You" size={90} /><p>Your camera picture</p></> : <><VideoOff24Regular /><p>Your camera is off</p></>}</div>
          <div className={css.tools}><MicAndCamera meeting={meeting} set={set} /></div>
          <Button t="join" accent onClick={() => update(joinMeeting)}>{data.view === 'left' ? 'Join again' : 'Join now'}</Button>
        </div>
      </>
    );
  }
  const { sharing } = meeting;
  return (
    <>
      <TitleBar id={id} />
      <div className={css.call}>
        <div className={css.tools} role="toolbar" aria-label="Meeting controls">
          <b className={css.title}>{meeting.title}</b>
          <button type="button" data-t="meet-chat" aria-pressed={side === 'chat'} onClick={() => setSide(side === 'chat' ? null : 'chat')}><Chat24Regular /><span>Chat</span></button>
          <button type="button" data-t="meet-people" aria-pressed={side === 'people'} onClick={() => setSide(side === 'people' ? null : 'people')}><People24Regular /><span>People</span></button>
          <button type="button" data-t="meet-hand" aria-pressed={meeting.hand} onClick={() => set((m) => { m.hand = !m.hand; })}><HandRight24Regular /><span>{meeting.hand ? 'Lower' : 'Raise'}</span></button>
          <MicAndCamera meeting={meeting} set={set} />
          {sharing ? <button type="button" data-t="stop-sharing" onClick={() => set((m) => { m.sharing = null; })}><ShareScreenStart24Regular /><span>Stop</span></button>
            : <button type="button" data-t="meet-share" aria-expanded={data.picker} onClick={() => change((d) => { d.picker = !d.picker; })}><ShareScreenStart24Regular /><span>Share</span></button>}
          <button type="button" className={css.leave} data-t="leave" onClick={() => update(leaveMeeting)}><CallEnd20Regular /> Leave</button>
        </div>
        {sharing && <p className={css.sharing} role="status"><ShareScreenStart20Regular /> {sharing.kind === 'screen' ? 'Everybody sees your entire screen' : `Everybody sees: ${sharing.title}`}</p>}
        <div className={css.room}>
          <ul className={css.tiles}>
            {meeting.people.map((p) => <li key={p}><Face name={p} /><span>{p}</span></li>)}
            <li><Face name="You" /><span>You{!meeting.mic && ' (muted)'}</span>{meeting.hand && <HandRight24Regular className={css.hand} />}</li>
          </ul>
          {side === 'chat' && (
            <section className={css.side} aria-label="Meeting chat">
              <ul>{meeting.lines.map((l, i) => <li key={`${l.who}${i}`}><b>{l.who}</b><br />{l.text}</li>)}</ul>
              <form onSubmit={(e) => { e.preventDefault(); send(); }}><input data-t="meet-chat-text" aria-label="Message to everybody in the meeting" placeholder="Write to everybody" value={text} spellCheck={false} autoComplete="off" onChange={(e) => setText(e.target.value)} /><button type="submit" aria-label="Send" data-t="meet-send"><Send16Regular /></button></form>
            </section>
          )}
          {side === 'people' && <section className={css.side} aria-label="People"><ul>{[...meeting.people, 'You'].map((p) => <li key={p}>{p}</li>)}</ul></section>}
        </div>
        {data.picker && <Picker id={id} />}
      </div>
    </>
  );
}
