import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, CalendarRange, Gauge, Layers, Tag, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { Card, SeverityBadge } from './ui.jsx';
import { Sparkline } from './charts.jsx';
import { currency, fmtDh, fmtKwh, fmtNum, fmtW, priorityLabel } from '../utils/format.js';

export function KpiCard({ icon: Icon, label, value, sub, tone, trend }) {
  return (
    <div className={`kpi ${tone ? `kpi-${tone}` : ''}`}>
      <div className="kpi-head">
        <span className="kpi-icon">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="kpi-label">{label}</span>
      </div>
      <strong className="kpi-value">{value}</strong>
      {sub && (
        <span className={`kpi-sub ${trend ? `trend-${trend}` : ''}`}>
          {trend === 'up' && <TrendingUp size={14} aria-hidden="true" />}
          {trend === 'down' && <TrendingDown size={14} aria-hidden="true" />}
          {sub}
        </span>
      )}
    </div>
  );
}

/** Libellé d'une tranche : « 311 – 510 kWh » ou « plus de 510 kWh ». */
export function tierLabel(t, tier) {
  return tier.upTo == null ? t('tariff.above', { from: fmtNum(tier.from - 1, 0) }) : t('tariff.range', { from: fmtNum(tier.from, 0), to: fmtNum(tier.upTo, 0) });
}

export const priceLabel = (p) => `${fmtNum(p, 4)} ${currency()}/kWh`;

/**
 * Prix du kWh : consommation moyenne → consommation mensuelle prévue → tranche applicable → prix.
 */
export function TariffSteps({ tariff, compact = false }) {
  const { t } = useI18n();
  const steps = [
    { icon: Gauge, label: t('tariff.step.avg'), value: `${fmtKwh(tariff.avgDailyKwh, 1)}${t('common.perDay')}`, sub: t('tariff.step.avgSub', { days: tariff.avgDays }) },
    { icon: CalendarRange, label: t('tariff.step.projected'), value: fmtKwh(tariff.projectedKwh, 0), sub: t('tariff.step.projectedSub') },
    { icon: Layers, label: t('tariff.step.tier'), value: tierLabel(t, tariff.appliedTier), sub: null },
    { icon: Tag, label: t('tariff.step.price'), value: priceLabel(tariff.price), sub: t('tariff.step.priceSub'), highlight: true },
  ];
  return (
    <div className={`tariff-steps ${compact ? 'compact' : ''}`}>
      {steps.map((s, i) => (
        <div key={s.label} className={`tariff-step ${s.highlight ? 'highlight' : ''}`}>
          <span className="tariff-step-icon">
            <s.icon size={16} aria-hidden="true" />
          </span>
          <div>
            <small>{s.label}</small>
            <strong dir="auto">{s.value}</strong>
            {s.sub && !compact && <span>{s.sub}</span>}
          </div>
          {i < steps.length - 1 && <ArrowRight className="tariff-arrow" size={16} aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}

export function TariffNote({ tariff }) {
  const { t } = useI18n();
  if (tariff.lowerTier && tariff.lowerTier.kwhAbove <= tariff.projectedKwh * 0.15) {
    return (
      <p className="tariff-note warn">
        {t('tariff.nearLower', { kwh: fmtNum(tariff.lowerTier.kwhAbove, 0), threshold: fmtNum(tariff.lowerTier.upTo, 0), price: priceLabel(tariff.lowerTier.price) })}
      </p>
    );
  }
  if (tariff.kwhToNextTier != null) return <p className="tariff-note">{t('tariff.next', { kwh: fmtNum(tariff.kwhToNextTier, 0) })}</p>;
  return null;
}

/** Puissance instantanée simulée, actualisée toutes les 5 secondes. */
export function LivePower() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(false);
  const timer = useRef();

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await api.live();
        if (!alive) return;
        setData(r);
        setError(false);
        setHistory((h) => [...h.slice(-29), { t: r.timestamp, w: r.totalW }]);
      } catch {
        if (alive) setError(true);
      }
    };
    tick();
    timer.current = setInterval(() => {
      if (!document.hidden) tick();
    }, 5000);
    return () => {
      alive = false;
      clearInterval(timer.current);
    };
  }, []);

  return (
    <Card
      title={
        <span className="live-title">
          <span className={`pulse ${error ? 'off' : ''}`} aria-hidden="true" /> {t('live.title')}
        </span>
      }
      subtitle={t('live.sub')}
      className="live-card"
    >
      <div className="live-value">
        <Activity size={20} aria-hidden="true" />
        <strong dir="ltr">{data ? fmtW(data.totalW) : '…'}</strong>
      </div>
      {history.length > 1 && <Sparkline data={history} />}
      {data && (
        <ul className="live-list">
          {data.devices.slice(0, 5).map((d) => (
            <li key={d.id}>
              <span>{d.name}</span>
              <span dir="ltr">{fmtW(d.watts)}</span>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="muted small">{t('live.unavailable')}</p>}
    </Card>
  );
}

export function AlertList({ alerts }) {
  const { t } = useI18n();
  if (!alerts.length) return <p className="muted">{t('alerts.empty')}</p>;
  const target = (a) => (a.kind === 'budget' || a.kind === 'tariff' ? '/app/budget' : '/app/insights');
  return (
    <ul className="alert-list">
      {alerts.map((a) => (
        <li key={a.id} className={`alert-item alert-${a.severity}`}>
          <SeverityBadge severity={a.severity} />
          <div>
            <strong>{a.title}</strong>
            <p>{a.message}</p>
          </div>
          <Link to={target(a)} className="icon-btn" aria-label={t('alerts.details')}>
            <ArrowRight size={16} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function RecommendationItem({ rec, compact = false }) {
  const { t } = useI18n();
  return (
    <article className={`rec rec-${rec.priority}`}>
      <div className="rec-main">
        <span className={`prio prio-${rec.priority}`}>{priorityLabel(rec.priority)}</span>
        <h3>{rec.title}</h3>
        {!compact && <p>{rec.description}</p>}
        <p className="rec-reason">{rec.reason}</p>
      </div>
      {rec.savingsDhMonth > 0 && (
        <div className="rec-save">
          <strong>−{fmtDh(rec.savingsDhMonth)}</strong>
          <span>
            {t('common.perMonth')} · {fmtKwh(rec.savingsKwhMonth, 0)}
          </span>
        </div>
      )}
    </article>
  );
}
