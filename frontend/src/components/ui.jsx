import { useEffect, useRef } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, FlaskConical, Loader2, RefreshCw, X } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';

export function Logo({ size = 32, withText = true }) {
  return (
    <span className="logo" dir="ltr">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="ww-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#35C2D1" />
            <stop offset="1" stopColor="#1677C8" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#0b1a2b" stroke="rgba(53,194,209,.35)" />
        <path d="M36 8 16 36h14l-4 20 22-30H34z" fill="url(#ww-g)" />
      </svg>
      {withText && (
        <span className="logo-text">
          Watt<span>Wise</span>
        </span>
      )}
    </span>
  );
}

export function DemoBadge({ compact = false }) {
  const { t } = useI18n();
  return (
    <span className="demo-badge" title={t('demo.title')}>
      <FlaskConical size={14} aria-hidden="true" />
      {compact ? t('demo.short') : t('demo.badge')}
    </span>
  );
}

export function Card({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

const SEVERITY_ICON = { critical: AlertOctagon, warning: AlertTriangle, ok: CheckCircle2 };

export function SeverityBadge({ severity }) {
  const { t } = useI18n();
  const key = SEVERITY_ICON[severity] ? severity : 'warning';
  const Icon = SEVERITY_ICON[key];
  return (
    <span className={`sev sev-${key}`}>
      <Icon size={14} aria-hidden="true" />
      {t(`sev.${key}`)}
    </span>
  );
}

export function Loader({ label }) {
  const { t } = useI18n();
  return (
    <div className="state" role="status">
      <Loader2 className="spin" size={26} aria-hidden="true" />
      <p>{label || t('state.loading')}</p>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="state state-error" role="alert">
      <AlertTriangle size={26} aria-hidden="true" />
      <p>{error?.message || t('state.error')}</p>
      {onRetry && (
        <button className="btn btn-ghost" onClick={() => onRetry()}>
          <RefreshCw size={16} aria-hidden="true" /> {t('state.retry')}
        </button>
      )}
    </div>
  );
}

export function PageState({ loading, error, onRetry, children }) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading) return <Loader />;
  return children;
}

export function Modal({ title, onClose, children, width = 520 }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('.modal-head ~ * input, .modal-head ~ * select, .modal-head ~ * button, .modal-head ~ button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} ref={ref}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('modal.close')}>
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function SegmentedControl({ value, onChange, options, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'active' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Barre de progression avec états normal / attention / dépassé. */
export function Meter({ value, max = 100, tone = 'ok', label }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`meter meter-${tone}`} role="meter" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Insère une valeur en gras dans un texte traduit contenant {name}. */
export function WithStrong({ text, token = '{name}', value }) {
  const [before, after] = text.split(token);
  return (
    <>
      {before}
      <strong>{value}</strong>
      {after}
    </>
  );
}
