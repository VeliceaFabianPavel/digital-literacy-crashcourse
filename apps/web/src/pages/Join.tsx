import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { signIn } from '../course/account.ts';
import css from '../course/course.module.css';
import { Head, Page } from '../course/ui.tsx';
import { ApiError, OfflineError } from '../lib/api.ts';
import { t } from '../text/en.ts';

const PIN_LENGTH = 6;

function problemText(error: unknown): string {
  if (error instanceof OfflineError) return t.join.offline;
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 423) return t.join.locked(new Date(error.body.until ?? Date.now()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
  if (error.status === 429) return t.join.slow;
  if (error.body.error === 'pin') return t.join.wrongPin(error.body.left ?? 0);
  return t.join.wrongLink;
}

/** The personal link leads here. Its secret part stands behind the #, so it never appears in the lists of a server. */
export default function Join() {
  const { hash } = useLocation();
  const go = useNavigate();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const key = hash.slice(1);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (pin.length !== PIN_LENGTH) {
      setProblem(t.join.short(pin.length));
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const { role } = await signIn(key, pin);
      await go(role === 'mentor' ? '/mentor' : '/', { replace: true });
    } catch (error) {
      setProblem(problemText(error));
      setPin('');
    } finally {
      setBusy(false);
    }
  };
  if (!key) return <Page><Head title={t.join.title}><p>{t.join.noKey}</p></Head><Link className={css.other} to="/">{t.join.without}</Link></Page>;
  return (
    <Page>
      <Head title={t.join.title}><p>{t.join.text}</p></Head>
      <section className={css.sheet}>
        <form className={css.body} onSubmit={(e) => void send(e)} noValidate>
          <div className={css.field}>
            <label htmlFor="pin"><b>{t.join.pin}</b></label>
            <input id="pin" inputMode="numeric" autoComplete="off" maxLength={PIN_LENGTH} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-describedby="pin-problem" style={{ maxWidth: '10rem', fontSize: '1.3125rem', letterSpacing: '0.2em' }} />
          </div>
          <p id="pin-problem" role="alert" className={problem ? css.meaning : undefined}>{problem}</p>
          <div className={css.actions}><button type="submit" className={css.next} disabled={busy}>{t.join.enter}</button></div>
        </form>
      </section>
    </Page>
  );
}
