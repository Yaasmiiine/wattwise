import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../i18n/index.jsx';
import { axisLabel, fmtDh, fmtKwh, fmtNum, fullLabel, pct } from '../utils/format.js';

// Palette des graphiques validée (contraste + daltonisme) sur la surface sombre #132a44.
export const C = {
  series1: '#22a8b6', // cyan — série principale
  series2: '#9887ef', // violet — comparaison / prévision
  warning: '#f5a524',
  critical: '#ef5350',
  grid: 'rgba(159,179,200,0.12)',
  axis: '#8ba2bb',
  surface: '#132a44',
};

const axisProps = {
  stroke: C.axis,
  tick: { fill: C.axis, fontSize: 12 },
  tickLine: false,
  axisLine: false,
};

/** Les graphiques restent orientés de gauche à droite (axe du temps), même en arabe. */
function ChartBox({ height, children }) {
  return (
    <div className="chart-box" dir="ltr" style={{ width: '100%', height }}>
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}

function TooltipBox({ title, rows }) {
  const { dir } = useI18n();
  return (
    <div className="chart-tooltip" dir={dir}>
      <p className="chart-tooltip-title">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="chart-tooltip-row">
          {r.color && <span className="dot" style={{ background: r.color }} />}
          <span className="lbl">{r.label}</span>
          <span className="val" dir="ltr">
            {r.value}
          </span>
        </p>
      ))}
    </div>
  );
}

export function ChartLegend({ items }) {
  return (
    <ul className="chart-legend">
      {items.map((it) => (
        <li key={it.label}>
          <span className={`swatch ${it.dashed ? 'dashed' : ''}`} style={{ '--c': it.color }} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** Évolution de la consommation (aire) + période précédente en option (ligne pointillée). */
export function ConsumptionChart({ points, showPrevious = false, height = 280 }) {
  const { t } = useI18n();
  const monthly = points[0]?.key.length === 7;
  return (
    <ChartBox height={height}>
      <AreaChart data={points} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="fill-kwh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.series1} stopOpacity={0.35} />
            <stop offset="100%" stopColor={C.series1} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="key" {...axisProps} tickFormatter={axisLabel} minTickGap={18} />
        <YAxis {...axisProps} width={56} tickFormatter={(v) => fmtNum(v, 0)} unit=" kWh" />
        <Tooltip
          cursor={{ stroke: C.axis, strokeDasharray: '3 3' }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <TooltipBox
                title={fullLabel(label) + (payload[0].payload.partial ? t('tt.inProgress') : '')}
                rows={[
                  { label: t('tt.consumption'), value: fmtKwh(payload[0].payload.kwh, monthly ? 0 : 2), color: C.series1 },
                  ...(payload[0].payload.cost != null ? [{ label: t('tt.cost'), value: fmtDh(payload[0].payload.cost, monthly ? 0 : 2) }] : []),
                  ...(showPrevious && payload[0].payload.previousKwh != null
                    ? [{ label: t('tt.previous'), value: fmtKwh(payload[0].payload.previousKwh, 2), color: C.series2 }]
                    : []),
                ]}
              />
            ) : null
          }
        />
        {showPrevious && (
          <Area
            type="monotone"
            dataKey="previousKwh"
            stroke={C.series2}
            strokeWidth={2}
            strokeDasharray="5 4"
            fill="none"
            dot={false}
            activeDot={{ r: 4, stroke: C.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        )}
        <Area type="monotone" dataKey="kwh" stroke={C.series1} strokeWidth={2} fill="url(#fill-kwh)" dot={false} activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }} />
      </AreaChart>
    </ChartBox>
  );
}

/** Répartition par appareil (barres horizontales, triées). Les appareils en anomalie sont signalés. */
export function DeviceBreakdownChart({ items, anomalyIds = [], height }) {
  const { t } = useI18n();
  const data = items.slice(0, 8);
  const h = height || Math.max(180, data.length * 36);
  return (
    <ChartBox height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, left: 0, bottom: 0 }} barCategoryGap={8}>
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          {...axisProps}
          tick={{ fill: '#c9d7e6', fontSize: 12 }}
          width={150}
          tickFormatter={(v) => (v.length > 19 ? `${v.slice(0, 18)}…` : v)}
        />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TooltipBox
                title={payload[0].payload.name}
                rows={[
                  { label: t('tt.consumption'), value: fmtKwh(payload[0].payload.kwh) },
                  { label: t('tt.share'), value: pct(payload[0].payload.share, 1) },
                  { label: t('tt.cost'), value: fmtDh(payload[0].payload.cost) },
                  ...(anomalyIds.includes(payload[0].payload.id) ? [{ label: t('tt.state'), value: t('tt.unusual') }] : []),
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="kwh" radius={[0, 4, 4, 0]} maxBarSize={22}>
          {data.map((d) => (
            <Cell key={d.id} fill={anomalyIds.includes(d.id) ? C.warning : C.series1} />
          ))}
          <LabelList dataKey="share" position="right" formatter={(v) => pct(v)} fill="#c9d7e6" fontSize={12} />
        </Bar>
      </BarChart>
    </ChartBox>
  );
}

/** Historique d'un appareil : jours anormaux en orange + moyenne habituelle. */
export function AnomalyChart({ points, baseline, since, height = 240 }) {
  const { t } = useI18n();
  return (
    <ChartBox height={height}>
      <BarChart data={points} margin={{ top: 16, right: 8, left: -8, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="date" {...axisProps} tickFormatter={axisLabel} minTickGap={18} />
        <YAxis {...axisProps} width={56} unit=" kWh" tickFormatter={(v) => fmtNum(v, 1)} />
        <Tooltip
          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <TooltipBox
                title={fullLabel(label)}
                rows={[
                  { label: t('tt.consumption'), value: fmtKwh(payload[0].payload.kwh, 2) },
                  { label: t('tt.usual'), value: fmtKwh(baseline, 2) },
                  ...(label >= since ? [{ label: t('tt.state'), value: t('tt.unusual') }] : []),
                ]}
              />
            ) : null
          }
        />
        <ReferenceLine y={baseline} stroke="#c9d7e6" strokeDasharray="4 4" ifOverflow="extendDomain" />
        <Bar dataKey="kwh" radius={[4, 4, 0, 0]} maxBarSize={18}>
          {points.map((p) => (
            <Cell key={p.date} fill={p.date >= since ? C.warning : C.series1} />
          ))}
        </Bar>
      </BarChart>
    </ChartBox>
  );
}

/** Dépense cumulée du mois (réel) + projection, comparée au budget. */
export function BudgetChart({ daily, budget, height = 300 }) {
  const { t } = useI18n();
  const max = Math.max(budget, ...daily.map((d) => d.forecast ?? d.actual ?? 0));
  return (
    <ChartBox height={height}>
      <LineChart data={daily} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="day" {...axisProps} tickFormatter={(v) => `${v}`} minTickGap={12} />
        <YAxis {...axisProps} width={56} domain={[0, Math.ceil((max * 1.1) / 50) * 50]} tickFormatter={(v) => fmtNum(v, 0)} />
        <Tooltip
          cursor={{ stroke: C.axis, strokeDasharray: '3 3' }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload;
            return (
              <TooltipBox
                title={`${fullLabel(p.date)}${p.today ? t('tt.today') : ''}`}
                rows={[
                  ...(p.actual != null ? [{ label: t('tt.cumulative'), value: fmtDh(p.actual), color: C.series1 }] : []),
                  ...(p.forecast != null && !p.today ? [{ label: t('tt.projection'), value: fmtDh(p.forecast), color: C.series2 }] : []),
                  { label: t('tt.budget'), value: fmtDh(budget) },
                ]}
              />
            );
          }}
        />
        <ReferenceLine y={budget} stroke={C.critical} strokeDasharray="6 4" />
        <Line type="monotone" dataKey="actual" stroke={C.series1} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }} connectNulls={false} />
        <Line type="monotone" dataKey="forecast" stroke={C.series2} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }} connectNulls={false} />
      </LineChart>
    </ChartBox>
  );
}

/** Mini-graphique de la puissance instantanée simulée. */
export function Sparkline({ data, height = 56 }) {
  return (
    <ChartBox height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fill-live" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.series1} stopOpacity={0.4} />
            <stop offset="100%" stopColor={C.series1} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={[0, 'dataMax + 200']} />
        <Area type="monotone" dataKey="w" stroke={C.series1} strokeWidth={2} fill="url(#fill-live)" isAnimationActive={false} dot={false} />
      </AreaChart>
    </ChartBox>
  );
}
