import type { Pc } from '@lumen/sim';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { dropThing } from '../course/db.ts';
import { keepSaved } from '../course/keep.ts';
import { ownPc, saveOwnPc } from '../course/own.ts';
import { dayNow } from '../course/store.ts';
import css from '../player/bench.module.css';
import { TooSmall, useWide, Workbench } from '../player/Workbench.tsx';
import { createPcStore, type PcStore } from '../pc/store.ts';
import { t } from '../text/en.ts';

/** His own practice PC, without a task. It keeps everything that he does on it. */
export default function OwnPc() {
  const go = useNavigate();
  const wide = useWide();
  const [store, setStore] = useState<PcStore | null>(null);
  useEffect(() => {
    let live = true;
    let end = () => {};
    const start = (pc: Pc) => {
      if (!live) return;
      const made = createPcStore(pc);
      end = keepSaved(made, () => void saveOwnPc(made.get()));
      void saveOwnPc(made.get());
      setStore(made);
    };
    void ownPc(dayNow()).then(start);
    return () => {
      live = false;
      end();
    };
  }, []);
  if (!wide) return <TooSmall><button type="button" className={css.plain} onClick={() => void go('/')}>{t.learn.toDay}</button></TooSmall>;
  if (!store) return null;
  const reset = async () => {
    await dropThing('own-pc');
    store.set(await ownPc(dayNow()));
  };
  return (
    <Workbench store={store} mode={t.modes.own} title={t.own.title} reset={() => void reset()} leave={() => void go('/')}>
      <h1 style={{ fontSize: '1.25rem' }}>{t.own.title}</h1>
      {t.own.text.map((p) => <p key={p}>{p}</p>)}
      <button type="button" className={css.main} onClick={() => void go('/')}>{t.learn.toDay}</button>
    </Workbench>
  );
}
