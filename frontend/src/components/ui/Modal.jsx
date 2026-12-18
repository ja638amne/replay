import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Accessible modal dialog: closes on Escape / backdrop click, locks page scroll,
 * and moves focus into the dialog when opened.
 */
export default function Modal({ title, description, onClose, children, footer, size = 'md' }) {
  const panelRef   = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose; // callers usually pass an inline function; keep the latest without re-running the effect

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current?.(); };
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector('.modal-body input, .modal-body select, .modal-body textarea')?.focus();
    return () => { document.body.style.overflow = prevOverflow; document.removeEventListener('keydown', onKey); };
  }, []);

  const width = size === 'lg' ? 'max-w-2xl' : size === 'sm' ? 'max-w-sm' : 'max-w-lg';

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" role="presentation">
      <div className="absolute inset-0" style={{ background: 'rgba(42,31,23,0.45)' }} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog" aria-modal="true" aria-labelledby="modal-title"
        className={`relative w-full ${width} max-h-[92vh] overflow-y-auto shadow-piecen-lg`}
        style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)' }}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b" style={{ borderColor: 'var(--line)' }}>
          <div>
            <h2 id="modal-title" className="text-lg font-semibold">{title}</h2>
            {description && <p className="text-sm mt-0.5 mb-0" style={{ color: 'var(--brown-mid)' }}>{description}</p>}
          </div>
          <button onClick={onClose} className="btn-ghost px-2 -mr-2" aria-label="Close dialog"><X size={18} /></button>
        </div>
        <div className="modal-body px-6 py-5">{children}</div>
        {footer && <div className="px-6 py-4 border-t flex justify-end gap-2" style={{ borderColor: 'var(--line)', background: 'var(--milk)' }}>{footer}</div>}
      </div>
    </div>
  );
}
