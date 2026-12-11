import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CalendarRange, Coins, TrendingUp, Zap } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, PageState, SegmentedControl } from '../components/ui.jsx';
import { C, ChartLegend, ConsumptionChart, DeviceBreakdownChart } from '../components/charts.jsx';
import { KpiCard } from '../components/widgets.jsx';
import { categoryLabel, fmtDh, fmtKwh, fmtNum, fmtPct, fullLabel, pct, periodLabel } from '../utils/format.js';

export default function Consumption() {
  const { t } = useI18n();
  const { period } = useOutletContext();
  const { data, loading, error, reload } = useApi(() => api.consumption(period), [period]);
  const [view, setView] = useState('device');
  const [showTable, setShowTable] = useState(false);

  const byCategory = useMemo(() => {
    if (!data) return [];
    const map = {};
    for (const d of data.breakdown) {
      map[d.category] ??= { id: d.category, name: categoryLabel(d.category), kwh: 0, cost: 0, share: 0 };
      map[d.category].kwh += d.kwh;
      map[d.category].cost += d.cost;
      map[d.category].share += d.share;
    }
    return Object.values(map).sort((a, b) => b.kwh - a.kwh);
  }, [data]);

  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && (
        <div className="stack">
          <div className="kpi-row">
            <KpiCard icon={Zap} label={t('cons.kpi.total')} value={fmtKwh(data.total, 0)} sub={periodLabel(period)} />
            <KpiCard icon={Coins} label={t('cons.kpi.cost')} value={fmtDh(data.cost)} sub={t('cons.kpi.costSub')} />
            <KpiCard
              icon={TrendingUp}
              label={t('cons.kpi.change')}
              value={data.changePct == null ? '—' : fmtPct(data.changePct, 1)}
              sub={data.changeLabel}
              tone={data.changePct > 5 ? 'critical' : data.changePct < -2 ? 'good' : undefined}
              trend={data.changePct > 0 ? 'up' : data.changePct < 0 ? 'down' : undefined}
            />
            <KpiCard
              icon={CalendarRange}
              label={data.granularity === 'month' ? t('cons.kpi.avgMonth') : t('cons.kpi.avgDay')}
              value={fmtKwh(data.total / data.points.length, 1)}
              sub={data.previousTotal != null ? t('cons.kpi.prev', { v: fmtKwh(data.previousTotal, 0) }) : t('cons.kpi.partial')}
            />
          </div>

          <Card
            title={t('dash.chart.title')}
            subtitle={data.granularity === 'month' ? t('cons.chart.subMonth') : t('cons.chart.subDay')}
            actions={
              <button className="btn btn-ghost btn-sm" onClick={() => setShowTable((s) => !s)} aria-pressed={showTable}>
                {showTable ? t('cons.showChart') : t('cons.showTable')}
              </button>
            }
          >
            {data.previousTotal != null && !showTable && (
              <ChartLegend
                items={[
                  { label: t('cons.legend.current'), color: C.series1 },
                  { label: t('cons.legend.previous'), color: C.series2, dashed: true },
                ]}
              />
            )}
            {showTable ? (
              <div className="table-wrap" style={{ maxHeight: 360 }}>
                <table className="table compact">
                  <thead>
                    <tr>
                      <th>{data.granularity === 'month' ? t('cons.col.month') : t('cons.col.day')}</th>
                      <th className="num">{t('cons.col.consumption')}</th>
                      <th className="num">{t('cons.col.cost')}</th>
                      {data.previousTotal != null && <th className="num">{t('cons.col.previous')}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data.points.map((p) => (
                      <tr key={p.key}>
                        <td>
                          {fullLabel(p.key)}
                          {p.partial ? ` ${t('cons.inProgress')}` : ''}
                        </td>
                        <td className="num">{fmtKwh(p.kwh, 2)}</td>
                        <td className="num">{fmtDh(p.cost, 2)}</td>
                        {data.previousTotal != null && <td className="num">{fmtKwh(p.previousKwh, 2)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <ConsumptionChart points={data.points} showPrevious={data.previousTotal != null} height={320} />
            )}
          </Card>

          <div className="grid-2">
            <Card
              title={t('cons.breakdown')}
              subtitle={periodLabel(period)}
              actions={
                <SegmentedControl
                  label={t('cons.groupBy')}
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'device', label: t('cons.byDevice') },
                    { value: 'category', label: t('cons.byCategory') },
                  ]}
                />
              }
            >
              <DeviceBreakdownChart items={view === 'device' ? data.breakdown : byCategory} />
            </Card>

            <Card title={t('cons.detail.title')} subtitle={t('cons.detail.sub')}>
              <div className="table-wrap" style={{ maxHeight: 380 }}>
                <table className="table compact">
                  <thead>
                    <tr>
                      <th>{t('cons.col.device')}</th>
                      <th className="num">{t('cons.col.kwh')}</th>
                      <th className="num">{t('cons.col.cost2')}</th>
                      <th className="num">{t('cons.col.share')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.breakdown.map((d) => (
                      <tr key={d.id}>
                        <td>
                          {d.name}
                          <div className="muted small">{categoryLabel(d.category)}</div>
                        </td>
                        <td className="num">{fmtNum(d.kwh, 1)}</td>
                        <td className="num">{fmtDh(d.cost)}</td>
                        <td className="num">{pct(d.share, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          <p className="muted small">{data.tariff.note}</p>
        </div>
      )}
    </PageState>
  );
}
