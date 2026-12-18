import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MousePointerClick, ArrowRight, LogIn } from 'lucide-react';

/**
 * Claw-machine hero. Toy crates are the navigation: click one and the claw travels over it,
 * drops, grabs, lifts the crate, then opens that page. The giant RE:PLAY word sits behind the crates
 * and its letters rise one by one on load.
 */
// One line on desktop; `back` crates sit higher, smaller and behind their neighbours for depth.
const CRATES = [
  { label: 'SPARE\nPARTS',  to: '/listings?type=spare_part', color: '#FF8A3D', r: -6, back: false },
  { label: 'WHOLE\nTOYS',   to: '/listings?type=whole_toy',  color: '#E9483B', r: 5,  back: true },
  { label: 'EXPLORE',       to: '/explore',                  color: '#FFC83D', r: -3, back: false },
  { label: 'WANTED\nBOARD', to: '/wanted',                   color: '#3CC26B', r: 4,  back: true },
  { label: 'SELL\nA TOY',   to: '/sell',                     color: '#B07CFF', r: -5, back: false },
  { label: 'ABOUT',         to: '/about',                    color: '#F2F4F8', r: 6,  back: true, dark: true },
];
const WORD = ['R', 'E', ':', 'P', 'L', 'A', 'Y'];
const HOME_X = 50; // claw parks in the middle

export default function ClawHero({ user }) {
  const navigate = useNavigate();
  const stageRef = useRef(null);
  // On phones the claw parks at the right edge so it never covers the text or buttons.
  const isNarrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 900px)').matches;
  const home = isNarrow ? 88 : HOME_X;
  // Resting cable is short so the claw hangs in the gap ABOVE the RE:PLAY word (never covering it).
  const restLen = isNarrow ? 40 : 52;
  const [claw, setClaw] = useState({ x: home, len: restLen, closed: false }); // len = cable length in px
  const [grabbed, setGrabbed] = useState(null); // index of crate being lifted
  const [busy, setBusy] = useState(false);
  const [aiming, setAiming] = useState(false); // mouse is over a crate
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Scroll depth: as the hero scrolls away the word "dollies" toward the viewer while layers move
  // at different speeds (written to a CSS variable, so no React re-render per scroll event).
  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = stageRef.current; if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      el.style.setProperty('--sp', p.toFixed(4));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [reduce]);

  // Idle: the claw drifts a little now and then, like a real machine.
  useEffect(() => {
    if (busy || reduce || isNarrow || aiming) return;
    // small drift that stays in the open space between the intro text (left) and the buttons (right)
    const t = setInterval(() => setClaw(c => ({ ...c, x: HOME_X + (Math.random() * 14 - 5) })), 3200);
    return () => clearInterval(t);
  }, [busy, reduce, isNarrow, aiming]);

  // Hovering a crate: the claw slides over it (a preview of what a click will grab).
  function aimAt(i) {
    if (busy || reduce) return;
    const stage = stageRef.current?.getBoundingClientRect();
    const slot = stageRef.current?.querySelectorAll('.claw-slot')[i]?.getBoundingClientRect();
    if (!stage || !slot) return;
    setAiming(true);
    setClaw(c => ({ ...c, x: ((slot.left + slot.width / 2 - stage.left) / stage.width) * 100 }));
  }
  function unaim() {
    if (busy) return;
    setAiming(false);
    setClaw(c => ({ ...c, x: home }));
  }

  function grab(i) {
    if (busy) return;
    const crate = CRATES[i];
    const dest = crate.to; // /sell decides guest / buyer / seller itself, same as every other Sell link
    if (reduce) { navigate(dest); return; }
    setBusy(true);
    // Measure the real crate so the claw lands exactly on it at any screen size.
    const stage = stageRef.current.getBoundingClientRect();
    const slot = stageRef.current.querySelectorAll('.claw-slot')[i].getBoundingClientRect();
    const cx = ((slot.left + slot.width / 2 - stage.left) / stage.width) * 100;
    const len = Math.max(40, slot.top - stage.top - 24 - 22 - 70); // rail + cable start + claw body (scaled claw)
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    (async () => {
      setClaw({ x: cx, len: restLen, closed: false });      // travel along the rail
      await wait(650);
      setClaw({ x: cx, len, closed: false });               // descend
      await wait(560);
      setClaw({ x: cx, len, closed: true });                // grip
      await wait(240);
      setGrabbed(i);
      setClaw({ x: cx, len: restLen, closed: true });       // lift with the crate
      await wait(720);
      navigate(dest);
    })();
  }

  return (
    <section ref={stageRef} className="claw-stage relative overflow-hidden select-none"
      style={{ minHeight: 'max(640px, min(820px, calc(100vh - var(--header-h, 64px))))' }}>
      {/* rail + trolley + cable + claw */}
      <div className="absolute inset-x-0 top-0 h-5 z-20" style={{ background: 'linear-gradient(180deg,#F5F7FB,#BFC8D8)', boxShadow: '0 4px 12px rgba(0,0,0,.18)' }} />
      <div className="claw-carriage absolute top-0 z-30" style={{ left: `${claw.x}%` }}>
        <div className="w-16 h-7 -translate-x-1/2 rounded-b-xl" style={{ background: 'linear-gradient(180deg,#FFFFFF,#AEB8CB)', boxShadow: '0 4px 10px rgba(0,0,0,.2)' }} />
        <div className="claw-cable absolute left-1/2 -translate-x-1/2 top-6 w-[3px]" style={{ height: claw.len }} />
        <div className="claw-head absolute left-1/2 -translate-x-1/2" style={{ top: claw.len + 22 }}>
          <ClawSvg closed={claw.closed} />
          {grabbed != null && (
            <div className="absolute left-1/2 -translate-x-1/2 top-[86px]">
              <Crate crate={CRATES[grabbed]} lifted />
            </div>
          )}
        </div>
      </div>

      {/* copy */}
      <div className="claw-copy relative z-10 container-page pt-12 md:pt-14 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="hero-copy">
          <p className="ring-eyebrow m-0"><span className="ring-live" /> The marketplace for rare toys &amp; missing parts</p>
          <h2 className="hero-line m-0">Buy, sell &amp; <em>complete</em> your collection.</h2>
          <p className="hero-sub m-0">Whole toys and the one spare part you're missing.</p>
        </div>
        <div className="flex flex-col items-start md:items-end gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {user
            ? <Link to="/home" className="btn-arcade no-underline">Go to marketplace <ArrowRight size={18} strokeWidth={2.6} /></Link>
            : <>
                <Link to="/register" className="btn-arcade no-underline">Create free account <ArrowRight size={18} strokeWidth={2.6} /></Link>
                <Link to="/login" className="btn-pill-light no-underline"><LogIn size={17} strokeWidth={2.4} /> Log in</Link>
              </>}
        </div>
        <p className="hero-hint m-0"><MousePointerClick size={14} strokeWidth={2.6} /> Pick a crate, the claw does the rest</p>
        </div>
      </div>

      {/* giant word behind the crates */}
      <h1 className="claw-word absolute inset-x-0 z-0 text-center m-0 pointer-events-none" aria-label="Re:Play">
        {WORD.map((ch, i) => <span key={i} className="claw-letter" style={{ animationDelay: `${150 + i * 90}ms` }}>{ch}</span>)}
      </h1>

      {/* crate pile = navigation */}
      <nav className="claw-pile absolute inset-x-0 bottom-0 z-20" aria-label="Sections">
        {CRATES.map((c, i) => (
          <button key={c.label} onClick={() => grab(i)} disabled={busy}
            onMouseEnter={() => aimAt(i)} onFocus={() => aimAt(i)} onMouseLeave={unaim} onBlur={unaim}
            className="claw-slot absolute" aria-label={`Open ${c.label.replace('\n', ' ').toLowerCase()}`}
            style={{
              // desktop: one scattered row; phones: a 3 + 3 pile (see .claw-slot in index.css)
              '--fx': (i / (CRATES.length - 1)).toFixed(3), '--by': c.back ? '15%' : '3%',
              '--s': c.back ? 0.86 : 1.04, '--z': c.back ? 1 : 3, '--dim': c.back ? 0.9 : 1,
              '--mfx': ['0', '.5', '1'][i % 3], '--mby': i < 3 ? `${34 + (i % 2) * 3}%` : `${4 + (i % 2) * 3}%`,
              '--r': `${c.r}deg`, visibility: grabbed === i ? 'hidden' : 'visible', animationDelay: `${700 + i * 80}ms` }}>
            <Crate crate={c} />
          </button>
        ))}
      </nav>

      {/* machine base: silver rail with arcade bulbs, closes the cabinet before the story stage */}
      <div className="claw-base" aria-hidden>{Array.from({ length: 24 }).map((_, i) => <i key={i} />)}</div>
    </section>
  );
}

/** Soft-3D crate: front + top + side faces with corrugation and a label. */
function Crate({ crate, lifted }) {
  const ink = crate.dark ? '#1E2433' : '#fff';
  return (
    <span className={`crate ${lifted ? 'crate-lifted' : ''}`} style={{ '--c': crate.color }}>
      <span className="crate-top" />
      <span className="crate-side" />
      <span className="crate-front">
        <span className="crate-label" style={{ color: ink }}>{crate.label.split('\n').map((l, i) => <span key={i} className="block">{l}</span>)}</span>
      </span>
    </span>
  );
}

function ClawSvg({ closed }) {
  return (
    <svg width="126" height="105" viewBox="0 0 84 70" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="claw-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A94A8" /><stop offset=".45" stopColor="#F4F6FA" /><stop offset="1" stopColor="#6E788C" /></linearGradient>
        <linearGradient id="claw-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD66B" /><stop offset="1" stopColor="#E09A12" /></linearGradient>
      </defs>
      <rect x="27" y="0" width="30" height="22" rx="8" fill="url(#claw-body)" />
      <rect x="31" y="3" width="8" height="15" rx="4" fill="#fff" opacity=".45" />
      <g className="claw-prong" style={{ transformOrigin: '34px 20px', transform: `rotate(${closed ? 16 : -10}deg)` }}>
        <path d="M34 20 C20 30 14 44 22 60 L27 58 C21 45 26 33 38 25 Z" fill="url(#claw-metal)" />
      </g>
      <g className="claw-prong" style={{ transformOrigin: '50px 20px', transform: `rotate(${closed ? -16 : 10}deg)` }}>
        <path d="M50 20 C64 30 70 44 62 60 L57 58 C63 45 58 33 46 25 Z" fill="url(#claw-metal)" />
      </g>
      <rect x="39" y="20" width="6" height="30" rx="3" fill="url(#claw-metal)" />
    </svg>
  );
}
