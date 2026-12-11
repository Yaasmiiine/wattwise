import { useState } from 'react';
import { Check, Lightbulb, PiggyBank, RotateCcw } from 'lucide-react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useApi } from '../utils/useApi.js';
import { Card, PageState, SegmentedControl } from '../components/ui.jsx';
import { KpiCard, RecommendationItem } from '../components/widgets.jsx';
import { fmtDh, fmtKwh } from '../utils/format.js';

const DONE_KEY = 'wattwise_done_recs';

export default function Recommendations() {
  const { data, loading, error, reload } = useApi(() => api.recommendations(), []);
  const [filter, setFilter] = useState('all');
  const [done, setDone] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const toggle = (id) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    localStorage.setItem(DONE_KEY, JSON.stringify(next));
  };

  return (
    <PageState loading={loading && !data} error={error} onRetry={reload}>
      {data && <RecView data={data} filter={filter} setFilter={setFilter} done={done} toggle={toggle} />}
    </PageState>
  );
}

function RecView({ data, filter, setFilter, done, toggle }) {
  const { t } = useI18n();
  const recs = data.recommendations.filter((r) => filter === 'all' || r.priority === filter);
  const applied = data.recommendations.filter((r) => done.includes(r.id));
  const appliedDh = applied.reduce((s, r) => s + r.savingsDhMonth, 0);

  return (
    <div className="stack">
      <div className="kpi-row kpi-row-3">
        <KpiCard icon={PiggyBank} label={t('rec.kpi.savings')} value={`${fmtDh(data.totalSavingsDhMonth)} ${t('common.perMonth')}`} sub={t('rec.kpi.savingsSub', { kwh: fmtKwh(data.totalSavingsKwhMonth, 0) })} tone="good" />
        <KpiCard icon={Lightbulb} label={t('rec.kpi.count')} value={data.recommendations.length} sub={t('rec.kpi.countSub', { n: data.recommendations.filter((r) => r.priority === 'high').length })} />
        <KpiCard icon={Check} label={t('rec.kpi.applied')} value={`${applied.length} / ${data.recommendations.length}`} sub={appliedDh > 0 ? t('rec.kpi.appliedSub', { v: fmtDh(appliedDh) }) : t('rec.kpi.appliedHint')} />
      </div>

      <Card
        title={t('rec.title')}
        subtitle={t('rec.sub')}
        actions={
          <SegmentedControl
            label={t('rec.filter')}
            value={filter}
            onChange={setFilter}
            options={['all', 'high', 'medium', 'low'].map((v) => ({ value: v, label: t(`rec.f.${v}`) }))}
          />
        }
      >
        {recs.length === 0 ? (
          <p className="muted empty">{t('rec.empty')}</p>
        ) : (
          <div className="rec-list">
            {recs.map((r) => (
              <div key={r.id} className={`rec-row ${done.includes(r.id) ? 'done' : ''}`}>
                <RecommendationItem rec={r} />
                <button className={`btn btn-sm ${done.includes(r.id) ? 'btn-success' : 'btn-ghost'}`} onClick={() => toggle(r.id)} aria-pressed={done.includes(r.id)}>
                  {done.includes(r.id) ? (
                    <>
                      <RotateCcw size={14} /> {t('rec.undo')}
                    </>
                  ) : (
                    <>
                      <Check size={14} /> {t('rec.apply')}
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="muted small" style={{ marginTop: 16 }}>
          {t('rec.note')}
        </p>
      </Card>
    </div>
  );
}
