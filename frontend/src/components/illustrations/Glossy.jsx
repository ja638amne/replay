import Toy3D from './Toy3D';

/** Trending "glossy 3D" icon tile: gradient body, top highlight, soft coloured shadow, white icon. */
const TONES = {
  amber: ['#FFD66B', '#F0A21B', 'rgba(240,162,27,.35)'],
  blue:  ['#8DB8FF', '#3D72E8', 'rgba(61,114,232,.32)'],
  pink:  ['#FFB3CF', '#E8558F', 'rgba(232,85,143,.3)'],
  green: ['#9BE3B0', '#2FA866', 'rgba(47,168,102,.3)'],
  violet:['#C9B2FF', '#7B55E0', 'rgba(123,85,224,.3)'],
  brown: ['#8A6A55', '#3D2E24', 'rgba(61,46,36,.3)'],
};

export function GlossyTile({ icon: Icon, tone = 'amber', size = 56, className = '' }) {
  const [a, b, glow] = TONES[tone] || TONES.amber;
  return (
    <span className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
      style={{ width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(150deg, ${a}, ${b})`, boxShadow: `0 ${size * 0.16}px ${size * 0.36}px ${glow}, inset 0 1px 0 rgba(255,255,255,.55), inset 0 -${size * 0.06}px ${size * 0.14}px rgba(0,0,0,.12)` }}>
      <span className="absolute inset-x-[10%] top-[6%] h-[38%]" style={{ borderRadius: size * 0.24, background: 'linear-gradient(180deg, rgba(255,255,255,.5), rgba(255,255,255,0))' }} />
      <Icon size={size * 0.46} strokeWidth={2.2} color="#fff" style={{ position: 'relative', filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.18))' }} />
    </span>
  );
}

/** A small floating arrangement of soft-3D toys (replaces cartoon hero art). */
export function ToyCluster({ className = '' }) {
  const items = [
    { kind: 'robot', size: 150, x: '36%', y: '18%', d: '0s' },
    { kind: 'block', size: 112, x: '8%',  y: '52%', d: '.6s' },
    { kind: 'duck',  size: 104, x: '62%', y: '56%', d: '1.1s' },
    { kind: 'star',  size: 70,  x: '74%', y: '8%',  d: '.3s' },
    { kind: 'ball',  size: 74,  x: '12%', y: '12%', d: '.9s' },
    { kind: 'wheel', size: 60,  x: '46%', y: '70%', d: '1.4s' },
  ];
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <div className="absolute inset-[8%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,214,107,.35), rgba(255,214,107,0) 70%)' }} />
      {items.map(it => (
        <span key={it.kind} className="absolute float-soft" style={{ left: it.x, top: it.y, animationDelay: it.d }}>
          <Toy3D kind={it.kind} size={it.size} />
        </span>
      ))}
    </div>
  );
}
