import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Info, Search, Sparkles, Wrench } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, PageState, SeverityBadge } from '../components/ui.jsx';
import { AnomalyChart, ConsumptionChart } from '../components/charts.jsx';
import { RecommendationItem, priceLabel } from '../components/widgets.jsx';
import { fmtDh, fmtKwh, fullLabel } from '../utils/format.js';

export default function Insights() {
  const { t } = useI18n();
  const { data, loading, error, reload } = useApi(() => api.insights(), []);

  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && (
        <div className="stack">
          <div className="insight-banner">
            <Sparkles size={20} aria-hidden="true" />
            <div>
              <strong>{t('ins.banner.title')}</strong>
              <p>
                {data.anomalies.length === 0 ? t('ins.banner.none') : data.anomalies.length === 1 ? t('ins.banner.one') : t('ins.banner.many', { n: data.anomalies.length })}{' '}
                {t('ins.banner.forecast', { kwh: fmtKwh(data.forecast.kwh, 0), cost: fmtDh(data.forecast.cost), price: priceLabel(data.tariff.price) })}
              </p>
            </div>
          </div>

          {data.anomalies.length === 0 && (
            <Card>
              <div className="state">
                <CheckCircle2 size={28} className="pos" aria-hidden="true" />
                <p>{t('ins.allGood')}</p>
              </div>
            </Card>
          )}

          {data.anomalies.map((a) => (
            <Card key={a.id} className={`anomaly-card anomaly-${a.severity}`}>
              <div className="anomaly-head">
                <SeverityBadge severity={a.severity} />
                <h2>{a.title}</h2>
                <span className="anomaly-pct" dir="ltr">
                  +{a.increasePct}%
                </span>
              </div>

              <div className="anomaly-body">
                <div className="anomaly-chart">
                  <p className="card-sub">{a.type === 'device' ? t('ins.chart.device') : t('ins.chart.total')}</p>
                  {a.history ? (
                    <AnomalyChart points={a.history.points} baseline={a.history.baseline} since={a.since} />
                  ) : (
                    <ConsumptionChart points={data.totalHistory.map((p) => ({ key: p.date, kwh: p.kwh, cost: null }))} height={240} />
                  )}
                  {a.history && (
                    <div className="legend-row">
                      <p className="legend-note">
                        <span className="swatch" style={{ '--c': '#f5a524' }} /> {t('ins.legend.unusual', { date: fullLabel(a.since) })}
                      </p>
                      <p className="legend-note">
                        <span className="swatch dashed" style={{ '--c': '#c9d7e6', width: 16, height: 3 }} /> {t('ins.legend.usual', { v: fmtKwh(a.history.baseline, 2) })}
                      </p>
                    </div>
                  )}
                </div>

                <div className="anomaly-explain">
                  <h3>
                    <Info size={16} aria-hidden="true" /> {t('ins.explain')}
                  </h3>
                  <p>{a.explanation}</p>
                  <div className="compare">
                    <div>
                      <small>{t('ins.usually')}</small>
                      <strong>
                        {fmtKwh(a.baselineAvg, 2)}
                        {t('common.perDay')}
                      </strong>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" />
                    <div>
                      <small>{t('ins.recently')}</small>
                      <strong className="neg">
                        {fmtKwh(a.recentAvg, 2)}
                        {t('common.perDay')}
                      </strong>
                    </div>
                  </div>

                  {a.possibleCauses.length > 0 && (
                    <>
                      <h3>
                        <Search size={16} aria-hidden="true" /> {t('ins.causes')}
                      </h3>
                      <ul className="causes">
                        {a.possibleCauses.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p className="rule">
                    <strong>{t('ins.rule')}</strong> {a.rule}
                  </p>
                </div>
              </div>

              {a.recommendation && (
                <div className="anomaly-rec">
                  <h3>
                    <Wrench size={16} aria-hidden="true" /> {t('ins.action')}
                  </h3>
                  <RecommendationItem rec={a.recommendation} />
                </div>
              )}
            </Card>
          ))}

          <Card title={t('ins.how.title')}>
            <ul className="method">
              <li>
                <strong>{t('ins.how.detection')}</strong> {data.method}
              </li>
              <li>
                <strong>{t('ins.how.forecast')}</strong> {data.forecast.method}
              </li>
              <li>
                <strong>{t('ins.how.price')}</strong> {data.tariff.method}
              </li>
              <li>
                <strong>{t('ins.how.data')}</strong> {t('ins.how.dataText')}
              </li>
            </ul>
            <Link to="/app/recommandations" className="link">
              {t('ins.seeAll')} <ArrowRight size={14} />
            </Link>
          </Card>
        </div>
      )}
    </PageState>
  );
}
