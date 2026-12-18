import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error:   { icon: AlertCircle,  bg: '#FEF3F2', border: '#FECDCA', color: 'var(--danger)' },
  success: { icon: CheckCircle2, bg: '#ECFDF3', border: '#ABEFC6', color: 'var(--success)' },
  info:    { icon: Info,         bg: 'var(--butter-soft)', border: '#F5DC8E', color: 'var(--butter-deep)' },
};

export default function Alert({ type = 'info', children, className = '' }) {
  if (!children) return null;
  const s = STYLES[type] || STYLES.info;
  const Icon = s.icon;
  return (
    <div role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 text-sm px-3.5 py-3 ${className}`}
      style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 'var(--radius-md)', color: s.color }}>
      <Icon size={16} className="mt-0.5 flex-shrink-0" />
      <div className="min-w-0" style={{ color: 'var(--brown)' }}>{children}</div>
    </div>
  );
}
