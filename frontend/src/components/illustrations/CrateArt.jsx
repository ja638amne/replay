import { useId } from 'react';

/**
 * Corrugated toy crate in any colour (same drawing language as the landing-page crates and the logo).
 * With `claw`, an arcade claw holds it; hovering the parent `.crate-art` makes the claw grip and lift.
 */
export default function CrateArt({ color = '#FF8A3D', lines = ['RE:PLAY'], claw = true, width = 230 }) {
  const id = useId().replace(/:/g, '');
  const dark = color === '#FFC83D' || color === '#F2F4F8';
  const ink = dark ? (color === '#F2F4F8' ? '#1E2433' : '#7A4A06') : '#FFF6E0';
  const vb = claw ? '0 -10 240 240' : '0 60 240 150';
  const h = claw ? width : width * 150 / 240;
  return (
    <svg className="crate-svg" viewBox={vb} width={width} height={h} style={{ overflow: 'visible', display: 'block' }} aria-hidden>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD66B" /><stop offset="1" stopColor="#E09A12" /></linearGradient>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A94A8" /><stop offset=".45" stopColor="#F4F6FA" /><stop offset="1" stopColor="#6E788C" /></linearGradient>
        <pattern id={`r${id}`} width="10" height="10" patternUnits="userSpaceOnUse"><rect width="5" height="10" fill="#fff" opacity=".09" /><rect x="5" width="5" height="10" fill="#000" opacity=".07" /></pattern>
      </defs>
      <g className="ca-lift">
        {claw && (
          <g className="ca-claw">
            {/* long cable: always reaches the top of whatever banner it sits in (the banner clips it) */}
            <rect x="117" y="-900" width="5" height="930" fill="#E7ECF5" opacity=".85" />
            <rect x="102" y="28" width="36" height="22" rx="9" fill={`url(#b${id})`} />
            <rect x="107" y="31" width="9" height="15" rx="4.5" fill="#fff" opacity=".45" />
            <g className="ca-prong ca-prong-l"><path d="M109 48 C95 56 90 66 94 80 L100 78 C97 68 102 60 115 54 Z" fill={`url(#m${id})`} /></g>
            <g className="ca-prong ca-prong-r"><path d="M131 48 C145 56 150 66 146 80 L140 78 C143 68 138 60 125 54 Z" fill={`url(#m${id})`} /></g>
            <rect x="117" y="48" width="6" height="18" rx="3" fill={`url(#m${id})`} />
          </g>
        )}
        <g transform="rotate(-5 120 140)">
          <path d="M30 86 L196 86 L214 72 L48 72 Z" style={{ fill: `color-mix(in srgb, ${color} 65%, white)` }} />
          <path d="M196 86 L214 72 L214 180 L196 196 Z" style={{ fill: `color-mix(in srgb, ${color} 68%, black)` }} />
          <rect x="30" y="86" width="166" height="110" rx="8" style={{ fill: color }} />
          <rect x="30" y="86" width="166" height="110" rx="8" fill={`url(#r${id})`} />
          <rect x="30" y="188" width="166" height="8" rx="4" fill="#000" opacity=".14" />
          {lines.map((l, i) => (
            <text key={l} x="113" y={lines.length === 1 ? 156 : 136 + i * 40} textAnchor="middle" fontFamily="Anton, sans-serif"
              fontSize={l.length > 7 ? 30 : 38} letterSpacing="1.5" fill={ink} transform="rotate(-3 113 140)">{l}</text>
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Small crates drifting around the edges of a big blue header (decoration only). */
export function FloatingCrates() {
  const crates = [
    { c: '#FF8A3D', l: ['PARTS'], x: '3%',  y: '18%', w: 92,  d: 0,   r: -10, depth: 26 },
    { c: '#3CC26B', l: ['WANT'],  x: '9%',  y: '62%', w: 70,  d: 1.4, r: 8,   depth: 14 },
    { c: '#E9483B', l: ['TOYS'],  x: '86%', y: '14%', w: 84,  d: .7,  r: 9,   depth: 22 },
    { c: '#B07CFF', l: ['SELL'],  x: '90%', y: '60%', w: 66,  d: 2.1, r: -8,  depth: 12 },
  ];
  return (
    <div className="floating-crates" aria-hidden>
      {crates.map((k, i) => (
        <div key={i} className="fc" style={{ left: k.x, top: k.y, '--depth': `${k.depth}px`, '--r': `${k.r}deg`, animationDelay: `${k.d}s` }}>
          <CrateArt color={k.c} lines={k.l} claw={false} width={k.w} />
        </div>
      ))}
    </div>
  );
}
