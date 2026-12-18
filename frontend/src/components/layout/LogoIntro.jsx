import { useEffect, useState } from 'react';

/**
 * Brand intro played once after logging in / signing up:
 * "Re:Play" letters rise one by one, then the final "y" morphs into a slingshot toy
 * (a Y-shaped toy) that flings a ball. Click anywhere to skip.
 *
 * Trigger from anywhere with playLogoIntro().
 */
const EVENT = 'replay:logo-intro';
export function playLogoIntro() { window.dispatchEvent(new Event(EVENT)); }

const LETTERS = ['R', 'e', ':', 'P', 'l', 'a'];
const DURATION = 2600;

export default function LogoIntro() {
  const [run, setRun] = useState(0); // increments to replay
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const start = () => { setRun(r => r + 1); setVisible(true); };
    window.addEventListener(EVENT, start);
    // Development preview: open any page with ?intro to replay the animation.
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('intro')) start();
    return () => window.removeEventListener(EVENT, start);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setVisible(false), reduce ? 900 : DURATION);
    const esc = (e) => e.key === 'Escape' && setVisible(false);
    document.addEventListener('keydown', esc);
    return () => { clearTimeout(t); document.removeEventListener('keydown', esc); };
  }, [visible, run]);

  if (!visible) return null;

  return (
    <div key={run} className="intro-overlay fixed inset-0 z-[100] flex items-center justify-center cursor-pointer"
      onClick={() => setVisible(false)} role="presentation" aria-hidden="true">
      <div className="intro-word relative flex items-end font-extrabold select-none" style={{ fontSize: 'clamp(3.5rem, 12vw, 7.5rem)', letterSpacing: '-0.04em', color: 'var(--brown)', lineHeight: 1 }}>
        {LETTERS.map((ch, i) => (
          <span key={i} className="intro-letter inline-block" style={{ animationDelay: `${i * 95}ms`, color: ch === ':' ? 'var(--butter-deep)' : undefined }}>{ch}</span>
        ))}

        {/* The final "y": appears as a letter, then becomes a slingshot */}
        <span className="relative inline-block" style={{ width: '0.62em' }}>
          <span className="intro-letter intro-y inline-block" style={{ animationDelay: `${LETTERS.length * 95}ms` }}>y</span>
          <svg className="intro-sling absolute" viewBox="0 0 60 100" style={{ left: '-0.06em', bottom: '-0.24em', width: '0.74em', height: '1.22em' }}>
            <defs>
              <linearGradient id="sling-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B9783D" /><stop offset=".45" stopColor="#D9A066" /><stop offset="1" stopColor="#8F5A2B" /></linearGradient>
              <linearGradient id="sling-grip" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E9483B" /><stop offset=".5" stopColor="#FF8A7A" /><stop offset="1" stopColor="#A61E1E" /></linearGradient>
            </defs>
            {/* band (pulls back, then snaps) */}
            <path className="intro-band" d="M12 18 Q30 30 48 18" fill="none" stroke="#3D2E24" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" />
            {/* polished wooden Y frame (soft 3D, no outline) */}
            <path d="M30 96 L30 52 M30 52 L12 16 M30 52 L48 16" fill="none" stroke="url(#sling-wood)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 92 L28 54 M28 52 L12 19" fill="none" stroke="#FFE2B8" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="23.5" y="64" width="13" height="20" rx="4" fill="url(#sling-grip)" />
            <rect x="25.5" y="66" width="3" height="16" rx="1.5" fill="#fff" opacity=".45" />
          </svg>
          {/* ball flung by the slingshot */}
          <span className="intro-ball absolute" style={{ left: '0.22em', top: '0.05em', width: '0.16em', height: '0.16em' }} />
        </span>
      </div>
      <p className="intro-tag absolute left-0 right-0 text-center text-sm font-medium" style={{ bottom: '18%', color: 'var(--brown-mid)' }}>Toys and parts, kept in play</p>
    </div>
  );
}
