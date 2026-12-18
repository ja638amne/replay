import { Recycle } from 'lucide-react';

/** Circular-economy impact (items re-homed + estimated plastic kept in use). */
export default function ImpactCard({ impact, label = 'Your circular impact', compact = false }) {
  if (!impact) return null;
  return (
    <div className="card p-5 flex items-center gap-4" style={{ background: '#F1F7EE', borderColor: '#CFE3C6' }}>
      <span className="flex items-center justify-center w-11 h-11 flex-shrink-0" style={{ background: '#DDEFD5', color: 'var(--success)', borderRadius: 'var(--radius-md)' }}>
        <Recycle size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium m-0" style={{ color: 'var(--brown-mid)' }}>{label}</p>
        <p className={`${compact ? 'text-lg' : 'text-xl'} font-bold m-0`}>
          {impact.itemsRehomed} item{impact.itemsRehomed !== 1 ? 's' : ''} given a second life
        </p>
        <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--brown-mid)' }}>
          About {impact.plasticKgEstimate.toLocaleString('en-MY', { maximumFractionDigits: 2 })} kg of plastic kept in use (estimate)
        </p>
      </div>
    </div>
  );
}
