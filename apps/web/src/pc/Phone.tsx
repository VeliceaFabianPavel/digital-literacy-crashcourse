import { answerPhone, type Phone as PhoneState } from '@lumen/sim';
import css from '../player/bench.module.css';
import { t } from '../text/en.ts';
import type { PcStore } from './store.ts';

/** His phone on the desk. It shows codes, and it asks if a sign-in is his own. */
export function Phone({ store, phone }: { store: PcStore; phone: PhoneState }) {
  const newest = phone.messages.at(-1);
  const last = phone.answered.at(-1);
  const answer = (yes: boolean) => () => store.update((pc) => answerPhone(pc, yes));
  return (
    <section className={css.phone} aria-label={t.desk.phone} data-t="phone">
      <h3>{t.desk.phone}</h3>
      <div role="status">
        {phone.prompt ? (
          <>
            <b>{t.desk.asks(phone.prompt.service)}</b>
            <p>{phone.prompt.place}</p>
          </>
        ) : newest ? (
          <>
            <b>{newest.from}</b>
            <p>{newest.text}</p>
          </>
        ) : <p>{t.desk.phoneEmpty}</p>}
        {!phone.prompt && last && <p>{last.approved ? t.desk.allowed : t.desk.refused}</p>}
      </div>
      {phone.prompt && (
        <div className={css.phoneAnswer}>
          <button type="button" className={css.plain} data-t="phone:yes" onClick={answer(true)}>{t.desk.yes}</button>
          <button type="button" className={css.plain} data-t="phone:no" onClick={answer(false)}>{t.desk.no}</button>
        </div>
      )}
    </section>
  );
}
