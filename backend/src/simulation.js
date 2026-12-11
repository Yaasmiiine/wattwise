/**
 * Moteur de SIMULATION de WattWise.
 *
 * Aucune donnée ne provient d'un vrai compteur ou d'une vraie prise connectée.
 * Les consommations sont calculées de façon déterministe à partir des
 * caractéristiques de chaque appareil (puissance, durée d'utilisation, veille),
 * d'un facteur saisonnier, d'un facteur week-end et d'un bruit pseudo-aléatoire
 * reproductible (même date + même appareil = même valeur).
 */

export const CATEGORIES = {
  refrigeration: { label: 'Froid', seasonal: [0.92, 0.92, 0.95, 1, 1.05, 1.12, 1.18, 1.2, 1.1, 1, 0.95, 0.92], weekend: 1 },
  water_heating: { label: 'Eau chaude', seasonal: [1.25, 1.2, 1.1, 1, 0.9, 0.8, 0.75, 0.75, 0.85, 0.95, 1.1, 1.2], weekend: 1.15 },
  climate: { label: 'Climatisation / chauffage', seasonal: [0.75, 0.6, 0.35, 0.2, 0.35, 0.9, 1.4, 1.5, 1, 0.4, 0.45, 0.7], weekend: 1.25 },
  cooking: { label: 'Cuisson', seasonal: [1.05, 1, 1, 1, 1, 0.95, 0.9, 0.9, 1, 1, 1.05, 1.1], weekend: 1.3 },
  laundry: { label: 'Lavage', seasonal: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], weekend: 1.6 },
  entertainment: { label: 'Multimédia', seasonal: [1.1, 1.05, 1, 0.95, 0.9, 0.9, 0.95, 0.95, 0.95, 1, 1.05, 1.1], weekend: 1.35 },
  computing: { label: 'Informatique', seasonal: [1, 1, 1, 1, 1, 1, 0.9, 0.85, 1, 1, 1, 1], weekend: 0.8 },
  lighting: { label: 'Éclairage', seasonal: [1.25, 1.15, 1.05, 0.95, 0.85, 0.8, 0.8, 0.85, 0.95, 1.05, 1.15, 1.25], weekend: 1.1 },
  other: { label: 'Autre', seasonal: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], weekend: 1 },
};

/** Heures (0-23) pendant lesquelles chaque catégorie est typiquement allumée, pour la puissance « en direct » simulée. */
const LIVE_PROFILE = {
  refrigeration: { hours: 'all', duty: 0.4 },
  water_heating: { hours: [6, 7, 8, 19, 20, 21], duty: 0.6 },
  climate: { hours: [13, 14, 15, 16, 17, 20, 21, 22], duty: 0.6 },
  cooking: { hours: [7, 12, 13, 19, 20], duty: 0.45 },
  laundry: { hours: [10, 11, 17], duty: 0.35 },
  entertainment: { hours: [19, 20, 21, 22, 23], duty: 0.85 },
  computing: { hours: [9, 10, 11, 14, 15, 16, 17, 21, 22], duty: 0.75 },
  lighting: { hours: [6, 7, 18, 19, 20, 21, 22, 23], duty: 0.8 },
  other: { hours: [10, 18, 19], duty: 0.3 },
};

/**
 * Tranches tarifaires SIMPLIFIÉES inspirées du barème résidentiel marocain (DH/kWh).
 * Méthode : la consommation mensuelle prévue détermine la tranche applicable ;
 * le prix de cette tranche s'applique à toute la consommation du mois.
 * Montants indicatifs, hors redevances et taxes : estimation de démonstration uniquement.
 */
export const TARIFF = {
  currency: 'DH',
  tiers: [
    { upTo: 100, price: 0.901 },
    { upTo: 150, price: 1.0732 },
    { upTo: 210, price: 1.0732 },
    { upTo: 310, price: 1.1676 },
    { upTo: 510, price: 1.3817 },
    { upTo: Infinity, price: 1.5958 },
  ],
};

export function seedDevices() {
  return [
    { name: 'Réfrigérateur-congélateur', category: 'refrigeration', room: 'Cuisine', powerW: 120, hoursPerDay: 8, standbyW: 0 },
    // L'anomalie de démonstration : le chauffe-eau consomme nettement plus depuis 4 jours.
    { name: 'Chauffe-eau électrique 80 L', category: 'water_heating', room: 'Salle de bain', powerW: 1200, hoursPerDay: 1.6, standbyW: 0, anomaly: { factor: 1.9, days: 4 } },
    { name: 'Climatiseur réversible', category: 'climate', room: 'Salon', powerW: 900, hoursPerDay: 2, standbyW: 3 },
    { name: 'Machine à laver', category: 'laundry', room: 'Buanderie', powerW: 2000, hoursPerDay: 0.3, standbyW: 1 },
    { name: 'Four électrique', category: 'cooking', room: 'Cuisine', powerW: 2200, hoursPerDay: 0.2, standbyW: 0 },
    { name: 'Micro-ondes', category: 'cooking', room: 'Cuisine', powerW: 1000, hoursPerDay: 0.2, standbyW: 3 },
    { name: 'Télévision', category: 'entertainment', room: 'Salon', powerW: 100, hoursPerDay: 4, standbyW: 12 },
    { name: 'Console de jeux', category: 'entertainment', room: 'Salon', powerW: 140, hoursPerDay: 1.5, standbyW: 10 },
    { name: 'Box internet', category: 'computing', room: 'Salon', powerW: 12, hoursPerDay: 24, standbyW: 0 },
    { name: 'Ordinateur portable', category: 'computing', room: 'Bureau', powerW: 65, hoursPerDay: 6, standbyW: 2 },
    { name: 'Éclairage (halogène + LED)', category: 'lighting', room: 'Toute la maison', powerW: 160, hoursPerDay: 4, standbyW: 0 },
    { name: 'Fer à repasser', category: 'other', room: 'Buanderie', powerW: 2000, hoursPerDay: 0.15, standbyW: 0 },
  ];
}

// ---------- utilitaires de date (en heure locale du serveur) ----------

export function toKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function daysInMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Différence en jours calendaires entre deux dates (b - a). */
function dayDiff(a, b) {
  return Math.round((startOfDay(b) - startOfDay(a)) / 86400000);
}

// ---------- pseudo-aléatoire reproductible ----------

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rand01(seedStr) {
  let t = (hash(seedStr) + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- calculs de consommation ----------

/** Consommation de base d'un appareil (kWh/jour), sans facteurs. */
export function baseDailyKwh(device) {
  const h = Math.min(24, Math.max(0, Number(device.hoursPerDay) || 0));
  return (device.powerW * h + (device.standbyW || 0) * (24 - h)) / 1000;
}

/** Part de veille dans la consommation quotidienne (kWh/jour). */
export function standbyDailyKwh(device) {
  const h = Math.min(24, Math.max(0, Number(device.hoursPerDay) || 0));
  return ((device.standbyW || 0) * (24 - h)) / 1000;
}

/**
 * Consommation simulée d'un appareil pour un jour donné (kWh).
 * @param {object} device
 * @param {Date} date  jour concerné
 * @param {Date} today référence « aujourd'hui » (pour positionner l'anomalie de démo)
 */
export function deviceDailyKwh(device, date, today) {
  const cat = CATEGORIES[device.category] || CATEGORIES.other;
  const dow = date.getDay();
  const weekend = dow === 0 || dow === 6 ? cat.weekend : 1;
  const seasonal = cat.seasonal[date.getMonth()];
  const noise = 0.85 + 0.3 * rand01(`${device.seedKey || device.id}|${toKey(date)}`);
  let kwh = baseDailyKwh(device) * weekend * seasonal * noise;

  if (device.anomaly) {
    const ago = dayDiff(date, today);
    if (ago >= 0 && ago <= device.anomaly.days) kwh *= device.anomaly.factor;
  }
  return kwh;
}

/** Fraction écoulée de la journée en cours (0..1). */
export function dayFraction(now) {
  return (now.getHours() * 60 + now.getMinutes()) / 1440;
}

/**
 * Série quotidienne sur les `days` derniers jours COMPLETS (se termine hier).
 * Renvoie [{ date, total, byDevice: { [id]: kWh } }].
 */
export function dailySeries(devices, days, now = new Date()) {
  const today = startOfDay(now);
  const out = [];
  for (let i = days; i >= 1; i--) {
    const date = addDays(today, -i);
    const byDevice = {};
    let total = 0;
    for (const dev of devices) {
      const v = deviceDailyKwh(dev, date, today);
      byDevice[dev.id] = v;
      total += v;
    }
    out.push({ date: toKey(date), total, byDevice });
  }
  return out;
}

/** Consommation par appareil sur une plage [from, to] de jours complets, + jour en cours partiel si inclus. */
export function rangeTotals(devices, from, to, now = new Date()) {
  const today = startOfDay(now);
  const frac = dayFraction(now);
  const byDevice = Object.fromEntries(devices.map((d) => [d.id, 0]));
  let total = 0;
  for (let d = startOfDay(from); d <= to; d = addDays(d, 1)) {
    const isToday = toKey(d) === toKey(today);
    if (d > today) break;
    for (const dev of devices) {
      let v = deviceDailyKwh(dev, d, today);
      if (isToday) v *= frac;
      byDevice[dev.id] += v;
      total += v;
    }
  }
  return { total, byDevice };
}

/** Tranche applicable à une consommation mensuelle (kWh). */
export function tierFor(monthKwh) {
  const index = TARIFF.tiers.findIndex((t) => monthKwh <= t.upTo);
  const i = index === -1 ? TARIFF.tiers.length - 1 : index;
  const from = i === 0 ? 0 : TARIFF.tiers[i - 1].upTo;
  return { index: i, from, upTo: TARIFF.tiers[i].upTo, price: TARIFF.tiers[i].price };
}

/** Prix du kWh (DH) pour une consommation mensuelle donnée : prix de la tranche atteinte. */
export function priceFor(monthKwh) {
  return tierFor(Math.max(0, monthKwh)).price;
}

/** Coût (DH) d'un mois complet : toute la consommation au prix de la tranche atteinte. */
export function monthlyCost(kwh) {
  return kwh * priceFor(kwh);
}

/** 12 derniers mois (le mois en cours est inclus, partiel). */
export function monthlySeries(devices, now = new Date()) {
  const out = [];
  for (let i = 11; i >= 0; i--) {
    const first = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const { total, byDevice } = rangeTotals(devices, first, last, now);
    out.push({
      month: `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}`,
      total,
      cost: monthlyCost(total),
      partial: i === 0,
      byDevice,
    });
  }
  return out;
}

/** Puissance instantanée simulée (W), sur un pas de 10 secondes. */
export function livePower(devices, now = new Date()) {
  const hour = now.getHours();
  const bucket = Math.floor(now.getTime() / 10000);
  const perDevice = devices.map((dev) => {
    const profile = LIVE_PROFILE[dev.category] || LIVE_PROFILE.other;
    const inHours = profile.hours === 'all' || profile.hours.includes(hour);
    const roll = rand01(`${dev.id}|live|${Math.floor(bucket / 6)}`); // état stable ~1 min
    const on = inHours && roll < profile.duty;
    const jitter = 0.95 + 0.1 * rand01(`${dev.id}|j|${bucket}`);
    const watts = on ? dev.powerW * jitter : dev.standbyW || 0;
    return { id: dev.id, name: dev.name, on, watts: Math.round(watts) };
  });
  return {
    timestamp: now.toISOString(),
    totalW: perDevice.reduce((s, d) => s + d.watts, 0),
    devices: perDevice.filter((d) => d.watts > 0).sort((a, b) => b.watts - a.watts),
  };
}
