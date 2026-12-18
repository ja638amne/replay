import { useEffect, useRef, useState, useCallback } from 'react';
import Toy3D, { TOY_KINDS } from './Toy3D';
import { playPop } from '../../lib/sound';

/**
 * Landing-hero playground: iridescent soap bubbles, each carrying a soft-3D toy, drift slowly and
 * bounce off the edges. Tap to burst: the film wobbles, splits into droplets that fall with gravity,
 * the toy drops out, and a "blup-blup" plays. New bubbles drift in from the edges forever.
 * Motion is driven by requestAnimationFrame on transforms (no React re-render per frame).
 */
const rand = (a, b) => a + Math.random() * (b - a);

function makeBubble(id, w, h, fromEdge) {
  const r = rand(30, 52);
  const speed = rand(8, 18);
  const angle = rand(0, Math.PI * 2);
  let x = rand(r, Math.max(r + 1, w - r)), y = rand(r, Math.max(r + 1, h - r));
  if (fromEdge) {
    const side = Math.floor(rand(0, 4));
    if (side === 0) x = -r; else if (side === 1) x = w + r; else if (side === 2) y = -r; else y = h + r;
  }
  return { id, r, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, wobble: rand(0, 6.28),
    toy: TOY_KINDS[Math.floor(rand(0, TOY_KINDS.length))], hue: Math.floor(rand(0, 360)), entering: fromEdge };
}

export default function BubbleField({ className = '', onPop }) {
  const wrapRef = useRef(null);
  const nodes = useRef(new Map());
  const state = useRef([]);
  const nextId = useRef(0);
  const [bubbles, setBubbles] = useState([]);
  const [bursts, setBursts] = useState([]);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const sync = () => setBubbles(state.current.map(({ id, r, toy, hue }) => ({ id, r, toy, hue })));

  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const { width: w, height: h } = el.getBoundingClientRect();
    state.current = Array.from({ length: w < 640 ? 6 : 10 }, () => makeBubble(nextId.current++, w, h, false));
    sync();
  }, []);

  useEffect(() => {
    const place = (b) => { const n = nodes.current.get(b.id); if (n) n.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0)`; };
    if (reduceMotion) { state.current.forEach(place); return; }
    let raf, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const el = wrapRef.current;
      if (el) {
        const w = el.clientWidth, h = el.clientHeight;
        for (const b of state.current) {
          if (b.popping) continue;
          b.wobble += dt;
          b.x += (b.vx + Math.sin(b.wobble) * 5) * dt;
          b.y += (b.vy + Math.cos(b.wobble * 0.7) * 5 - 2) * dt; // slight upward drift, like real bubbles
          if (b.entering) {
            if (b.x > b.r && b.x < w - b.r && b.y > b.r && b.y < h - b.r) b.entering = false;
            else { b.vx += Math.sign(w / 2 - b.x) * dt * 4; b.vy += Math.sign(h / 2 - b.y) * dt * 4; }
          } else {
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
            if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx); }
            if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
            if (b.y > h - b.r) { b.y = h - b.r; b.vy = -Math.abs(b.vy); }
          }
          place(b);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bubbles.length, reduceMotion]);

  const pop = useCallback((id) => {
    const b = state.current.find(x => x.id === id);
    if (!b || b.popping) return;
    b.popping = true;
    playPop(Math.min(1, (b.r - 30) / 22));
    nodes.current.get(id)?.classList.add('soap-burst');

    // Droplets fly off the rim, then fall with gravity.
    const n = 14;
    const drops = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + rand(-0.15, 0.15);
      const dist = b.r * rand(0.9, 1.6);
      return { dx: Math.cos(a) * dist, up: Math.sin(a) * dist, fall: Math.sin(a) * dist + rand(60, 130), s: rand(3, 7), sx: Math.cos(a) * b.r * 0.92, sy: Math.sin(a) * b.r * 0.92 };
    });
    const burstId = `${id}-${performance.now()}`;
    setBursts(list => [...list, { id: burstId, x: b.x, y: b.y, r: b.r, toy: b.toy, drops, spin: rand(-60, 60) }]);
    onPop?.();
    setTimeout(() => setBursts(list => list.filter(x => x.id !== burstId)), 1100);
    setTimeout(() => {
      const el = wrapRef.current; if (!el) return;
      state.current = [...state.current.filter(x => x.id !== id), makeBubble(nextId.current++, el.clientWidth, el.clientHeight, !reduceMotion)];
      nodes.current.delete(id);
      sync();
    }, 180);
  }, [onPop, reduceMotion]);

  return (
    <div ref={wrapRef} className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {bubbles.map(b => (
        <button key={b.id} tabIndex={-1} type="button" onPointerDown={() => pop(b.id)}
          ref={el => { if (el) { nodes.current.set(b.id, el); const s = state.current.find(x => x.id === b.id); if (s) el.style.transform = `translate3d(${s.x - s.r}px, ${s.y - s.r}px, 0)`; } }}
          className="soap absolute top-0 left-0" style={{ width: b.r * 2, height: b.r * 2, '--h': `${b.hue}deg` }}>
          <span className="soap-toy"><Toy3D kind={b.toy} size={b.r * 0.95} shadow={false} /></span>
        </button>
      ))}

      {bursts.map(p => (
        <span key={p.id} className="absolute pointer-events-none" style={{ left: p.x, top: p.y }}>
          <span className="soap-flash" style={{ width: p.r * 2, height: p.r * 2 }} />
          {p.drops.map((d, i) => (
            <span key={i} className="drop-x" style={{ '--sx': `${d.sx}px`, '--dx': `${d.dx}px` }}>
              <span className="drop-y" style={{ '--sy': `${d.sy}px`, '--up': `${d.up * 0.6}px`, '--fall': `${d.fall}px`, width: d.s, height: d.s }} />
            </span>
          ))}
          <span className="toy-fall" style={{ '--spin': `${p.spin}deg` }}><Toy3D kind={p.toy} size={p.r * 0.95} shadow={false} /></span>
        </span>
      ))}
    </div>
  );
}
