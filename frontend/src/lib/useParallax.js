import { useCallback, useRef } from 'react';

/**
 * Mouse-follow depth: writes --mx / --my (-0.5..0.5) on the element so children with
 * `.parallax` can shift slightly (CSS does the movement, so there is no React re-render per mouse move).
 */
export default function useParallax() {
  const ref = useRef(null);
  const raf = useRef(0);
  const onMouseMove = useCallback((e) => {
    const el = ref.current; if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty('--my', ((clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  }, []);
  const onMouseLeave = useCallback(() => {
    const el = ref.current; if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.setProperty('--mx', '0'); el.style.setProperty('--my', '0');
  }, []);
  return { ref, onMouseMove, onMouseLeave };
}
