// Minimal, consistent table primitives for admin pages.
export function Table({ head, children, empty, minWidth = 720 }) {
  return (
    <div className="card p-0 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm" style={{ minWidth }}>
          <thead>
            <tr style={{ background: 'var(--milk)' }}>
              {head.map(h => (
                <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider border-b whitespace-nowrap"
                  style={{ color: 'var(--brown-mid)', borderColor: 'var(--line)' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
      {empty && <p className="text-center text-sm py-12 m-0" style={{ color: 'var(--brown-mid)' }}>{empty}</p>}
    </div>
  );
}

export function Tr({ children }) {
  return <tr className="border-b last:border-b-0 hover:bg-[rgba(61,46,36,0.025)]" style={{ borderColor: 'var(--line)' }}>{children}</tr>;
}

export function Td({ children, className = '', muted, mono }) {
  return (
    <td className={`px-4 py-3 align-middle ${mono ? 'font-mono text-xs' : ''} ${className}`} style={muted ? { color: 'var(--brown-mid)' } : undefined}>
      {children}
    </td>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search', width = 'w-64' }) {
  return (
    <input type="search" aria-label={placeholder} className={`input py-2 ${width}`} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
  );
}

export function formatDate(v) {
  if (!v) return '—';
  const d = v?.seconds ? new Date(v.seconds * 1000) : v?._seconds ? new Date(v._seconds * 1000) : new Date(v);
  return isNaN(d) ? '—' : d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
}
