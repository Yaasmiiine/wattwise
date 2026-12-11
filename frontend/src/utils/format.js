import { getLang, getLocale, translate } from '../i18n/index.jsx';

const nf = (digits) => new Intl.NumberFormat(getLocale(), { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const fmtNum = (v, digits = 1) => (v == null || Number.isNaN(v) ? '—' : nf(digits).format(v));
export const fmtKwh = (v, digits = 1) => `${fmtNum(v, digits)} kWh`;
export const currency = () => translate('unit.currency');
export const fmtDh = (v, digits = 0) => (v == null || Number.isNaN(v) ? '—' : `${fmtNum(v, digits)} ${currency()}`);
export const fmtW = (v) => (v >= 1000 ? `${fmtNum(v / 1000, 2)} kW` : `${fmtNum(v, 0)} W`);
export const fmtPct = (v, digits = 0) => `${v > 0 ? '+' : ''}${fmtNum(v, digits)}${getLang() === 'fr' ? ' %' : '%'}`;
export const pct = (v, digits = 0) => `${fmtNum(v, digits)}${getLang() === 'fr' ? ' %' : '%'}`;

function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
}

const dtf = (opts) => new Intl.DateTimeFormat(getLocale(), opts);

/** Libellé d'axe : '2026-12-04' -> '4 déc.' ; '2026-12' -> 'déc.' */
export function axisLabel(key) {
  const d = parseKey(key);
  if (key.length === 7) return dtf({ month: 'short' }).format(d);
  return dtf({ day: 'numeric', month: 'short' }).format(d);
}

/** Libellé complet : '2026-12-04' -> 'ven. 4 décembre 2026' ; '2026-12' -> 'décembre 2026' */
export function fullLabel(key) {
  const d = parseKey(key);
  if (key.length === 7) return dtf({ month: 'long', year: 'numeric' }).format(d);
  return dtf({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export const currentMonthLabel = () => dtf({ month: 'long', year: 'numeric' }).format(new Date());

export const CATEGORIES = ['refrigeration', 'water_heating', 'climate', 'cooking', 'laundry', 'entertainment', 'computing', 'lighting', 'other'];
export const categoryLabel = (id) => translate(`cat.${id}`);
export const periodLabel = (p) => translate(`period.${p}`);
export const priorityLabel = (p) => translate(`prio.${p}`);
