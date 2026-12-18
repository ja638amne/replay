import { useMemo, useState } from 'react';
import { Table2, BarChart3 } from 'lucide-react';

// Single-series charts: one validated hue (butter-deep #8A6A12 passes contrast/lightness on white).
const MARK = '#8A6A12';
const GRID = '#EFE8DC';

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
const fmtTick = (v, money) => (money ? 'RM ' : '') + (v >= 10000 ? `${Math.round(v / 1000)}K` : v.toLocaleString('en-MY'));

/** Chart card with a chart/table toggle (table = accessible alternative). */
export function ChartCard({ title, subtitle, children, table }) {
  const [view, setView] = useState('chart');
  return (
    <section className="card">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold m-0">{title}</h2>
          {subtitle && <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>{subtitle}</p>}
        </div>
        <div className="segmented" role="group" aria-label="View">
          <button aria-pressed={view === 'chart'} onClick={() => setView('chart')} aria-label="Chart view"><BarChart3 size={14} /></button>
          <button aria-pressed={view === 'table'} onClick={() => setView('table')} aria-label="Table view"><Table2 size={14} /></button>
        </div>
      </div>
      {view === 'chart' ? children : table}
    </section>
  );
}

/** Vertical columns over time with hover tooltip; only the maximum is direct-labelled. */
export function ColumnChart({ data, valueKey, labelKey, money = false, secondary }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = 220, padL = 56, padB = 28, padT = 20, padR = 8;
  const max = niceMax(Math.max(...data.map(d => d[valueKey]), 0));
  const ticks = [0, max / 2, max];
  const band = (W - padL - padR) / data.length;
  const barW = Math.min(24, band * 0.5);
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const peak = useMemo(() => data.reduce((m, d, i) => (d[valueKey] > (data[m]?.[valueKey] ?? -1) ? i : m), 0), [data, valueKey]);
  const allZero = data.every(d => !d[valueKey]);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Column chart. ${data.map(d => `${d[labelKey]}: ${fmtTick(d[valueKey], money)}`).join('; ')}`}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#6B5445">{fmtTick(t, money)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + band * i + band / 2;
          const v = d[valueKey];
          const top = y(v), base = y(0), h = Math.max(0, base - top), r = Math.min(4, h);
          return (
            <g key={d[labelKey]} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}>
              <rect x={cx - band / 2} y={padT} width={band} height={H - padT - padB} fill={hover === i ? 'rgba(61,46,36,0.04)' : 'transparent'} />
              {h > 0 && (
                <path d={`M${cx - barW / 2},${base} V${top + r} Q${cx - barW / 2},${top} ${cx - barW / 2 + r},${top} H${cx + barW / 2 - r} Q${cx + barW / 2},${top} ${cx + barW / 2},${top + r} V${base} Z`} fill={MARK} />
              )}
              {i === peak && v > 0 && <text x={cx} y={top - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#3D2E24">{fmtTick(v, money)}</text>}
              <text x={cx} y={H - 9} textAnchor="middle" fontSize="11" fill="#6B5445">{String(d[labelKey]).split(' ')[0]}</text>
            </g>
          );
        })}
        <line x1={padL} x2={W - padR} y1={y(0)} y2={y(0)} stroke="#D8CDBB" strokeWidth="1" />
      </svg>
      {allZero && <p className="absolute inset-0 flex items-center justify-center text-sm m-0" style={{ color: 'var(--brown-mid)' }}>No sales in this period yet</p>}
      {hover != null && (
        <div className="absolute top-0 pointer-events-none px-3 py-2 text-xs shadow-piecen-md border"
          style={{ left: `${((padL + band * hover + band / 2) / W) * 100}%`, transform: 'translateX(-50%)', background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 'var(--radius-md)' }}>
          <div className="font-semibold">{data[hover][labelKey]}</div>
          <div>{fmtTick(data[hover][valueKey], money)}</div>
          {secondary && <div style={{ color: 'var(--brown-mid)' }}>{secondary(data[hover])}</div>}
        </div>
      )}
    </div>
  );
}

/** Horizontal ranked bars with the value at the bar tip. */
export function BarList({ data, labelKey, valueKey, format = v => v, secondary }) {
  const max = Math.max(...data.map(d => d[valueKey]), 1);
  if (!data.length) return <p className="text-sm py-10 text-center m-0" style={{ color: 'var(--brown-mid)' }}>No sales yet</p>;
  return (
    <ul className="list-none m-0 p-0 space-y-3">
      {data.map(d => (
        <li key={d[labelKey]} title={secondary ? secondary(d) : undefined}>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium">{d[labelKey]}</span>
            <span style={{ color: 'var(--brown-mid)' }}>{secondary?.(d)}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 flex-1" style={{ background: 'transparent' }}>
              <div className="h-3" style={{ width: `${Math.max(2, (d[valueKey] / max) * 100)}%`, background: MARK, borderRadius: '0 4px 4px 0' }} />
            </div>
            <span className="text-xs font-semibold w-14 text-right">{format(d[valueKey])}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SimpleTable({ columns, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr>{columns.map(c => <th key={c.key} className="text-left text-xs font-semibold uppercase tracking-wider py-2 border-b" style={{ color: 'var(--brown-mid)', borderColor: 'var(--line)' }}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>{columns.map(c => <td key={c.key} className="py-2">{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
