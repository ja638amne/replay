import { BRANDS } from '../../lib/constants';
import CrateArt from '../illustrations/CrateArt';
import useParallax from '../../lib/useParallax';

/**
 * Arcade-style header for the Browse page. The colour and crate match the claw-machine crates on the
 * landing page (spare parts = orange, whole toys = red, everything else = yellow).
 */
const CONF = {
  spare_part: {
    color: '#FF8A3D', crate: ['SPARE', 'PARTS'], kicker: 'Spare parts',
    title: <>Find the <em>one piece</em> you're missing.</>,
    sub: 'Arms, weapons, shells and accessories, listed on their own so you never buy a whole toy twice.',
  },
  whole_toy: {
    color: '#E9483B', crate: ['WHOLE', 'TOYS'], kicker: 'Whole toys',
    title: <>Whole toys, <em>ready to play</em>.</>,
    sub: 'Complete figures and sets, from limited editions to discontinued classics.',
  },
  all: {
    color: '#FFC83D', crate: ['ALL', 'TOYS'], kicker: 'Browse',
    title: <>Everything on <em>Re:Play</em>.</>,
    sub: 'Whole toys and spare parts from collectors across Malaysia.',
  },
};

export default function CategoryBanner({ type, search, total, loading, brand, onBrand }) {
  const px = useParallax();
  const c = CONF[type] || CONF.all;
  const title = search ? <>Results for <em>“{search}”</em></> : c.title;
  return (
    <section ref={px.ref} onMouseMove={px.onMouseMove} onMouseLeave={px.onMouseLeave} className="cat-banner" style={{ '--cat': c.color }}>
      <div className="cat-banner-copy">
        <p className="ring-eyebrow m-0"><span className="ring-live" /> {c.kicker} · {loading ? 'loading' : `${total.toLocaleString('en-MY')} listed`}</p>
        <h1 className="cat-banner-title m-0">{title}</h1>
        {!search && <p className="cat-banner-sub m-0">{c.sub}</p>}
        <div className="cat-chips" role="group" aria-label="Quick brand filter">
          {BRANDS.slice(0, 6).map(b => (
            <button key={b} type="button" className={`cat-chip ${brand === b ? 'is-on' : ''}`} aria-pressed={brand === b}
              onClick={() => onBrand(brand === b ? '' : b)}>{b}</button>
          ))}
        </div>
      </div>
      <div className="cat-banner-art crate-art parallax" style={{ '--depth': '18px' }} aria-hidden><CrateArt color={c.color} lines={c.crate} /></div>
    </section>
  );
}
