import { useId } from 'react';

/**
 * Soft-3D toy renders (glossy, lit from top-left, no outlines). Generic toys only.
 * kinds: ball | block | duck | robot | star | wheel | ring | car
 */
export const TOY_KINDS = ['ball', 'block', 'duck', 'robot', 'star', 'wheel', 'ring', 'car'];

export default function Toy3D({ kind = 'ball', size = 64, className = '', shadow = true }) {
  const uid = useId().replace(/:/g, '');
  const g = (n) => `${uid}-${n}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={g('hl')} cx="35%" cy="28%" r="40%"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={g('shadow')} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#3D2E24" stopOpacity=".28" /><stop offset="1" stopColor="#3D2E24" stopOpacity="0" /></radialGradient>
        {/* palettes */}
        <radialGradient id={g('red')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#FF8A7A" /><stop offset=".55" stopColor="#E9483B" /><stop offset="1" stopColor="#A61E1E" /></radialGradient>
        <radialGradient id={g('blue')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#9CC8FF" /><stop offset=".55" stopColor="#3D7FF0" /><stop offset="1" stopColor="#1E46A8" /></radialGradient>
        <radialGradient id={g('yellow')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#FFF1A8" /><stop offset=".55" stopColor="#FFC83D" /><stop offset="1" stopColor="#D98B0B" /></radialGradient>
        <radialGradient id={g('green')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#B6F2C2" /><stop offset=".55" stopColor="#3CC26B" /><stop offset="1" stopColor="#1C7A40" /></radialGradient>
        <radialGradient id={g('pink')} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#FFD3E6" /><stop offset=".55" stopColor="#FF7EB2" /><stop offset="1" stopColor="#C2366F" /></radialGradient>
        <radialGradient id={g('silver')} cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".5" stopColor="#C9D3E3" /><stop offset="1" stopColor="#7C8AA3" /></radialGradient>
        <radialGradient id={g('dark')} cx="40%" cy="30%" r="80%"><stop offset="0" stopColor="#5A5F6E" /><stop offset="1" stopColor="#1A1C22" /></radialGradient>
        <linearGradient id={g('orange')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFB067" /><stop offset="1" stopColor="#E8631C" /></linearGradient>
        <linearGradient id={g('yellowTop')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3B8" /><stop offset="1" stopColor="#FFD24D" /></linearGradient>
        <linearGradient id={g('yellowSide')} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFC83D" /><stop offset="1" stopColor="#E09A12" /></linearGradient>
      </defs>
      {shadow && <ellipse cx="50" cy="92" rx="30" ry="5" fill={`url(#${g('shadow')})`} />}
      <Body kind={kind} g={g} />
    </svg>
  );
}

function Body({ kind, g }) {
  const u = (n) => `url(#${g(n)})`;
  switch (kind) {
    case 'block': return (
      <g>
        <path d="M18 44 L50 32 L82 44 L50 56 Z" fill={u('yellowTop')} />
        <path d="M18 44 L50 56 L50 84 L18 72 Z" fill={u('yellowSide')} />
        <path d="M50 56 L82 44 L82 72 L50 84 Z" fill="#D98B0B" />
        {[[34, 41], [50, 35], [66, 41], [50, 47]].map(([x, y], i) => (
          <g key={i}><ellipse cx={x} cy={y + 3} rx="7" ry="3.5" fill="#E7A51B" /><rect x={x - 7} y={y - 3} width="14" height="6" fill="#F2B52A" /><ellipse cx={x} cy={y - 3} rx="7" ry="3.5" fill="#FFE7A0" /></g>
        ))}
      </g>
    );
    case 'duck': return (
      <g>
        <ellipse cx="46" cy="64" rx="30" ry="20" fill={u('yellow')} />
        <circle cx="60" cy="38" r="17" fill={u('yellow')} />
        <path d="M74 38 q12 1 14 5 q-8 5 -15 3 z" fill={u('orange')} />
        <circle cx="64" cy="34" r="3.2" fill="#1A1C22" /><circle cx="65" cy="33" r="1" fill="#fff" />
        <path d="M30 58 q10 -10 22 -2" fill="none" stroke="#E5A40E" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        <ellipse cx="52" cy="30" rx="7" ry="4" fill={u('hl')} />
      </g>
    );
    case 'robot': return (
      <g>
        <line x1="50" y1="22" x2="50" y2="12" stroke="#7C8AA3" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50" cy="10" r="5" fill={u('red')} />
        <rect x="22" y="22" width="56" height="48" rx="16" fill={u('silver')} />
        <rect x="30" y="34" width="40" height="22" rx="10" fill={u('dark')} />
        <circle cx="41" cy="45" r="4.5" fill="#5CF2FF" /><circle cx="59" cy="45" r="4.5" fill="#5CF2FF" />
        <circle cx="41" cy="45" r="8" fill="#5CF2FF" opacity=".18" /><circle cx="59" cy="45" r="8" fill="#5CF2FF" opacity=".18" />
        <rect x="16" y="38" width="8" height="16" rx="4" fill="#9AA6BB" /><rect x="76" y="38" width="8" height="16" rx="4" fill="#9AA6BB" />
        <rect x="34" y="72" width="32" height="12" rx="6" fill={u('blue')} />
        <ellipse cx="38" cy="30" rx="12" ry="5" fill={u('hl')} />
      </g>
    );
    case 'star': return (
      <g>
        <path d="M50 10 L61 36 L89 38 L67 56 L74 84 L50 69 L26 84 L33 56 L11 38 L39 36 Z" fill={u('yellow')} />
        <path d="M50 10 L61 36 L50 50 Z" fill="#fff" opacity=".35" />
        <ellipse cx="40" cy="34" rx="9" ry="5" fill={u('hl')} />
      </g>
    );
    case 'wheel': return (
      <g>
        <circle cx="50" cy="50" r="36" fill={u('dark')} />
        <circle cx="50" cy="50" r="20" fill={u('silver')} />
        {[0, 72, 144, 216, 288].map(a => <rect key={a} x="48" y="33" width="4" height="12" rx="2" fill="#7C8AA3" transform={`rotate(${a} 50 50)`} />)}
        <circle cx="50" cy="50" r="6" fill={u('red')} />
        <ellipse cx="36" cy="30" rx="12" ry="6" fill={u('hl')} opacity=".6" />
      </g>
    );
    case 'ring': return (
      <g>
        <circle cx="50" cy="50" r="32" fill="none" stroke={u('pink')} strokeWidth="18" />
        <ellipse cx="36" cy="28" rx="10" ry="5" fill={u('hl')} />
      </g>
    );
    case 'car': return (
      <g>
        <path d="M14 62 q2 -14 16 -16 l10 -12 q4 -4 10 -4 h14 q6 0 10 5 l8 11 q12 2 14 16 v6 h-82 z" fill={u('red')} />
        <path d="M42 36 h12 v12 h-20 z M58 36 h6 q4 0 7 4 l5 8 h-18 z" fill={u('dark')} opacity=".85" />
        <circle cx="30" cy="70" r="11" fill={u('dark')} /><circle cx="30" cy="70" r="5" fill={u('silver')} />
        <circle cx="72" cy="70" r="11" fill={u('dark')} /><circle cx="72" cy="70" r="5" fill={u('silver')} />
        <ellipse cx="40" cy="44" rx="14" ry="4" fill={u('hl')} />
      </g>
    );
    case 'ball':
    default: return (
      <g>
        <circle cx="50" cy="50" r="36" fill={u('blue')} />
        <path d="M14 50 a36 36 0 0 0 72 0 a36 14 0 0 1 -72 0z" fill={u('yellow')} opacity=".95" />
        <ellipse cx="38" cy="32" rx="14" ry="8" fill={u('hl')} />
      </g>
    );
  }
}
