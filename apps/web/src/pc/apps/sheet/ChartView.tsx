import { formatGeneral, type Chart, type ChartData } from '@lumen/sim';
import css from './sheet.module.css';

const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const CHART = { w: 380, h: 236 };
const BOX = { left: 52, right: 14, top: 40, bottom: 30 };

/** Round numbers for the axis: 0, 200, 400, 600. */
export function ticks(max: number, min = 0): number[] {
  const span = Math.max(max, 0) - Math.min(min, 0) || 1;
  const rough = span / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 5, 10].find((n) => n * power >= rough) ?? 10) * power;
  const first = Math.floor(Math.min(min, 0) / step);
  const last = Math.ceil(Math.max(max, 0) / step);
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}

const cut = (text: string, room: number) => (text.length > room ? `${text.slice(0, Math.max(1, room - 1))}…` : text);
/** A long label goes on up to three lines, as "Harbour / Street / Bakery". */
export function wrap(label: string, room: number): string[] {
  const parts: string[] = [];
  for (const word of label.split(' ')) {
    const last = parts.at(-1);
    if (last !== undefined && (`${last} ${word}`.length <= room || parts.length === 3)) parts[parts.length - 1] = `${last} ${word}`;
    else parts.push(word);
  }
  return parts.map((part) => cut(part, room));
}
const number = (n: number) => (Math.abs(n) >= 1000 ? n.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : formatGeneral(n));

function Legend({ names, y }: { names: string[]; y: number }) {
  const width = names.map((n) => cut(n, 16).length * 6 + 26);
  const all = width.reduce((a, b) => a + b, 0);
  let x = Math.max(4, (CHART.w - all) / 2);
  return names.map((name, i) => {
    const at = x;
    x += width[i] ?? 0;
    return <g key={i}><rect x={at} y={y - 8} width={9} height={9} fill={COLORS[i % COLORS.length]} /><text x={at + 13} y={y}>{cut(name, 16)}</text></g>;
  });
}

function Pie({ labels, values, name }: { labels: string[]; values: number[]; name: string }) {
  const parts = values.map((v) => Math.max(0, v));
  const all = parts.reduce((a, b) => a + b, 0);
  const [cx, cy, r] = [CHART.w / 2, 122, 76];
  let turn = 0;
  const spot = (t: number) => `${cx + r * Math.sin(t * 2 * Math.PI)} ${cy - r * Math.cos(t * 2 * Math.PI)}`;
  return (
    <>
      {all > 0 && parts.map((v, i) => {
        const share = v / all;
        const from = turn;
        turn += share;
        if (!share) return null;
        const d = share > 0.9999 ? `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0` : `M${cx} ${cy}L${spot(from)}A${r} ${r} 0 ${share > 0.5 ? 1 : 0} 1 ${spot(turn)}Z`;
        return <path key={i} d={d} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={2}><title>{`${name} "${labels[i]}": ${number(v)} (${Math.round(share * 100)}%)`}</title></path>;
      })}
      <Legend names={labels} y={CHART.h - 12} />
    </>
  );
}

function Plot({ kind, data }: { kind: 'column' | 'line'; data: ChartData }) {
  const { labels, series } = data;
  const all = series.flatMap((s) => s.values);
  const lines = ticks(Math.max(0, ...all), Math.min(0, ...all));
  const [low, high] = [lines[0] ?? 0, lines.at(-1) ?? 1];
  const width = CHART.w - BOX.left - BOX.right;
  const every = Math.ceil(labels.length / 12);
  const under = labels.map((l) => wrap(l, Math.floor((width / Math.max(1, labels.length)) * every / 5.4)));
  const bottom = CHART.h - BOX.bottom - (series.length > 1 ? 18 : 0) - (Math.max(1, ...under.map((l) => l.length)) - 1) * 12;
  const y = (n: number) => bottom - ((n - low) / (high - low)) * (bottom - BOX.top);
  const slot = width / Math.max(1, labels.length);
  const bar = Math.min(24, (slot * 0.68) / Math.max(1, series.length));
  const middle = (i: number) => BOX.left + slot * (i + 0.5);
  return (
    <>
      {lines.map((n) => <g key={n}><line x1={BOX.left} x2={CHART.w - BOX.right} y1={y(n)} y2={y(n)} stroke={n === 0 ? '#8a8a8a' : '#e0e0e0'} /><text x={BOX.left - 6} y={y(n) + 4} textAnchor="end">{number(n)}</text></g>)}
      {under.map((parts, i) => i % every === 0 && <text key={i} textAnchor="middle">{parts.map((part, k) => <tspan key={k} x={middle(i)} y={bottom + 15 + k * 12}>{part}</tspan>)}</text>)}
      {series.map((s, k) => {
        const color = COLORS[k % COLORS.length];
        const tip = (i: number) => <title>{`Series "${s.name}" Point "${labels[i]}" Value: ${number(s.values[i] ?? 0)}`}</title>;
        if (kind === 'line') {
          return (
            <g key={k}>
              <polyline points={s.values.map((v, i) => `${middle(i)},${y(v)}`).join(' ')} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {s.values.map((v, i) => <circle key={i} cx={middle(i)} cy={y(v)} r={4} fill={color} stroke="#fff" strokeWidth={2}>{tip(i)}</circle>)}
            </g>
          );
        }
        return s.values.map((v, i) => {
          const x = middle(i) + (k - series.length / 2) * bar + 1;
          return <rect key={`${k}.${i}`} x={x} y={Math.min(y(v), y(0))} width={Math.max(1, bar - 2)} height={Math.max(0, Math.abs(y(v) - y(0)))} fill={color}>{tip(i)}</rect>;
        });
      })}
      {series.length > 1 && <Legend names={series.map((s) => s.name)} y={CHART.h - 12} />}
    </>
  );
}

/** A chart as it lies on the sheet. The title is drawn by the window, because he can change it. */
export function ChartView({ chart, data }: { chart: Chart; data: ChartData }) {
  const first = data.series[0];
  const words = data.series.map((s) => `${s.name}: ${data.labels.map((l, i) => `${l} ${number(s.values[i] ?? 0)}`).join(', ')}`).join('. ');
  return (
    <svg className={css.chartSvg} viewBox={`0 0 ${CHART.w} ${CHART.h}`} role="img" aria-label={`${chart.title}. ${words}`}>
      {chart.kind === 'pie' ? first && <Pie labels={data.labels} values={first.values} name={first.name} /> : <Plot kind={chart.kind} data={data} />}
    </svg>
  );
}
