/**
 * Analyse « intelligente » du prototype : règles simples appliquées aux données simulées.
 * Pas de modèle d'IA entraîné : détection par comparaison à la moyenne habituelle.
 * Tous les textes sont produits dans la langue de l'utilisateur (ctx.i18n).
 */
import {
  TARIFF,
  dailySeries,
  dayFraction,
  daysInMonth,
  monthlyCost,
  monthlySeries,
  rangeTotals,
  standbyDailyKwh,
  startOfDay,
  tierFor,
  toKey,
} from './simulation.js';
import { makeI18n } from './i18n.js';

const RECENT_DAYS = 3; // fenêtre récente comparée
const BASELINE_DAYS = 14; // fenêtre de référence (« habitude »)
const AVG_DAYS = 7; // fenêtre de la consommation moyenne utilisée pour la prévision
const DEVICE_RATIO = 1.35; // +35 % = hausse inhabituelle
const DEVICE_MIN_DELTA = 0.3; // kWh/jour, pour ignorer les petits appareils
const TOTAL_RATIO = 1.2;
const TIER_REACHABLE = 0.15; // conseil « changer de tranche » si l'effort ≤ 15 % de la prévision

const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const avg = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0);

/**
 * Calcule le contexte commun à toutes les analyses.
 * Prix du kWh : consommation moyenne → consommation mensuelle prévue → tranche applicable → prix.
 */
export function buildContext(devices, budget, now = new Date(), i18n = makeI18n('fr')) {
  const today = startOfDay(now);
  const series = dailySeries(devices, 60, now); // 60 jours complets
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const mtd = rangeTotals(devices, monthStart, today, now);
  const dim = daysInMonth(now);
  const elapsedDays = now.getDate() - 1 + dayFraction(now);

  // 1. consommation moyenne (kWh/jour) sur les derniers jours complets
  const avgDailyKwh = avg(series.slice(-AVG_DAYS).map((d) => d.total));
  // 2. consommation mensuelle prévue = déjà consommé + moyenne × jours restants
  const forecastKwh = mtd.total + avgDailyKwh * (dim - elapsedDays);
  // 3. tranche applicable et prix du kWh
  const tier = tierFor(forecastKwh);
  const price = tier.price;
  const forecastCost = forecastKwh * price;

  return { now, today, series, mtd, dim, elapsedDays, avgDailyKwh, forecastKwh, forecastCost, tier, price, devices, budget, i18n };
}

/** Tranche inférieure moins chère la plus proche (les tranches de même prix sont regroupées). */
function cheaperTier(tier) {
  for (let i = tier.index - 1; i >= 0; i--) {
    if (TARIFF.tiers[i].price < tier.price) return { index: i, upTo: TARIFF.tiers[i].upTo, price: TARIFF.tiers[i].price };
  }
  return null;
}

/** Détection des hausses inhabituelles (par appareil et globale). */
export function detectAnomalies(ctx) {
  const { series, devices, price, i18n } = ctx;
  const { t, num, day, cur } = i18n;
  const recent = series.slice(-RECENT_DAYS);
  const baseline = series.slice(-(RECENT_DAYS + BASELINE_DAYS), -RECENT_DAYS);
  const anomalies = [];

  for (const dev of devices) {
    const r = avg(recent.map((d) => d.byDevice[dev.id] || 0));
    const b = avg(baseline.map((d) => d.byDevice[dev.id] || 0));
    if (b <= 0) continue;
    const ratio = r / b;
    if (ratio >= DEVICE_RATIO && r - b >= DEVICE_MIN_DELTA) {
      // premier jour de la hausse : premier jour récent au-dessus du seuil
      const start = series.slice(-10).find((d) => (d.byDevice[dev.id] || 0) >= b * DEVICE_RATIO);
      const since = start ? start.date : recent[0].date;
      const extraKwhMonth = (r - b) * 30;
      const pct = Math.round((ratio - 1) * 100);
      anomalies.push({
        id: `anomaly-${dev.id}`,
        type: 'device',
        severity: ratio >= 1.5 ? 'critical' : 'warning',
        deviceId: dev.id,
        deviceName: dev.name,
        category: dev.category,
        recentAvg: round(r),
        baselineAvg: round(b),
        increasePct: pct,
        since,
        extraKwhMonth: round(extraKwhMonth, 1),
        extraCostMonth: round(extraKwhMonth * price, 0),
        title: t('an.dev.title', { name: dev.name }),
        explanation: t('an.dev.explain', {
          since: day(since),
          name: dev.name,
          recent: num(r),
          base: num(b),
          pct,
          extraKwh: num(extraKwhMonth, 0),
          extraCost: num(extraKwhMonth * price, 0),
          cur,
        }),
        possibleCauses: t(`cause.${dev.category}`),
        rule: t('an.dev.rule', { recent: RECENT_DAYS, pct: Math.round((DEVICE_RATIO - 1) * 100), base: BASELINE_DAYS }),
      });
    }
  }

  const rt = avg(recent.map((d) => d.total));
  const bt = avg(baseline.map((d) => d.total));
  if (bt > 0 && rt / bt >= TOTAL_RATIO) {
    const pct = Math.round((rt / bt - 1) * 100);
    anomalies.push({
      id: 'anomaly-total',
      type: 'total',
      severity: rt / bt >= 1.4 ? 'critical' : 'warning',
      recentAvg: round(rt),
      baselineAvg: round(bt),
      increasePct: pct,
      since: recent[0].date,
      title: t('an.tot.title'),
      explanation: t('an.tot.explain', { recentAvg: num(rt), recent: RECENT_DAYS, base: num(bt), pct }),
      possibleCauses: [],
      rule: t('an.tot.rule', { recent: RECENT_DAYS, pct: Math.round((TOTAL_RATIO - 1) * 100), base: BASELINE_DAYS }),
    });
  }

  return anomalies.sort((a, b) => (a.type === 'total') - (b.type === 'total') || b.increasePct - a.increasePct);
}

/** État du budget mensuel. Tous les montants utilisent le prix de la tranche applicable. */
export function budgetStatus(ctx) {
  const { budget, mtd, forecastKwh, forecastCost, dim, elapsedDays, now, series, price, avgDailyKwh } = ctx;
  const spent = mtd.total * price;
  const limit = budget.monthlyDh;
  const pctSpent = limit > 0 ? (spent / limit) * 100 : 0;
  const pctForecast = limit > 0 ? (forecastCost / limit) * 100 : 0;
  let status = 'ok';
  if (pctSpent >= 100) status = 'exceeded';
  else if (pctForecast >= 100) status = 'forecast_over';
  else if (pctSpent >= budget.alertPercent || pctForecast >= budget.alertPercent) status = 'warning';

  // Cumul quotidien du mois (réel) + projection jusqu'à la fin du mois
  const monthKey = toKey(now).slice(0, 7);
  const monthDays = series.filter((d) => d.date.startsWith(monthKey));
  const daily = [];
  let cumKwh = 0;
  for (const d of monthDays) {
    cumKwh += d.total;
    daily.push({ day: Number(d.date.slice(8)), date: d.date, actual: round(cumKwh * price), forecast: null });
  }
  // aujourd'hui (partiel) = jonction réel/projection
  daily.push({ day: now.getDate(), date: toKey(now), actual: round(spent), forecast: round(spent), today: true });
  let projKwh = mtd.total + avgDailyKwh * (1 - dayFraction(now)); // reste de la journée en cours
  for (let day = now.getDate() + 1; day <= dim; day++) {
    projKwh += avgDailyKwh;
    daily.push({ day, date: `${monthKey}-${String(day).padStart(2, '0')}`, actual: null, forecast: round(projKwh * price) });
  }

  return {
    monthlyDh: limit,
    alertPercent: budget.alertPercent,
    spent: round(spent),
    remaining: round(Math.max(0, limit - spent)),
    pctSpent: round(pctSpent, 1),
    forecastCost: round(forecastCost),
    forecastKwh: round(forecastKwh, 1),
    pctForecast: round(pctForecast, 1),
    mtdKwh: round(mtd.total, 1),
    status,
    daysInMonth: dim,
    dayOfMonth: now.getDate(),
    dailyAllowance: round(Math.max(0, limit - spent) / Math.max(1, dim - elapsedDays)),
    daily,
  };
}

/** Recommandations sélectionnées par règles prédéfinies. */
export function recommendations(ctx, anomalies, budget) {
  const { devices, price, series, i18n, tier, forecastKwh, forecastCost } = ctx;
  const { t, num, day, cur } = i18n;
  const recent30 = series.slice(-30);
  const avgByDevice = Object.fromEntries(devices.map((d) => [d.id, avg(recent30.map((s) => s.byDevice[d.id] || 0))]));
  const total = Object.values(avgByDevice).reduce((s, v) => s + v, 0) || 1;
  const recs = [];
  const add = (r) =>
    recs.push({ ...r, savingsKwhMonth: round(r.savingsKwhMonth, 1), savingsDhMonth: Math.round(r.savingsDhMonth ?? r.savingsKwhMonth * price) });

  // 1. Anomalies -> vérification
  for (const a of anomalies.filter((x) => x.type === 'device')) {
    const descKey = ['water_heating', 'climate', 'refrigeration'].includes(a.category) ? `rec.check.${a.category}` : 'rec.check.default';
    add({
      id: `check-${a.deviceId}`,
      priority: 'high',
      category: a.category,
      deviceId: a.deviceId,
      title: t('rec.check.title', { name: a.deviceName }),
      description: t(descKey),
      reason: t('rec.check.reason', { pct: a.increasePct, since: day(a.since) }),
      savingsKwhMonth: a.extraKwhMonth,
    });
  }

  // 2. Tranche tarifaire : repasser sous le seuil de la tranche inférieure
  const lower = cheaperTier(tier);
  if (lower) {
    const excess = forecastKwh - lower.upTo;
    if (excess > 0 && excess <= forecastKwh * TIER_REACHABLE) {
      const target = lower.upTo - 1;
      add({
        id: 'tier',
        priority: 'high',
        category: 'other',
        title: t('rec.tier.title', { threshold: lower.upTo }),
        description: t('rec.tier.desc', { kwh: num(forecastKwh - target, 0), lowerPrice: num(lower.price, 4), price: num(price, 4), cur }),
        reason: t('rec.tier.reason', { projected: num(forecastKwh, 0), threshold: lower.upTo }),
        savingsKwhMonth: forecastKwh - target,
        savingsDhMonth: forecastCost - target * lower.price,
      });
    }
  }

  for (const dev of devices) {
    const kwh = avgByDevice[dev.id];
    const share = kwh / total;
    switch (dev.category) {
      case 'water_heating':
        if (!recs.some((r) => r.deviceId === dev.id))
          add({ id: `wh-${dev.id}`, priority: share > 0.25 ? 'high' : 'medium', category: dev.category, deviceId: dev.id, title: t('rec.wh.title'), description: t('rec.wh.desc'), reason: t('rec.wh.reason', { share: Math.round(share * 100) }), savingsKwhMonth: kwh * 30 * 0.12 });
        break;
      case 'climate':
        if (kwh > 0.8)
          add({ id: `clim-${dev.id}`, priority: 'medium', category: dev.category, deviceId: dev.id, title: t('rec.clim.title'), description: t('rec.clim.desc'), reason: t('rec.clim.reason', { name: dev.name, kwh: num(kwh) }), savingsKwhMonth: kwh * 30 * 0.14 });
        break;
      case 'laundry':
        add({ id: `wash-${dev.id}`, priority: 'low', category: dev.category, deviceId: dev.id, title: t('rec.wash.title'), description: t('rec.wash.desc'), reason: t('rec.wash.reason'), savingsKwhMonth: kwh * 30 * 0.35 });
        break;
      case 'lighting':
        if (/halog|incandesc|هالوجين/i.test(dev.name) || dev.powerW >= 100)
          add({ id: `led-${dev.id}`, priority: 'medium', category: dev.category, deviceId: dev.id, title: t('rec.led.title'), description: t('rec.led.desc'), reason: t('rec.led.reason', { w: dev.powerW }), savingsKwhMonth: kwh * 30 * 0.5 });
        break;
      default:
        break;
    }
  }

  // Veille
  const standbyDevices = devices.filter((d) => (d.standbyW || 0) >= 5);
  const standbyKwh = standbyDevices.reduce((s, d) => s + standbyDailyKwh(d), 0);
  if (standbyKwh * 30 >= 3) {
    add({ id: 'standby', priority: 'medium', category: 'entertainment', title: t('rec.standby.title'), description: t('rec.standby.desc', { names: standbyDevices.map((d) => d.name).join(i18n.lang === 'ar' ? '، ' : ', ') }), reason: t('rec.standby.reason', { kwh: num(standbyKwh * 30) }), savingsKwhMonth: standbyKwh * 30 * 0.9 });
  }

  // Plus gros consommateur
  const top = devices.slice().sort((a, b) => avgByDevice[b.id] - avgByDevice[a.id])[0];
  if (top && avgByDevice[top.id] / total > 0.3 && !recs.some((r) => r.deviceId === top.id)) {
    add({ id: `top-${top.id}`, priority: 'medium', category: top.category, deviceId: top.id, title: t('rec.top.title', { name: top.name }), description: t('rec.top.desc'), reason: t('rec.top.reason', { share: Math.round((avgByDevice[top.id] / total) * 100) }), savingsKwhMonth: (top.powerW * 0.5 * 30) / 1000 });
  }

  // Budget
  if (budget && (budget.status === 'forecast_over' || budget.status === 'exceeded')) {
    add({ id: 'budget', priority: 'high', category: 'other', title: t('rec.budget.title'), description: t('rec.budget.desc', { budget: num(budget.monthlyDh, 0), daily: num(budget.dailyAllowance, 0), cur }), reason: t('rec.budget.reason', { forecast: num(budget.forecastCost, 0), pct: Math.round(budget.pctForecast), cur }), savingsKwhMonth: 0 });
  }

  const order = { high: 0, medium: 1, low: 2 };
  return recs.sort((a, b) => order[a.priority] - order[b.priority] || b.savingsDhMonth - a.savingsDhMonth);
}

/** Alertes à afficher (anomalies + tranche + budget). */
export function alertsFrom(ctx, anomalies, budget) {
  const { t, num, day, cur } = ctx.i18n;
  const alerts = anomalies.map((a) => ({
    id: a.id,
    severity: a.severity,
    kind: 'anomaly',
    title: a.title,
    message: a.type === 'device' ? t('al.dev.msg', { pct: a.increasePct, since: day(a.since) }) : a.explanation,
    deviceId: a.deviceId || null,
    date: a.since,
  }));

  const lower = cheaperTier(ctx.tier);
  if (lower && ctx.forecastKwh - lower.upTo <= ctx.forecastKwh * TIER_REACHABLE) {
    alerts.push({
      id: 'tier',
      severity: 'warning',
      kind: 'tariff',
      title: t('al.tier.title'),
      message: t('al.tier.msg', { projected: num(ctx.forecastKwh, 0), threshold: lower.upTo, lowerPrice: num(lower.price, 4), price: num(ctx.price, 4), cur }),
    });
  }

  if (budget.status === 'exceeded') {
    alerts.unshift({ id: 'budget', severity: 'critical', kind: 'budget', title: t('al.exceeded.title'), message: t('al.exceeded.msg', { spent: num(budget.spent, 0), budget: num(budget.monthlyDh, 0), cur }) });
  } else if (budget.status === 'forecast_over') {
    alerts.push({ id: 'budget', severity: 'warning', kind: 'budget', title: t('al.forecast.title'), message: t('al.forecast.msg', { forecast: num(budget.forecastCost, 0), budget: num(budget.monthlyDh, 0), cur }) });
  } else if (budget.status === 'warning') {
    alerts.push({ id: 'budget', severity: 'warning', kind: 'budget', title: t('al.warning.title', { pct: budget.alertPercent }), message: t('al.warning.msg', { spent: Math.round(budget.pctSpent) }) });
  }
  return alerts;
}

/** Série de consommation pour une période (7d | 30d | 12m), avec la période précédente pour comparaison. */
export function consumptionPeriod(ctx, period) {
  const { devices, series, price, now, i18n } = ctx;
  if (period === '12m') {
    const months = monthlySeries(devices, now);
    // Mois complets : prix de la tranche atteinte ce mois-là. Mois en cours : prix de la tranche prévue.
    const costOf = (m) => (m.partial ? m.total * price : monthlyCost(m.total));
    const points = months.map((m) => ({ key: m.month, kwh: round(m.total, 1), cost: round(costOf(m)), partial: m.partial, price: m.partial ? price : tierFor(m.total).price }));
    const totals = {};
    for (const m of months) for (const [id, v] of Object.entries(m.byDevice)) totals[id] = (totals[id] || 0) + v;
    const total = months.reduce((s, m) => s + m.total, 0);
    const cost = months.reduce((s, m) => s + costOf(m), 0);
    // comparaison : 6 derniers mois complets vs 6 précédents
    const full = months.filter((m) => !m.partial);
    const cur = full.slice(-6).reduce((s, m) => s + m.total, 0);
    const prev = full.slice(-12, -6).reduce((s, m) => s + m.total, 0);
    return {
      period,
      granularity: 'month',
      points,
      total: round(total, 1),
      cost: round(cost),
      previousTotal: null,
      changePct: prev > 0 ? round((cur / prev - 1) * 100, 1) : null,
      changeLabel: i18n.t('period.12m'),
      breakdown: breakdown(devices, totals, total, total > 0 ? cost / total : price),
    };
  }

  const days = period === '30d' ? 30 : 7;
  const cur = series.slice(-days);
  const prev = series.slice(-2 * days, -days);
  const total = cur.reduce((s, d) => s + d.total, 0);
  const prevTotal = prev.reduce((s, d) => s + d.total, 0);
  const totals = {};
  for (const d of cur) for (const [id, v] of Object.entries(d.byDevice)) totals[id] = (totals[id] || 0) + v;
  return {
    period,
    granularity: 'day',
    points: cur.map((d, i) => ({
      key: d.date,
      kwh: round(d.total),
      cost: round(d.total * price),
      previousKwh: prev[i] ? round(prev[i].total) : null,
    })),
    total: round(total, 1),
    cost: round(total * price),
    previousTotal: round(prevTotal, 1),
    changePct: prevTotal > 0 ? round((total / prevTotal - 1) * 100, 1) : null,
    changeLabel: i18n.t('period.days', { days }),
    breakdown: breakdown(devices, totals, total, price),
  };
}

function breakdown(devices, totals, total, price) {
  return devices
    .map((d) => ({
      id: d.id,
      name: d.name,
      category: d.category,
      kwh: round(totals[d.id] || 0, 1),
      cost: round((totals[d.id] || 0) * price),
      share: total > 0 ? round(((totals[d.id] || 0) / total) * 100, 1) : 0,
    }))
    .sort((a, b) => b.kwh - a.kwh);
}

/** Historique quotidien d'un appareil (pour la page AI Insights). */
export function deviceHistory(ctx, deviceId, days = 30) {
  const pts = ctx.series.slice(-days).map((d) => ({ date: d.date, kwh: round(d.byDevice[deviceId] || 0) }));
  const baseline = avg(ctx.series.slice(-(RECENT_DAYS + BASELINE_DAYS), -RECENT_DAYS).map((d) => d.byDevice[deviceId] || 0));
  return { points: pts, baseline: round(baseline) };
}

/** Détail du calcul du prix du kWh, pour l'affichage. */
export function tariffInfo(ctx) {
  const lower = cheaperTier(ctx.tier);
  const upTo = (v) => (Number.isFinite(v) ? v : null);
  return {
    currency: ctx.i18n.cur,
    note: ctx.i18n.t('tariff.note'),
    method: ctx.i18n.t('tariff.method'),
    tiers: TARIFF.tiers.map((t, i) => ({ from: i === 0 ? 0 : TARIFF.tiers[i - 1].upTo + 1, upTo: upTo(t.upTo), price: t.price })),
    avgDailyKwh: round(ctx.avgDailyKwh, 2),
    avgDays: AVG_DAYS,
    projectedKwh: round(ctx.forecastKwh, 1),
    appliedTier: { index: ctx.tier.index, from: ctx.tier.index === 0 ? 0 : ctx.tier.from + 1, upTo: upTo(ctx.tier.upTo), price: ctx.tier.price },
    price: ctx.price,
    lowerTier: lower ? { upTo: lower.upTo, price: lower.price, kwhAbove: round(ctx.forecastKwh - lower.upTo, 1) } : null,
    nextThreshold: upTo(ctx.tier.upTo),
    kwhToNextTier: Number.isFinite(ctx.tier.upTo) ? round(ctx.tier.upTo - ctx.forecastKwh, 1) : null,
  };
}
