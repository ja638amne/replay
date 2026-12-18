import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Bell, ShieldCheck, Check, Star, CreditCard, Truck, PackageCheck, Search, ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';

/**
 * "Why collectors use Re:Play".
 * A cinematic story (same show on computers and phones) that plays by itself once the section is on screen (curtains open,
 * then chapters 01-03, then the RE:PLAY finale). Labelled progress tabs show where you are and let
 * you jump; it pauses off screen and never locks page scrolling. Each chapter's mini scene is driven
 * by the CSS var --t (0..1), transitioned in CSS when the chapter becomes active.
 * Reduced motion (a device accessibility setting): the same three chapters as a simple stacked layout.
 */
const CHAPTERS = [
  {
    n: '01', icon: Wrench, accent: '#FF9F1C', kicker: 'Spare parts',
    title: <>Buy just the part<br />you <em>need</em>.</>,
    beats: ['Lost one piece of a toy you love?', 'No need to buy the whole toy again.', 'Find that one part, and it is complete.'],
    text: 'Lost an arm, a wheel or a weapon? Spare parts are listed on their own, so you can complete a toy instead of buying it twice.',
    points: ['Search by brand, toy and part', 'Parts finder shows every piece of a toy', 'Make an offer when the seller allows it'],
    cta: { to: '/listings?type=spare_part', label: 'Browse spare parts' },
    Scene: BuildScene, Visual: PartsVisual,
  },
  {
    n: '02', icon: Bell, accent: '#3A66F2', kicker: 'Wanted alerts',
    title: <>Get alerted the moment<br />it <em>appears</em>.</>,
    beats: ['Can’t find it today?', 'Post it on the Wanted board.', 'We tell you the moment it is listed.'],
    text: 'Post what you are missing on the Wanted board. When someone lists a match, you hear about it straight away, in the app and by email.',
    points: ['Smart matching on brand, toy and part', 'Left and right parts never mixed up', 'Sellers can see what collectors want'],
    cta: { to: '/wanted', label: 'Open the Wanted board' },
    Scene: AlertScene, Visual: AlertVisual,
  },
  {
    n: '03', icon: ShieldCheck, accent: '#2FA866', kicker: 'Safe trading',
    title: <>Trade with<br /><em>confidence</em>.</>,
    beats: ['Pay through secure checkout.', 'Track your parcel to the door.', 'Rate every seller after the sale.'],
    text: 'Pay through secure checkout, follow your order from payment to delivery, and check every seller’s reviews before you buy.',
    points: ['Secure card checkout', 'Order tracking and in-app chat', 'Ratings and reviews after every sale'],
    cta: { to: '/safety', label: 'How we keep trades safe' },
    Scene: ParcelScene, Visual: TrustVisual,
  },
];

function useCinematic() {
  const get = () => typeof window !== 'undefined'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const h = () => setOn(get());
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);
  return on;
}

export default function WhyStory() {
  return useCinematic() ? <WhyCinema /> : <WhyChapters />;
}

/* ================= Cinematic: auto-playing story ================= */

// How long each scene stays on screen before moving on: intro, 01, 02, 03 (finale stays)
const SCENE_MS = [1800, 4000, 4000, 4000];
const TABS = ['Spare parts', 'Wanted alerts', 'Safe trading'];

function WhyCinema() {
  const ref = useRef(null);
  // Dev-only screenshot hook: ?cinescene=2 shows that scene, finished and paused.
  const preview = import.meta.env.DEV ? new URLSearchParams(location.search).get('cinescene') : null;
  const [started, setStarted] = useState(preview != null);
  const [scene, setScene] = useState(preview != null ? +preview : 0);
  const [playing, setPlaying] = useState(preview == null);
  const [inView, setInView] = useState(false);
  const [full, setFull] = useState(false);       // section (almost) fully on screen
  const [open, setOpen] = useState(preview != null); // curtains drawn back

  // Track visibility: the story pauses while off screen; the curtains wait until the
  // whole stage is in view so the opening is actually seen.
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (preview != null) el.classList.add('cine-preview');
    const io = new IntersectionObserver(([e]) => {
      setInView(e.intersectionRatio >= 0.55);
      setFull(e.intersectionRatio >= 0.4);
    }, { threshold: [0, 0.4, 0.55, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [preview]);

  // Open the curtains as soon as the stage reaches the screen, then start the story.
  useEffect(() => { if (!open && full) setOpen(true); }, [open, full]);
  useEffect(() => {
    if (!open || started) return;
    const t = setTimeout(() => setStarted(true), 500);
    return () => clearTimeout(t);
  }, [open, started]);

  // Advance through the scenes on a timer.
  useEffect(() => {
    if (!started || !playing || !inView || scene >= 4) return;
    const t = setTimeout(() => setScene(s => s + 1), SCENE_MS[scene]);
    return () => clearTimeout(t);
  }, [started, playing, inView, scene]);

  const go = (s) => { setOpen(true); setStarted(true); setScene(s); setPlaying(true); };
  // Watch again: close the curtains, then let them open and play from the start.
  const replay = () => { setOpen(false); setStarted(false); setScene(0); setPlaying(true); };
  const running = started && playing && inView && scene < 4;

  return (
    <section ref={ref} className={`cine ${open ? 'is-open' : ''}`} data-scene={scene} aria-label="Why collectors use Re:Play">
      <div className="cine-stage">
        <div className="cine-sky" aria-hidden />
        <div className="cine-clouds" aria-hidden><span /><span /><span /><span /></div>

        {/* story progress: three labelled tabs, like stories in a social app */}
        <div className="cine-bar">
          <div className="cine-tabs" role="tablist" aria-label="Story chapters">
            {TABS.map((label, i) => {
              const state = scene > i + 1 ? 'done' : scene === i + 1 ? 'active' : 'todo';
              return (
                <button key={label} type="button" role="tab" aria-selected={scene === i + 1}
                  className={`cine-tab is-${state}`} onClick={() => go(i + 1)}>
                  <span className="cine-tab-track">
                    <span key={`${scene}-${i}`} className="cine-tab-fill"
                      style={{ animationDuration: `${SCENE_MS[i + 1]}ms`, animationPlayState: running ? 'running' : 'paused' }} />
                  </span>
                  <span className="cine-tab-label"><b>0{i + 1}</b> {label}</span>
                </button>
              );
            })}
          </div>
          {scene < 4
            ? <button type="button" className="cine-ctrl" onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause story' : 'Play story'}>
                {playing ? <Pause size={15} strokeWidth={2.6} /> : <Play size={15} strokeWidth={2.6} />}
              </button>
            : <button type="button" className="cine-ctrl" onClick={replay} aria-label="Watch again"><RotateCcw size={15} strokeWidth={2.6} /></button>}
        </div>

        {/* intro */}
        <div className={`cine-scene cine-intro ${scene === 0 ? 'is-on' : ''}`}>
          <p className="cine-eyebrow">Why collectors use Re:Play</p>
          <h2 className="cine-serif m-0">Every toy deserves<br />its <em>missing piece</em>.</h2>
          <p className="cine-sub">Watch the golden piece find its way home</p>
        </div>

        {/* chapters: mini story scene + copy */}
        {CHAPTERS.map((c, i) => (
          <div key={c.n} className={`cine-scene cine-chapter ${i % 2 ? 'cine-flip' : ''} ${scene === i + 1 ? 'is-on' : ''}`}
            style={{ '--accent': c.accent }} aria-hidden={scene !== i + 1}>
            <div className="cine-visual"><c.Scene /></div>
            <div className="cine-copy">
              <div className="cine-meta"><span className="cine-num">{c.n}</span><span className="cine-kicker"><c.icon size={14} strokeWidth={2.4} /> {c.kicker}</span></div>
              <h3 className="cine-serif cine-title m-0">{c.title}</h3>
              <ol className="cine-beats">
                {c.beats.map((b, k) => <li key={b} className="beat" style={{ '--s': [0.04, 0.34, 0.66][k] }}><span className="beat-dot" />{b}</li>)}
              </ol>
              <Link to={c.cta.to} tabIndex={scene === i + 1 ? 0 : -1} className="cine-link beat no-underline" style={{ '--s': 0.8 }}>{c.cta.label} <ArrowRight size={16} /></Link>
            </div>
          </div>
        ))}

        {/* finale */}
        <div className={`cine-scene cine-finale ${scene === 4 ? 'is-on' : ''}`} aria-hidden={scene !== 4}>
          <p className="cine-word m-0">RE:PLAY</p>
          <p className="cine-serif cine-final-line m-0">Every piece, back in <em>play</em>.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            <Link to="/register" tabIndex={scene === 4 ? 0 : -1} className="btn-arcade no-underline">Create free account <ArrowRight size={18} strokeWidth={2.6} /></Link>
            <button type="button" tabIndex={scene === 4 ? 0 : -1} className="btn-pill-light" onClick={replay}><RotateCcw size={16} strokeWidth={2.4} /> Watch again</button>
          </div>
        </div>

        <div className="cine-brick" aria-hidden><GoldBrick /></div>
        <div className="cine-curtain cine-curtain-l" aria-hidden />
        <div className="cine-curtain cine-curtain-r" aria-hidden />
        <div className="cine-valance" aria-hidden />
      </div>
    </section>
  );
}


/* ---------- bricks ---------- */

/** Isometric toy brick in any colour. Faces are shaded from the base colour. */
function IsoBrick({ color, width = 120, outline = false }) {
  const studs = [[100, 47], [65, 65], [135, 65], [100, 83]];
  if (outline) {
    return (
      <svg viewBox="0 0 200 190" width={width} style={{ overflow: 'visible', display: 'block' }}>
        <path d="M100 30 L170 65 L170 125 L100 160 L30 125 L30 65 Z M30 65 L100 100 L170 65 M100 100 L100 160"
          fill="rgba(255,255,255,.12)" stroke="#fff" strokeWidth="4" strokeDasharray="10 8" strokeLinejoin="round" />
      </svg>
    );
  }
  const top = `color-mix(in srgb, ${color} 72%, white)`;
  const left = color;
  const right = `color-mix(in srgb, ${color} 72%, black)`;
  return (
    <svg viewBox="0 0 200 190" width={width} style={{ overflow: 'visible', display: 'block' }}>
      <path d="M30 65 L100 100 L100 160 L30 125 Z" style={{ fill: left }} />
      <path d="M100 100 L170 65 L170 125 L100 160 Z" style={{ fill: right }} />
      <path d="M100 30 L170 65 L100 100 L30 65 Z" style={{ fill: top }} />
      {studs.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx="15" ry="7.5" style={{ fill: right }} />
          <rect x={x - 15} y={y - 10} width="30" height="10" style={{ fill: left }} />
          <ellipse cx={x} cy={y - 10} rx="15" ry="7.5" style={{ fill: top }} />
        </g>
      ))}
      <path d="M30 65 L100 100 L170 65" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
    </svg>
  );
}

/** Glossy golden 2x2 toy brick: the hero object. */
function GoldBrick({ width = 260 }) {
  const studs = [[100, 47], [65, 65], [135, 65], [100, 83]];
  return (
    <svg viewBox="0 0 200 190" width={width} style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <linearGradient id="gb-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF4C2" /><stop offset=".45" stopColor="#FFD35C" /><stop offset="1" stopColor="#F0A92A" /></linearGradient>
        <linearGradient id="gb-left" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7B634" /><stop offset="1" stopColor="#C77A0C" /></linearGradient>
        <linearGradient id="gb-right" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D98C14" /><stop offset="1" stopColor="#8F5206" /></linearGradient>
        <linearGradient id="gb-stud" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E9A022" /><stop offset=".4" stopColor="#FFE58A" /><stop offset="1" stopColor="#B86F08" /></linearGradient>
        <radialGradient id="gb-shine" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <path d="M30 65 L100 100 L100 160 L30 125 Z" fill="url(#gb-left)" />
      <path d="M100 100 L170 65 L170 125 L100 160 Z" fill="url(#gb-right)" />
      <path d="M100 30 L170 65 L100 100 L30 65 Z" fill="url(#gb-top)" />
      <path d="M30 65 L100 100 L170 65" fill="none" stroke="#FFF1B8" strokeOpacity=".7" strokeWidth="1.5" />
      {studs.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx="15" ry="7.5" fill="#B86F08" />
          <rect x={x - 15} y={y - 10} width="30" height="10" fill="url(#gb-stud)" />
          <ellipse cx={x} cy={y - 10} rx="15" ry="7.5" fill="url(#gb-top)" />
          <ellipse cx={x - 5} cy={y - 12} rx="5" ry="2.2" fill="#fff" opacity=".75" />
        </g>
      ))}
      <ellipse cx="72" cy="58" rx="26" ry="9" fill="url(#gb-shine)" transform="rotate(26 72 58)" opacity=".8" />
      <path d="M36 74 L36 116" stroke="#FFE7A0" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- chapter mini-scenes (driven by --t) ---------- */

/** 01: a brick-built toy is missing its right arm; the golden brick flies in and snaps into the gap. */
function BuildScene() {
  // brick width 120: vertical step 36px, side axis (42px, 21px)
  const P = { x: 150, y: 150 };
  const at = (dx, dy) => ({ left: P.x + dx, top: P.y + dy });
  return (
    <div className="ms ms-build">
      <div className="ms-floor" />
      {/* missing slot (back-right), golden piece flies in behind the body */}
      <div className="ms-abs ms-gap" style={at(42, -21)}><IsoBrick outline /></div>
      <div className="ms-abs ms-gold" style={at(42, -21)}><GoldBrick width={120} /></div>
      <div className="ms-abs" style={at(0, 72)}><IsoBrick color="#3159D6" /></div>
      <div className="ms-abs" style={at(0, 36)}><IsoBrick color="#3159D6" /></div>
      <div className="ms-abs" style={at(0, 0)}><IsoBrick color="#E9483B" /></div>
      <div className="ms-abs" style={at(0, -36)}><IsoBrick color="#F2F4F8" /></div>
      <div className="ms-abs" style={at(-42, 21)}><IsoBrick color="#E9483B" /></div>
      <div className="ms-snap" style={{ left: P.x + 102, top: P.y + 30 }} />
      <span className="ms-chip ms-chip-missing">Missing: right arm</span>
      <span className="ms-chip ms-chip-found"><Check size={13} strokeWidth={3} /> Right arm · RM 42.00 · Complete</span>
    </div>
  );
}

/** 02: a phone watches the Wanted board; listings stream past, the match lights up and an alert drops in. */
function AlertScene() {
  const stream = [
    { t: 'Gundam head', p: 'RM 60' },
    { t: 'Tamagotchi shell', p: 'RM 30' },
    { t: 'Ion blaster', p: 'RM 28', hit: true },
    { t: 'Zoids gear', p: 'RM 18' },
    { t: 'Robot leg', p: 'RM 22' },
  ];
  return (
    <div className="ms ms-alert">
      <div className="ms-radar"><span /><span /><span /></div>
      <div className="ms-stream">
        <div className="ms-stream-track">
          {stream.map(s => (
            <span key={s.t} className={`ms-listing ${s.hit ? 'is-hit' : ''}`}>
              <span className="ms-listing-thumb"><Wrench size={14} /></span>
              <span><span className="block font-semibold">{s.t}</span><span className="block font-bold">{s.p}</span></span>
            </span>
          ))}
        </div>
      </div>
      <div className="ms-phone">
        <div className="ms-phone-notch" />
        <div className="ms-notif"><span className="ms-bell"><Bell size={14} strokeWidth={2.6} /></span>
          <span className="min-w-0"><span className="block font-bold">Match found</span><span className="block truncate opacity-80">Ion blaster · RM 28.00</span></span>
        </div>
        <p className="ms-phone-label">Wanted</p>
        <div className="ms-phone-card">
          <span className="block font-bold">Ion blaster</span>
          <span className="block opacity-70">Optimus Prime G1 · up to RM 35</span>
          <span className="ms-watch"><span className="mock-pulse" /> Watching listings</span>
        </div>
        <div className="ms-phone-card ms-ghost" />
        <div className="ms-phone-card ms-ghost" />
      </div>
    </div>
  );
}

/** 03: the golden piece drops into a parcel, the box seals, tracking fills up, stars appear. */
function ParcelScene() {
  return (
    <div className="ms ms-parcel">
      <div className="ms-box">
        {/* back of the open box (interior) */}
        <svg className="ms-box-back" viewBox="0 0 200 190" width="240">
          <path d="M100 30 L170 65 L100 100 L30 65 Z" fill="#7A4E22" />
          {/* back flaps fold in with the front ones when the lid closes */}
          <g className="ms-flaps-open">
            <path d="M30 65 L100 30 L82 6 L12 41 Z" fill="#E2B074" />
            <path d="M100 30 L170 65 L188 41 L118 6 Z" fill="#C99257" />
          </g>
        </svg>
        <div className="ms-box-brick"><GoldBrick width={110} /></div>
        {/* front faces + front flaps (open) */}
        <svg className="ms-box-front" viewBox="0 0 200 190" width="240">
          <path d="M30 65 L100 100 L100 160 L30 125 Z" fill="#D99D5B" />
          <path d="M100 100 L170 65 L170 125 L100 160 Z" fill="#B97E44" />
          <g className="ms-flaps-open">
            <path d="M30 65 L100 100 L86 128 L16 93 Z" fill="#EDBE84" />
            <path d="M100 100 L170 65 L184 93 L114 128 Z" fill="#CF9A5E" />
          </g>
        </svg>
        {/* closed lid with tape */}
        <svg className="ms-box-lid" viewBox="0 0 200 190" width="240">
          <path d="M100 30 L170 65 L100 100 L30 65 Z" fill="#EDBE84" />
          <path d="M65 47.5 L135 82.5" stroke="#F7E3C3" strokeWidth="14" />
          <path d="M30 65 L100 100 L100 160 L30 125 Z" fill="#D99D5B" />
          <path d="M100 100 L170 65 L170 125 L100 160 Z" fill="#B97E44" />
        </svg>
        <div className="ms-seal"><ShieldCheck size={18} strokeWidth={2.4} /><span>Paid securely</span></div>
      </div>
      <div className="ms-track">
        <div className="ms-track-line"><span /></div>
        {[['Paid', CreditCard, 0.48], ['Shipped', Truck, 0.62], ['Delivered', PackageCheck, 0.78]].map(([l, I, s]) => (
          <div key={l} className="ms-node" style={{ '--s': s }}><span className="ms-node-dot"><I size={14} strokeWidth={2.4} /></span>{l}</div>
        ))}
      </div>
      <div className="ms-stars">{[0, 1, 2, 3, 4].map(i => <Star key={i} size={22} fill="currentColor" strokeWidth={0} style={{ '--s': 0.86 + i * 0.025 }} />)}</div>
    </div>
  );
}

/* ================= Stacked chapters (reduced motion) ================= */

function WhyChapters() {
  return (
    <section className="why-story">
      <div className="container-page pt-20 md:pt-28 pb-6 text-center">
        <p className="section-label reveal">Why Re:Play</p>
        <h2 className="story-serif m-0 reveal reveal-d2">Why collectors use <em>Re:Play</em></h2>
      </div>
      {CHAPTERS.map((c, i) => (
        <article key={c.n} className={`why-chapter container-page ${i % 2 ? 'why-flip' : ''}`} style={{ '--accent': c.accent }}>
          <div className="why-copy">
            <div className="flex items-center gap-3 mb-4 reveal">
              <span className="why-num">{c.n}</span>
              <span className="why-kicker"><c.icon size={14} strokeWidth={2.4} /> {c.kicker}</span>
            </div>
            <h3 className="story-serif why-title m-0 reveal reveal-d2">{c.title}</h3>
            <p className="why-text reveal reveal-d3">{c.text}</p>
            <ul className="why-points reveal reveal-d4">
              {c.points.map(p => <li key={p}><Check size={15} strokeWidth={3} /> {p}</li>)}
            </ul>
            <Link to={c.cta.to} className="why-link no-underline reveal reveal-d5">{c.cta.label} <ArrowRight size={16} /></Link>
          </div>
          <div className="why-visual reveal reveal-d3"><c.Visual /></div>
        </article>
      ))}
    </section>
  );
}

/* ---------- static app previews (stacked layout) ---------- */

function PartsVisual() {
  const parts = [
    { name: 'Left arm', price: 'RM 45.00', hit: true },
    { name: 'Right arm', price: 'RM 42.00' },
    { name: 'Ion blaster', price: 'RM 28.00' },
    { name: 'Chest window', price: 'RM 15.00' },
  ];
  return (
    <div className="mock-card">
      <div className="mock-search"><Search size={15} /> optimus prime g1 arm</div>
      <p className="mock-label">Parts finder · Optimus Prime G1</p>
      <div className="grid grid-cols-2 gap-2.5">
        {parts.map(p => (
          <div key={p.name} className={`mock-part ${p.hit ? 'is-hit' : ''}`}>
            <span className="mock-thumb"><Wrench size={18} strokeWidth={1.6} /></span>
            <span className="block text-[13px] font-semibold mt-2">{p.name}</span>
            <span className="block text-[13px] font-bold">{p.price}</span>
            {p.hit && <span className="mock-tag">Just what you need</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertVisual() {
  return (
    <div className="relative">
      <div className="mock-card">
        <p className="mock-label">Your wanted request</p>
        <p className="text-[15px] font-bold m-0">Tamagotchi Connection V3 · blue shell</p>
        <p className="text-[13px] m-0 mt-1" style={{ color: 'var(--brown-mid)' }}>Budget up to RM 100 · any condition</p>
        <div className="mock-status"><span className="mock-pulse" /> Watching new listings</div>
      </div>
      <div className="mock-toast">
        <span className="mock-toast-icon"><Bell size={16} strokeWidth={2.4} /></span>
        <span className="min-w-0">
          <span className="block text-[13px] font-bold">Match found</span>
          <span className="block text-[12px] truncate" style={{ color: 'var(--brown-mid)' }}>Tamagotchi Connection V3, blue · RM 95.00</span>
        </span>
        <span className="mock-toast-cta">View</span>
      </div>
    </div>
  );
}

function TrustVisual() {
  const steps = [
    { icon: CreditCard, label: 'Paid securely', sub: 'Secure checkout' },
    { icon: Truck, label: 'Shipped', sub: 'Tracking added' },
    { icon: PackageCheck, label: 'Delivered', sub: 'Buyer confirmed' },
  ];
  return (
    <div className="mock-card">
      <p className="mock-label">Order #RP-2048</p>
      <ol className="mock-steps">
        {steps.map(s => (
          <li key={s.label}>
            <span className="mock-step-dot"><s.icon size={15} strokeWidth={2.2} /></span>
            <span><span className="block text-[13px] font-semibold">{s.label}</span><span className="block text-[12px]" style={{ color: 'var(--brown-mid)' }}>{s.sub}</span></span>
          </li>
        ))}
      </ol>
      <div className="mock-review">
        <span className="flex gap-0.5" style={{ color: '#F5B301' }}>{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={14} fill="currentColor" strokeWidth={0} />)}</span>
        <span className="block text-[13px] mt-1.5">"Part was exactly as described, well packed."</span>
      </div>
    </div>
  );
}
