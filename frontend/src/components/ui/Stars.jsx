import { Star } from 'lucide-react';

/** Read-only star rating. Shows "New seller" when there are no ratings. */
export function Stars({ value, count, size = 14, showCount = true }) {
  if (!count) return <span className="text-xs" style={{ color: 'var(--brown-lt)' }}>No ratings yet</span>;
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value} out of 5 from ${count} review${count > 1 ? 's' : ''}`}>
      <span className="inline-flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map(i => (
          <Star key={i} size={size} strokeWidth={1.75}
            style={{ color: '#C7952A', fill: i <= rounded ? '#E6B13A' : 'transparent' }} />
        ))}
      </span>
      <span className="text-xs font-semibold">{Number(value).toFixed(1)}</span>
      {showCount && <span className="text-xs" style={{ color: 'var(--brown-mid)' }}>({count})</span>}
    </span>
  );
}

/** Interactive 1–5 star picker. */
export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`}
          onClick={() => onChange(i)} className="p-0.5">
          <Star size={28} strokeWidth={1.5} style={{ color: '#C7952A', fill: i <= value ? '#E6B13A' : 'transparent' }} />
        </button>
      ))}
    </div>
  );
}
