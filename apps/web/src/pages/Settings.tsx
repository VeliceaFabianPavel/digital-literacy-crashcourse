import css from '../course/course.module.css';
import { Head, Page } from '../course/ui.tsx';
import { setPrefs, usePrefs } from '../lib/prefs.ts';
import { t } from '../text/en.ts';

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
      </section>
    </Page>
  );
}
