// Original, brand-coloured SVG illustrations for Re:Play (no third-party artwork).
// Generic toys only (robot, building blocks, parts) — no trademarked character designs.

const C = {
  ink: '#3D2E24', mid: '#6B5445', lt: '#9A8473', line: '#E9E1D3',
  cream: '#F8F4EC', milk: '#FFFDF8', butter: '#FFD66B', butterSoft: '#FFF3C7',
  blue: '#AFCBFF', blueSoft: '#E6EEFC', pink: '#F6C1C7', orange: '#E07A4F', green: '#9FD3A3', greenSoft: '#DDEFD5',
};
const S = { stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' };

/* ───────────── Hero: robot missing an arm + the part flying in ───────────── */
export function HeroIllustration({ className = '' }) {
  return (
    <svg viewBox="0 0 480 400" className={className} role="img" aria-labelledby="hero-ill-title">
      <title id="hero-ill-title">A toy robot missing its right arm, with the matching spare part arriving to complete it</title>
      <circle cx="250" cy="200" r="170" fill={C.butterSoft} />
      <circle cx="400" cy="70" r="28" fill={C.blueSoft} />
      <circle cx="70" cy="300" r="20" fill={C.pink} opacity="0.6" />

      {/* shelf */}
      <rect x="60" y="330" width="380" height="12" rx="6" fill={C.mid} />

      {/* robot */}
      <g>
        <line x1="205" y1="92" x2="205" y2="70" {...S} />
        <circle cx="205" cy="64" r="8" fill={C.orange} {...S} />
        <rect x="160" y="92" width="90" height="72" rx="16" fill={C.blue} {...S} />
        <rect x="174" y="110" width="62" height="30" rx="10" fill={C.milk} {...S} />
        <circle cx="192" cy="125" r="6" fill={C.ink} />
        <circle cx="218" cy="125" r="6" fill={C.ink} />
        <rect x="150" y="170" width="110" height="112" rx="18" fill={C.blue} {...S} />
        <rect x="178" y="192" width="54" height="34" rx="8" fill={C.butter} {...S} />
        <circle cx="192" cy="209" r="5" fill={C.ink} /><circle cx="218" cy="209" r="5" fill={C.ink} />
        <rect x="168" y="282" width="30" height="46" rx="8" fill={C.blue} {...S} />
        <rect x="212" y="282" width="30" height="46" rx="8" fill={C.blue} {...S} />
        {/* left arm (attached) */}
        <rect x="112" y="178" width="34" height="82" rx="14" fill={C.blue} {...S} />
        <circle cx="129" cy="270" r="12" fill={C.orange} {...S} />
        {/* empty socket for the missing right arm */}
        <rect x="264" y="178" width="34" height="82" rx="14" fill="none" stroke={C.lt} strokeWidth="3" strokeDasharray="7 7" />
        <circle cx="264" cy="196" r="6" fill={C.milk} {...S} />
      </g>

      {/* flight path */}
      <path d="M352 150 C 330 160, 315 170, 302 196" fill="none" stroke={C.mid} strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round" />
      <path d="M296 186 L302 198 L311 189" fill="none" stroke={C.mid} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* spare part arriving */}
      <g transform="rotate(-28 370 110)">
        <rect x="353" y="62" width="34" height="82" rx="14" fill={C.blue} {...S} />
        <circle cx="370" cy="154" r="12" fill={C.orange} {...S} />
      </g>
      <path d="M408 58 l4 -10 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 z" fill={C.butter} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />

      {/* price tag */}
      <g transform="translate(392 150) rotate(8)">
        <path d="M0 0 h58 a6 6 0 0 1 6 6 v24 a6 6 0 0 1 -6 6 h-58 l-12 -18 z" fill={C.milk} {...S} />
        <circle cx="0" cy="18" r="3" fill={C.ink} />
        <text x="30" y="23" textAnchor="middle" fontSize="13" fontWeight="700" fill={C.ink} fontFamily="inherit">RM 18</text>
      </g>

      {/* match chip */}
      <g transform="translate(300 268)">
        <rect width="132" height="40" rx="12" fill={C.milk} {...S} strokeWidth="2.5" />
        <circle cx="22" cy="20" r="10" fill={C.greenSoft} stroke={C.ink} strokeWidth="2" />
        <path d="M17 20 l4 4 l7 -8" fill="none" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="40" y="17" fontSize="11" fill={C.mid} fontFamily="inherit">WTB match</text>
        <text x="40" y="31" fontSize="13" fontWeight="700" fill={C.ink} fontFamily="inherit">Left arm · 92%</text>
      </g>

      {/* building blocks */}
      <g>
        <rect x="70" y="282" width="64" height="40" rx="6" fill={C.butter} {...S} />
        <rect x="78" y="272" width="16" height="10" rx="3" fill={C.butter} {...S} />
        <rect x="110" y="272" width="16" height="10" rx="3" fill={C.butter} {...S} />
        <rect x="84" y="244" width="40" height="30" rx="6" fill={C.orange} {...S} />
        <rect x="94" y="234" width="14" height="10" rx="3" fill={C.orange} {...S} />
      </g>
    </svg>
  );
}

/* ───────────── Category art ───────────── */
function Frame({ bg, children, label }) {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full" role="img" aria-label={label}>
      <rect width="200" height="130" fill={bg} />
      {children}
    </svg>
  );
}

export function CategoryArt({ kind }) {
  switch (kind) {
    case 'limited':
      return (
        <Frame bg={C.blueSoft} label="Limited edition box">
          <rect x="62" y="34" width="76" height="72" rx="8" fill={C.milk} {...S} />
          <rect x="62" y="34" width="76" height="18" rx="6" fill={C.blue} {...S} />
          <path d="M100 62 l6 12 l13 2 l-9.5 9 l2.3 13 l-11.8 -6.2 l-11.8 6.2 l2.3 -13 l-9.5 -9 l13 -2 z" fill={C.butter} stroke={C.ink} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M146 30 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 z" fill={C.butter} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
          <text x="100" y="47" textAnchor="middle" fontSize="9" fontWeight="700" fill={C.ink} fontFamily="inherit">NO. 042/500</text>
        </Frame>
      );
    case 'discontinued':
      return (
        <Frame bg="#FDEBE3" label="Discontinued toy box with archive tag">
          <rect x="54" y="48" width="92" height="58" rx="6" fill={C.butter} {...S} />
          <path d="M50 48 h100 l-8 -14 h-84 z" fill={C.orange} {...S} />
          <rect x="84" y="66" width="32" height="10" rx="3" fill={C.milk} {...S} strokeWidth="2.5" />
          <g transform="translate(136 30) rotate(14)">
            <path d="M0 0 h34 a5 5 0 0 1 5 5 v14 a5 5 0 0 1 -5 5 h-34 l-8 -12 z" fill={C.milk} {...S} strokeWidth="2.5" />
            <text x="18" y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill={C.ink} fontFamily="inherit">RARE</text>
          </g>
        </Frame>
      );
    case 'parts':
      return (
        <Frame bg={C.butterSoft} label="Assorted spare toy parts">
          <g transform="translate(70 66)">
            {[0, 45, 90, 135].map(a => <rect key={a} x="-6" y="-30" width="12" height="60" rx="3" fill={C.mid} transform={`rotate(${a})`} />)}
            <circle r="20" fill={C.mid} /><circle r="8" fill={C.butterSoft} stroke={C.ink} strokeWidth="2.5" />
          </g>
          <g transform="rotate(-20 136 66)">
            <rect x="122" y="30" width="26" height="62" rx="11" fill={C.blue} {...S} />
            <circle cx="135" cy="100" r="9" fill={C.orange} {...S} />
          </g>
        </Frame>
      );
    case 'kits':
      return (
        <Frame bg={C.greenSoft} label="Model kit parts on a plastic runner">
          <rect x="40" y="26" width="120" height="80" rx="6" fill="none" stroke={C.ink} strokeWidth="4" />
          <line x1="40" y1="66" x2="160" y2="66" stroke={C.ink} strokeWidth="3" />
          <line x1="100" y1="26" x2="100" y2="106" stroke={C.ink} strokeWidth="3" />
          <rect x="54" y="36" width="30" height="20" rx="5" fill={C.blue} {...S} strokeWidth="2.5" />
          <circle cx="130" cy="46" r="11" fill={C.butter} {...S} strokeWidth="2.5" />
          <path d="M54 78 h30 l-6 18 h-18 z" fill={C.orange} {...S} strokeWidth="2.5" />
          <rect x="116" y="76" width="28" height="22" rx="10" fill={C.pink} {...S} strokeWidth="2.5" />
        </Frame>
      );
    case 'blocks':
      return (
        <Frame bg="#FCE8EA" label="Stacked building blocks">
          <rect x="52" y="70" width="96" height="36" rx="5" fill={C.butter} {...S} />
          {[60, 84, 108, 132].map(x => <rect key={x} x={x - 2} y="60" width="16" height="10" rx="3" fill={C.butter} {...S} strokeWidth="2.5" />)}
          <rect x="72" y="34" width="56" height="26" rx="5" fill={C.blue} {...S} />
          {[80, 104].map(x => <rect key={x} x={x} y="24" width="16" height="10" rx="3" fill={C.blue} {...S} strokeWidth="2.5" />)}
        </Frame>
      );
    case 'figures':
    default:
      return (
        <Frame bg={C.blueSoft} label="Toy robot figure">
          <rect x="78" y="22" width="44" height="34" rx="9" fill={C.blue} {...S} />
          <circle cx="92" cy="39" r="4" fill={C.ink} /><circle cx="108" cy="39" r="4" fill={C.ink} />
          <rect x="72" y="60" width="56" height="46" rx="10" fill={C.orange} {...S} />
          <rect x="56" y="62" width="14" height="38" rx="6" fill={C.blue} {...S} strokeWidth="2.5" />
          <rect x="130" y="62" width="14" height="38" rx="6" fill={C.blue} {...S} strokeWidth="2.5" />
          <rect x="88" y="74" width="24" height="12" rx="3" fill={C.butter} stroke={C.ink} strokeWidth="2" />
        </Frame>
      );
  }
}

/* ───────────── How-it-works step art ───────────── */
export function StepArt({ step }) {
  const common = { viewBox: '0 0 160 110', className: 'w-full h-auto', role: 'img' };
  if (step === 1) return (
    <svg {...common} aria-label="Searching for a spare part">
      <rect width="160" height="110" rx="12" fill={C.butterSoft} />
      <rect x="22" y="58" width="24" height="34" rx="9" fill={C.blue} {...S} strokeWidth="2.5" />
      <rect x="54" y="66" width="34" height="22" rx="4" fill={C.butter} {...S} strokeWidth="2.5" />
      <circle cx="104" cy="44" r="22" fill={C.milk} {...S} />
      <line x1="120" y1="60" x2="138" y2="78" {...S} strokeWidth="6" />
      <path d="M95 44 l6 6 l11 -12" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  if (step === 2) return (
    <svg {...common} aria-label="Buyer and seller agreeing on a price">
      <rect width="160" height="110" rx="12" fill={C.blueSoft} />
      <rect x="18" y="26" width="58" height="30" rx="10" fill={C.milk} {...S} strokeWidth="2.5" />
      <text x="47" y="46" textAnchor="middle" fontSize="12" fontWeight="700" fill={C.ink} fontFamily="inherit">RM 30?</text>
      <rect x="84" y="56" width="58" height="30" rx="10" fill={C.butter} {...S} strokeWidth="2.5" />
      <text x="113" y="76" textAnchor="middle" fontSize="12" fontWeight="700" fill={C.ink} fontFamily="inherit">RM 35</text>
      <path d="M40 66 c0 18 20 24 38 22" fill="none" stroke={C.mid} strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
      <path d="M126 46 c0 -16 -18 -22 -36 -20" fill="none" stroke={C.mid} strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
    </svg>
  );
  return (
    <svg {...common} aria-label="Parcel delivered with payment confirmed">
      <rect width="160" height="110" rx="12" fill={C.greenSoft} />
      <path d="M44 44 l36 -16 l36 16 v38 l-36 16 l-36 -16 z" fill={C.butter} {...S} />
      <path d="M44 44 l36 16 l36 -16 M80 60 v38" fill="none" {...S} />
      <circle cx="124" cy="30" r="16" fill={C.milk} {...S} strokeWidth="2.5" />
      <path d="M116 30 l6 6 l10 -11" fill="none" stroke={C.ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ───────────── Circular economy loop diagram ───────────── */
const LOOP = [
  { title: 'A toy loses a part', body: 'Kept, not thrown away', fill: C.pink },
  { title: 'Buyer sets an alert', body: 'Or searches spare parts', fill: C.butter },
  { title: 'Seller lists the part', body: 'Re:Play finds the match', fill: C.blue },
  { title: 'Toy complete again', body: 'Back in play or resold', fill: C.green },
];

export function CircularLoop({ className = '' }) {
  // Nodes sit at top / right / bottom / left of the ring; boxes are wide, so arcs stop
  // further from the top & bottom nodes (40°) than from the side nodes (16°).
  const cx = 320, cy = 230, r = 180, BOX_W = 196, BOX_H = 58;
  const gap = (i) => (i % 2 === 0 ? 40 : 16);
  const pos = LOOP.map((_, i) => {
    const a = (-90 + i * 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
  const pt = (deg) => `${cx + r * Math.cos(deg * Math.PI / 180)} ${cy + r * Math.sin(deg * Math.PI / 180)}`;
  const arc = (i) => {
    const from = -90 + i * 90 + gap(i), to = -90 + (i + 1) * 90 - gap((i + 1) % 4);
    return `M${pt(from)} A ${r} ${r} 0 0 1 ${pt(to)}`;
  };
  return (
    <svg viewBox="0 0 640 460" className={className} role="img" aria-labelledby="loop-title loop-desc">
      <title id="loop-title">How Re:Play keeps toys in circulation</title>
      <desc id="loop-desc">{LOOP.map((s, i) => `${i + 1}. ${s.title}: ${s.body}.`).join(' ')}</desc>
      <defs>
        <marker id="loop-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={C.mid} />
        </marker>
      </defs>
      <defs>
        <radialGradient id="loop-core" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#FFF6D6" /><stop offset="1" stopColor="#FFD66B" /></radialGradient>
        <filter id="loop-soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#3D2E24" floodOpacity=".10" /></filter>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.line} strokeWidth="1.5" />
      {LOOP.map((_, i) => <path key={i} d={arc(i)} fill="none" stroke={C.lt} strokeWidth="2" markerEnd="url(#loop-arrow)" />)}

      <circle cx={cx} cy={cy} r="64" fill="url(#loop-core)" filter="url(#loop-soft)" />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.ink} fontFamily="inherit">Circular</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.ink} fontFamily="inherit">toy economy</text>

      {LOOP.map((s, i) => {
        const { x, y } = pos[i];
        const w = BOX_W, h = BOX_H;
        return (
          <g key={s.title} transform={`translate(${x - w / 2} ${y - h / 2})`}>
            <rect width={w} height={h} rx="14" fill="#FFFFFF" stroke={C.line} strokeWidth="1" filter="url(#loop-soft)" />
            <circle cx="22" cy={h / 2} r="13" fill={s.fill} />
            <text x="22" y={h / 2 + 5} textAnchor="middle" fontSize="13" fontWeight="800" fill={C.ink} fontFamily="inherit">{i + 1}</text>
            <text x="44" y="26" fontSize="12.5" fontWeight="700" fill={C.ink} fontFamily="inherit">{s.title}</text>
            <text x="44" y="43" fontSize="11" fill={C.mid} fontFamily="inherit">{s.body}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ───────────── Empty-state art (open box) ───────────── */
export function EmptyArt({ variant = 'box', className = 'w-40 h-auto mx-auto' }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <ellipse cx="80" cy="104" rx="56" ry="8" fill={C.line} />
      <path d="M36 52 l44 -18 l44 18 v40 l-44 16 l-44 -16 z" fill={C.butterSoft} {...S} />
      <path d="M36 52 l44 18 l44 -18 M80 70 v38" fill="none" {...S} />
      <path d="M36 52 l-14 -16 l44 -14 l14 12" fill={C.butter} {...S} />
      <path d="M124 52 l14 -16 l-44 -14 l-14 12" fill={C.butter} {...S} />
      {variant === 'search' && <>
        <circle cx="118" cy="30" r="14" fill={C.milk} {...S} strokeWidth="2.5" />
        <line x1="128" y1="40" x2="140" y2="52" {...S} strokeWidth="4" />
      </>}
      {variant === 'cart' && <path d="M112 16 h8 l6 22 h22 l5 -16 h-30" fill="none" {...S} strokeWidth="2.5" />}
    </svg>
  );
}
