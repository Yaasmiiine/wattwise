import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Coins, PiggyBank, TrendingUp, Wallet, Zap } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, Meter, PageState } from '../components/ui.jsx';
import { ConsumptionChart, DeviceBreakdownChart } from '../components/charts.jsx';
import { AlertList, KpiCard, LivePower, RecommendationItem, TariffNote, TariffSteps, priceLabel, tierLabel } from '../components/widgets.jsx';
import { fmtDh, fmtKwh, fmtPct, pct, periodLabel } from '../utils/format.js';

export default function Dashboard() {
  const { period } = useOutletContext();
  const { data, loading, error, reload } = useApi(() => api.dashboard(period), [period]);

  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && <DashboardView data={data} period={period} />}
    </PageState>
  );
}

function DashboardView({ data, period }) {
  const { t } = useI18n();
  const { consumption: c, budget: b, alerts, recommendations, potentialSavings, tariff } = data;
  const change = c.changePct;
  const anomalyIds = alerts.filter((a) => a.deviceId).map((a) => a.deviceId);
  const budgetTone = b.status === 'ok' ? 'ok' : b.status === 'exceeded' ? 'critical' : 'warning';
  const per = c.granularity === 'month' ? 'dash.kpi.perMonth' : 'dash.kpi.perDay';

  return (
    <div className="stack">
      <div className="kpi-row">
        <KpiCard icon={Zap} label={t('dash.kpi.consumption', { period: periodLabel(period) })} value={fmtKwh(c.total, 0)} sub={t(per, { v: fmtKwh(c.total / c.points.length, 1) })} />
        <KpiCard icon={Coins} label={t('dash.kpi.cost')} value={fmtDh(c.cost)} sub={t('dash.kpi.price', { price: priceLabel(tariff.price), tier: tierLabel(t, tariff.appliedTier) })} />
        <KpiCard
          icon={TrendingUp}
          label={t('dash.kpi.change')}
          value={change == null ? '—' : fmtPct(change, 1)}
          sub={c.changeLabel}
          tone={change > 5 ? 'critical' : change < -2 ? 'good' : undefined}
          trend={change > 0 ? 'up' : change < 0 ? 'down' : undefined}
        />
        <KpiCard
          icon={Wallet}
          label={t('dash.kpi.budget')}
          value={fmtDh(b.remaining)}
          sub={t('dash.kpi.budgetSub', { pct: pct(b.pctSpent), forecast: fmtDh(b.forecastCost) })}
          tone={budgetTone === 'ok' ? 'good' : budgetTone}
        />
      </div>

      <div className="grid-main">
        <Card
          title={t('dash.chart.title')}
          subtitle={t(c.granularity === 'month' ? 'dash.chart.subMonth' : 'dash.chart.subDay', { period: periodLabel(period) })}
          actions={
            <Link to="/app/consommation" className="link">
              {t('common.details')} <ArrowRight size={14} />
            </Link>
          }
        >
          <ConsumptionChart points={c.points} />
        </Card>
        <LivePower />
      </div>

      <Card
        title={t('tariff.title')}
        subtitle={t('tariff.sub')}
        actions={
          <Link to="/app/budget" className="link">
            {t('nav.budget')} <ArrowRight size={14} />
          </Link>
        }
      >
        <TariffSteps tariff={tariff} compact />
        <TariffNote tariff={tariff} />
      </Card>

      <div className="grid-2">
        <Card
          title={t('dash.breakdown.title')}
          subtitle={t('dash.breakdown.sub', { period: periodLabel(period) })}
          actions={
            <Link to="/app/appareils" className="link">
              {t('nav.devices')} <ArrowRight size={14} />
            </Link>
          }
        >
          <DeviceBreakdownChart items={c.breakdown} anomalyIds={anomalyIds} />
          {anomalyIds.length > 0 && (
            <p className="legend-note">
              <span className="swatch" style={{ '--c': '#f5a524' }} /> {t('dash.anomalyLegend')}
            </p>
          )}
        </Card>

        <div className="stack">
          <Card
            title={t('dash.alerts.title')}
            actions={
              <Link to="/app/insights" className="link">
                {t('nav.insights')} <ArrowRight size={14} />
              </Link>
            }
          >
            <AlertList alerts={alerts} />
          </Card>
          <Card title={t('dash.budget.title')}>
            <div className="budget-mini">
              <div className="budget-mini-row">
                <span>
                  {t('dash.budget.spent')} <strong>{fmtDh(b.spent)}</strong>
                </span>
                <span className="muted">{t('dash.budget.of', { v: fmtDh(b.monthlyDh) })}</span>
              </div>
              <Meter value={b.spent} max={b.monthlyDh} tone={budgetTone} label={t('dash.budget.title')} />
              <p className="muted small">
                {t('dash.budget.forecast')} <strong className={b.pctForecast >= 100 ? 'neg' : ''}>{fmtDh(b.forecastCost)}</strong> {t('dash.budget.forecastPct', { pct: pct(b.pctForecast) })}
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Card
        title={t('dash.recs.title')}
        subtitle={
          <>
            <PiggyBank size={14} aria-hidden="true" /> {t('dash.recs.savings')}{' '}
            <strong className="pos">
              {fmtDh(potentialSavings.dhMonth)} {t('common.perMonth')}
            </strong>{' '}
            ({fmtKwh(potentialSavings.kwhMonth, 0)})
          </>
        }
        actions={
          <Link to="/app/recommandations" className="link">
            {t('dash.recs.all')} <ArrowRight size={14} />
          </Link>
        }
      >
        <div className="rec-grid">
          {recommendations.map((r) => (
            <RecommendationItem key={r.id} rec={r} compact />
          ))}
        </div>
      </Card>
    </div>
  );
}
