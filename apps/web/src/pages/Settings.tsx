import { useState } from 'react';
import { Link } from 'react-router';
import { deleteEverything, signOut, useAccount } from '../course/account.ts';
import css from '../course/course.module.css';
import { Head, Page } from '../course/ui.tsx';
import { ApiError, OfflineError } from '../lib/api.ts';
import { exportAll } from '../lib/mydata.ts';
import { setPrefs, usePrefs } from '../lib/prefs.ts';
import { saveAs } from '../lib/report.ts';
import { t } from '../text/en.ts';

const text = t.data;

function YourData() {
  const { account, link, waiting } = useAccount();
  const [asking, setAsking] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const learner = account?.role === 'learner';
  const online = async (what: () => Promise<void>, after: string) => {
    try {
      await what();
      setSaid(after);
    } catch (error) {
      if (error instanceof OfflineError) setSaid(text.needsLine);
      else if (error instanceof ApiError) setSaid(text.signedOut);
      else throw error;
    }
    setAsking(false);
  };
  return (
    <div className={css.body} style={{ borderTop: '1px solid var(--rule)' }}>
      <h2>{text.title}</h2>
      {learner ? <p>{text.shared} <Link to="/mentor">{text.see}</Link></p> : <p>{text.onlyHere}</p>}
      {account?.role === 'mentor' && <p>{text.asMentor(account.name)} <Link to="/mentor">{text.toMentor}</Link></p>}
      {learner && <p className={link === 'signed-out' ? css.meaning : css.soft}>{link === 'signed-out' ? text.signedOut : link === 'offline' ? text.waits(waiting) : text.saved}</p>}
      <p>{text.never}</p>
      <div className={css.actions}>
        <button type="button" className={css.other} onClick={() => void exportAll().then((zip) => saveAs(zip, text.files.zip))}>{text.export}</button>
        {!asking && <button type="button" className={css.other} onClick={() => setAsking(true)}>{text.delete}</button>}
        {account && <button type="button" className={css.link} onClick={() => void online(signOut, text.out)}>{text.signOut}</button>}
      </div>
      {asking && (
        <div className={css.meaning} role="group" aria-label={text.delete}>
          <p>{learner ? text.sureBoth : text.sure}</p>
          <div className={css.actions} style={{ marginTop: 10 }}>
            <button type="button" className={css.other} onClick={() => setAsking(false)}>{text.no}</button>
            <button type="button" className={css.other} onClick={() => void online(deleteEverything, text.deleted)}>{text.yes}</button>
          </div>
        </div>
      )}
      <p role="status">{said}</p>
    </div>
  );
}

export function Settings() {
  const prefs = usePrefs();
  return (
    <Page>
      <Head title={t.settings.title} />
      <section className={css.sheet}>
        <div className={css.body}>
          <label className={css.check}><input type="checkbox" checked={prefs.sound} onChange={(e) => setPrefs({ sound: e.target.checked })} />{t.settings.sound}</label>
          <label className={css.check}><input type="checkbox" checked={prefs.slow} onChange={(e) => setPrefs({ slow: e.target.checked })} />{t.settings.slow}</label>
          <p className={css.soft}>{t.settings.size}</p>
        </div>
        <YourData />
      </section>
    </Page>
  );
}
