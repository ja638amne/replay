import { Link } from 'react-router-dom';

/**
 * Brand logo: "Claw Crate". An arcade claw grips a red toy crate with RE:PLAY printed on it
 * (the colon is two golden studs). On hover the claw gives the crate a small lift.
 */
export default function Logo({ to = '/', className = '', height = 56 }) {
  return (
    <Link to={to} aria-label="Re:Play home" className={`brand-logo inline-flex items-center no-underline flex-shrink-0 ${className}`}>
      <ClawCrateMark height={height} />
    </Link>
  );
}

export function ClawCrateMark({ height = 46 }) {
  return (
    <svg className="brand-mark" viewBox="0 0 230 96" height={height} width={(height * 230) / 96} role="img" aria-label="Re:Play" style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <linearGradient id="lg-claw-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD66B" /><stop offset="1" stopColor="#E09A12" /></linearGradient>
        <linearGradient id="lg-claw-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A94A8" /><stop offset=".45" stopColor="#F4F6FA" /><stop offset="1" stopColor="#6E788C" /></linearGradient>
        <radialGradient id="lg-stud" cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#FFF4C2" /><stop offset=".4" stopColor="#FFC93C" /><stop offset="1" stopColor="#C77A0C" /></radialGradient>
        <pattern id="lg-ribs" width="8" height="10" patternUnits="userSpaceOnUse"><rect width="4" height="10" fill="#fff" opacity=".08" /><rect x="4" width="4" height="10" fill="#000" opacity=".06" /></pattern>
      </defs>

      {/* crate (lifts on hover) */}
      <g className="brand-crate">
        <g transform="rotate(-3 112 62)">
          <path d="M18 36 L196 36 L208 27 L30 27 Z" fill="#F07A6E" />
          <path d="M196 36 L208 27 L208 76 L196 86 Z" fill="#A8291F" />
          <rect x="18" y="36" width="178" height="50" rx="6" fill="#E9483B" />
          <rect x="18" y="36" width="178" height="50" rx="6" fill="url(#lg-ribs)" />
          <rect x="18" y="80" width="178" height="6" rx="3" fill="#000" opacity=".14" />
          <text x="98" y="76" textAnchor="end" fontFamily="Anton, 'Plus Jakarta Sans', sans-serif" fontSize="38" letterSpacing="1.5" fill="#FFF6E0">RE</text>
          <text x="117" y="76" textAnchor="start" fontFamily="Anton, 'Plus Jakarta Sans', sans-serif" fontSize="38" letterSpacing="1.5" fill="#FFF6E0">PLAY</text>
          <circle cx="107.5" cy="55" r="5.2" fill="url(#lg-stud)" />
          <circle cx="107.5" cy="70" r="5.2" fill="url(#lg-stud)" />
        </g>
      </g>

      {/* claw (cable + body + prongs gripping the crate's top edge) */}
      <g className="brand-claw">
        <rect x="108.5" y="-6" width="3" height="12" rx="1.5" fill="#3D2E24" />
        <rect x="98" y="4" width="24" height="15" rx="6" fill="url(#lg-claw-body)" />
        <rect x="101" y="6" width="6" height="10" rx="3" fill="#fff" opacity=".45" />
        <path d="M103 18 C94 23 90 30 93 40 L97 39 C95 32 98 26 107 22 Z" fill="url(#lg-claw-metal)" />
        <path d="M117 18 C126 23 130 30 127 40 L123 39 C125 32 122 26 113 22 Z" fill="url(#lg-claw-metal)" />
        <rect x="108" y="18" width="4" height="12" rx="2" fill="url(#lg-claw-metal)" />
      </g>
    </svg>
  );
}
