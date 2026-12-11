import { useEffect, useState } from 'react';
import { AlertOctagon, AlertTriangle, CalendarClock, CheckCircle2, Coins, Target, Wallet } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, Meter, PageState } from '../components/ui.jsx';
import { BudgetChart, C, ChartLegend } from '../components/charts.jsx';
import { KpiCard, TariffNote, TariffSteps, tierLabel } from '../components/widgets.jsx';
import { currency, currentMonthLabel, fmtDh, fmtKwh, fmtNum, pct } from '../utils/format.js';

const STATUS = {
  ok: { icon: CheckCircle2, tone: 'ok', key: 'bud.ok' },
  warning: { icon: AlertTriangle, tone: 'warning', key: 'bud.warning' },
  forecast_over: { icon: AlertTriangle, tone: 'warning', key: 'bud.forecast' },
  exceeded: { icon: AlertOctagon, tone: 'critical', key: 'bud.exceeded' },
};

export default function Budget() {
  const { data, loading, error, reload, setData } = useApi(() => api.budget(), []);
  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && <BudgetView data={data} onSaved={setData} />}
    </PageState>
  );
}

function BudgetView({ data, onSaved }) {
  const { t } = useI18n();
  const b = data.budget;
  const tariff = data.tariff;
  const [form, setForm] = useState({ monthlyDh: String(b.monthlyDh), alertPercent: String(b.alertPercent) });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ monthlyDh: String(b.monthlyDh), alertPercent: String(b.alertPercent) });
  }, [b.monthlyDh, b.alertPercent]);

  const s = STATUS[b.status] || STATUS.ok;
  const StatusIcon = s.icon;
  const statusText = t(`${s.key}.text`, {
    forecast: fmtDh(b.forecastCost),
    over: fmtDh(b.forecastCost - b.monthlyDh),
    pct: pct(Math.max(b.pctSpent, b.pctForecast)),
    threshold: pct(b.alertPercent),
    spent: fmtDh(b.spent),
    budget: fmtDh(b.monthlyDh),
  });

  const save = async (e) => {
    e.preventDefault();
    const m = Number(form.monthlyDh);
    const a = Number(form.alertPercent);
    const errs = {};
    if (!(m >= 10 && m <= 100000)) errs.monthlyDh = t('bud.v.amount', { cur: currency() });
    if (!(a >= 50 && a <= 100)) errs.alertPercent = t('bud.v.alert');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setMsg('');
    try {
      const r = await api.saveBudget({ monthlyDh: m, alertPercent: a });
      onSaved(r);
      setMsg(t('bud.form.saved'));
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setErrors(err.details || {});
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className={`status-banner status-${s.tone}`} role="status">
        <StatusIcon size={22} aria-hidden="true" />
        <div>
          <strong>{t(`${s.key}.title`)}</strong>
          <p>{statusText}</p>
        </div>
      </div>

      <div className="kpi-row">
        <KpiCard icon={Wallet} label={t('bud.kpi.budget')} value={fmtDh(b.monthlyDh)} sub={currentMonthLabel()} />
        <KpiCard icon={Coins} label={t('bud.kpi.spent')} value={fmtDh(b.spent)} sub={`${pct(b.pctSpent)} · ${fmtKwh(b.mtdKwh, 0)}`} tone={b.pctSpent >= 100 ? 'critical' : undefined} />
        <KpiCard
          icon={Target}
          label={t('bud.kpi.forecast')}
          value={fmtDh(b.forecastCost)}
          sub={t('bud.kpi.forecastSub', { pct: pct(b.pctForecast), kwh: fmtKwh(b.forecastKwh, 0) })}
          tone={b.pctForecast >= 100 ? 'critical' : b.pctForecast >= b.alertPercent ? 'warning' : 'good'}
        />
        <KpiCard
          icon={CalendarClock}
          label={t('bud.kpi.allowance')}
          value={t('bud.kpi.allowanceVal', { v: fmtDh(b.dailyAllowance, 1) })}
          sub={t('bud.kpi.allowanceSub', { d: b.dayOfMonth, n: b.daysInMonth, v: fmtDh(b.remaining) })}
        />
      </div>

      <Card title={t('tariff.title')} subtitle={t('tariff.sub')}>
        <TariffSteps tariff={tariff} />
        <TariffNote tariff={tariff} />
      </Card>

      <div className="grid-main">
        <Card title={t('bud.chart.title')} subtitle={`${t('bud.chart.sub')} (${currency()})`}>
          <ChartLegend
            items={[
              { label: t('bud.legend.cumulative'), color: C.series1 },
              { label: t('bud.legend.projection'), color: C.series2, dashed: true },
              { label: `${t('bud.legend.budget')} ${fmtDh(b.monthlyDh)}`, color: C.critical, dashed: true },
            ]}
          />
          <BudgetChart daily={b.daily} budget={b.monthlyDh} />
        </Card>

        <Card title={t('bud.form.title')}>
          <form className="form" onSubmit={save} noValidate>
            <label className="field">
              <span>{t('bud.form.amount', { cur: currency() })}</span>
              <input type="number" min="10" max="100000" inputMode="numeric" value={form.monthlyDh} onChange={(e) => setForm({ ...form, monthlyDh: e.target.value })} aria-invalid={!!errors.monthlyDh} />
              {errors.monthlyDh && <small className="field-error">{errors.monthlyDh}</small>}
            </label>
            <label className="field">
              <span>
                {t('bud.form.alert')} <strong>{pct(Number(form.alertPercent))}</strong>
              </span>
              <input type="range" min="50" max="100" step="5" value={form.alertPercent} onChange={(e) => setForm({ ...form, alertPercent: e.target.value })} />
              {errors.alertPercent && <small className="field-error">{errors.alertPercent}</small>}
              <small className="muted">{t('bud.form.alertHint')}</small>
            </label>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? t('bud.form.saving') : t('bud.form.save')}
            </button>
            {msg && (
              <p className="form-msg" role="status">
                {msg}
              </p>
            )}
          </form>

          <div className="budget-progress">
            <div className="budget-mini-row">
              <span>{t('bud.progress.spent')}</span>
              <span>
                {fmtDh(b.spent)} / {fmtDh(b.monthlyDh)}
              </span>
            </div>
            <Meter value={b.spent} max={b.monthlyDh} tone={s.tone} label={t('bud.progress.spent')} />
          </div>
        </Card>
      </div>

      <Card title={t('tariff.how')} subtitle={tariff.method}>
        <div className="table-wrap">
          <table className="table compact">
            <thead>
              <tr>
                <th>{t('tariff.col.tier')}</th>
                <th className="num">{t('tariff.col.price')}</th>
              </tr>
            </thead>
            <tbody>
              {tariff.tiers.map((tier, i) => {
                const applied = i === tariff.appliedTier.index;
                return (
                  <tr key={i} className={applied ? 'row-applied' : ''}>
                    <td>
                      {tierLabel(t, tier)}
                      {applied && <span className="applied-badge">{t('tariff.applied')}</span>}
                    </td>
                    <td className="num">
                      {fmtNum(tier.price, 4)} {currency()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>
          {tariff.note} {t('tariff.disclaimer')}
        </p>
      </Card>
    </div>
  );
}
