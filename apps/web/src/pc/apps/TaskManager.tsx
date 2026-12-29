import { AppsListDetail20Regular, DataUsage20Regular, Gauge20Regular, History20Regular, People20Regular, Prohibited16Regular, Rocket20Regular, Settings20Regular, TaskListSquareLtr20Regular, Wrench20Regular } from '@fluentui/react-icons';
import { endTask, titleOf, winOf, type Pc } from '@lumen/sim';
import { AppIcon } from '../icons.tsx';
import { useNotPart, usePc, usePcStore, useWinAct } from '../store.ts';
import { TitleBar } from '../Window.tsx';
import css from './taskmgr.module.css';

/** What Windows itself always does. These rows make the list look like a real one, and ending them is not offered. */
const WINDOWS_ITSELF = [
  { id: 'win-explorer', name: 'Windows Explorer', cpu: 0.4, memory: 96 },
  { id: 'win-dwm', name: 'Desktop Window Manager', cpu: 0.8, memory: 74 },
  { id: 'win-av', name: 'Antimalware Service Executable', cpu: 0.3, memory: 168 },
];
interface Row { id: string; name: string; status: string; cpu: number; memory: number; app?: Pc['windows'][number]['app'] }

const memoryOf = (id: string): number => 60 + (Number(id.replace(/\D/g, '')) * 47) % 210;
const heat = (part: number): string => `color-mix(in srgb, #f6a623 ${Math.round(Math.min(1, part) * 85)}%, transparent)`;

const PAGES = [
  { id: 'processes', name: 'Processes', icon: <AppsListDetail20Regular /> },
  { id: null, name: 'Performance', icon: <DataUsage20Regular /> },
  { id: null, name: 'App history', icon: <History20Regular /> },
  { id: 'startup', name: 'Startup apps', icon: <Gauge20Regular /> },
  { id: null, name: 'Users', icon: <People20Regular /> },
  { id: null, name: 'Details', icon: <TaskListSquareLtr20Regular /> },
  { id: null, name: 'Services', icon: <Wrench20Regular /> },
] as const;

export default function TaskManager({ id }: { id: string }) {
  const store = usePcStore();
  const { update } = store;
  const change = useWinAct(id, 'taskmgr');
  const notPart = useNotPart();
  const page = usePc((pc) => winOf(pc, 'taskmgr')?.data.page);
  const selected = usePc((pc) => winOf(pc, 'taskmgr')?.data.selected ?? null);
  const windows = usePc((pc) => pc.windows);
  const load = usePc((pc) => pc.system.load);
  const startup = usePc((pc) => pc.system.startup);
  const apps: Row[] = windows.map((w) => ({ id: w.id, name: w.app === 'taskmgr' ? w.title : titleOf(store.get(), w), status: w.frozen ? 'Not responding' : '', cpu: w.frozen ? 24.6 : w.id === id ? 1.2 : 0.1, memory: memoryOf(w.id) + (w.frozen ? 700 : 0), app: w.app }));
  const background: Row[] = [...load, ...WINDOWS_ITSELF].map((p) => ({ ...p, status: '' }));
  const all = [...apps, ...background];
  const cpu = Math.min(100, all.reduce((sum, r) => sum + r.cpu, 0));
  const memory = Math.min(97, 38 + all.reduce((sum, r) => sum + r.memory, 0) / 90);
  const select = (row: string) => () => change((d) => { d.selected = row; });
  const canEnd = all.some((r) => r.id === selected && !r.id.startsWith('win-'));
  const item = startup.find((s) => s.id === selected);
  const list = (title: string, rows: Row[]) => (
    <tbody>
      <tr><th colSpan={4} scope="rowgroup">{title} ({rows.length})</th></tr>
      {rows.map((r) => (
        <tr key={r.id} aria-selected={r.id === selected} onClick={select(r.id)}>
          <td><button type="button" data-t={`process:${r.name}`} onClick={select(r.id)}>{r.app ? <AppIcon app={r.app} size={16} /> : <Settings20Regular fontSize={16} />}{r.name}</button></td>
          <td className={css.status}>{r.status}</td>
          <td style={{ background: heat(r.cpu / 60) }}>{r.cpu.toFixed(1)}%</td>
          <td style={{ background: heat(r.memory / 1600) }}>{r.memory.toFixed(1)} MB</td>
        </tr>
      ))}
    </tbody>
  );
  return (
    <>
      <TitleBar id={id} />
      <div className={css.layout}>
        <nav aria-label="Pages">
          {PAGES.map((p) => <button key={p.name} type="button" data-t={`tm:${p.name}`} aria-current={p.id === page ? 'page' : undefined} onClick={p.id ? () => change((d) => Object.assign(d, { page: p.id, selected: null })) : notPart(p.name)}>{p.icon}{p.name}</button>)}
        </nav>
        {page === 'startup' ? (
          <section aria-label="Startup apps">
            <header>
              <h1>Startup apps</h1>
              <button type="button" data-t="startup-on" disabled={!item || item.on} onClick={() => update((pc) => { for (const s of pc.system.startup) if (s.id === selected) s.on = true; })}>Enable</button>
              <button type="button" data-t="startup-off" disabled={!item?.on} onClick={() => update((pc) => { for (const s of pc.system.startup) if (s.id === selected) s.on = false; })}><Prohibited16Regular /> Disable</button>
            </header>
            <div className={css.scroll}>
              <table>
                <thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col">Startup impact</th></tr></thead>
                <tbody>
                  {startup.map((s) => (
                    <tr key={s.id} aria-selected={s.id === selected} onClick={select(s.id)}>
                      <td><button type="button" data-t={`startup-item:${s.name}`} onClick={select(s.id)}>{s.name}</button></td><td>{s.on ? 'Enabled' : 'Disabled'}</td><td>{s.on ? s.impact : 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section aria-label="Processes">
            <header>
              <h1>Processes</h1>
              <button type="button" onClick={notPart('Run new task')}><Rocket20Regular fontSize={16} /> Run new task</button>
              <button type="button" data-t="end-task" disabled={!canEnd} onClick={() => update((pc) => { if (selected) endTask(pc, selected); })}><Prohibited16Regular /> End task</button>
            </header>
            <div className={css.scroll}>
              <table>
                <thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col" style={{ background: heat(cpu / 100) }}><b>{Math.round(cpu)}%</b>CPU</th><th scope="col" style={{ background: heat(memory / 160) }}><b>{Math.round(memory)}%</b>Memory</th></tr></thead>
                {list('Apps', apps)}
                {list('Background processes', background)}
              </table>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
