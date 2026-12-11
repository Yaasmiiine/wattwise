import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { CORS_ORIGINS, FRONTEND_DIST } from './config.js';
import { createToken, verifyPassword, verifyToken } from './auth.js';
import * as store from './store.js';
import { CATEGORIES, livePower } from './simulation.js';
import { makeI18n, resolveLang } from './i18n.js';
import {
  alertsFrom,
  budgetStatus,
  buildContext,
  consumptionPeriod,
  detectAnomalies,
  deviceHistory,
  recommendations,
  tariffInfo,
} from './analysis.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERIODS = ['7d', '30d', '12m'];

/** Erreur HTTP dont le message est une clé de traduction. */
class HttpError extends Error {
  constructor(status, key, details, params) {
    super(key);
    this.status = status;
    this.key = key;
    this.details = details;
    this.params = params;
  }
}

/** Valide et normalise les champs d'un appareil. `partial` autorise les champs absents (PUT partiel). */
function parseDevice(body, t, partial = false) {
  const errors = {};
  const out = {};
  const has = (k) => body[k] !== undefined && body[k] !== null && body[k] !== '';

  if (has('name')) {
    const name = String(body.name).trim();
    if (name.length < 2 || name.length > 60) errors.name = t('err.name.length');
    else out.name = name;
  } else if (!partial) errors.name = t('err.name.required');

  if (has('category')) {
    if (!CATEGORIES[body.category]) errors.category = t('err.category');
    else out.category = body.category;
  } else if (!partial) out.category = 'other';

  if (has('room')) out.room = String(body.room).trim().slice(0, 40);
  else if (!partial) out.room = '';

  const num = (key, min, max, required) => {
    const label = t(`field.${key}`);
    if (has(key)) {
      const v = Number(body[key]);
      if (!Number.isFinite(v) || v < min || v > max) errors[key] = t('err.range', { label, min, max });
      else out[key] = Math.round(v * 100) / 100;
    } else if (!partial && required) errors[key] = t('err.required', { label });
    else if (!partial) out[key] = 0;
  };
  num('powerW', 1, 10000, true);
  num('hoursPerDay', 0, 24, true);
  num('standbyW', 0, 200, false);

  if (Object.keys(errors).length) throw new HttpError(422, 'err.invalid', errors);
  return out;
}

function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = verifyToken(token);
  const user = userId && store.findUserById(userId);
  if (!user) return next(new HttpError(401, 'err.session'));
  req.user = user;
  next();
}

/** Appareils de l'utilisateur avec noms et pièces dans sa langue (les appareils de démo sont traduits). */
function localizedDevices(req) {
  const { deviceName, room } = req.i18n;
  return store.listDevices(req.user.id).map((d) => ({ ...d, name: deviceName(d), room: room(d.room) }));
}

function context(req) {
  return buildContext(localizedDevices(req), store.getBudget(req.user.id), new Date(), req.i18n);
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: CORS_ORIGINS.length ? (origin, cb) => cb(null, !origin || CORS_ORIGINS.includes(origin)) : true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use((req, _res, next) => {
    req.i18n = makeI18n(resolveLang(req));
    next();
  });

  const api = express.Router();

  api.get('/health', (_req, res) => res.json({ status: 'ok', mode: 'demo', time: new Date().toISOString() }));

  api.get('/meta', (req, res) =>
    res.json({
      categories: Object.keys(CATEGORIES),
      periods: PERIODS,
      languages: ['fr', 'en', 'ar'],
      dataNotice: req.i18n.t('meta.notice'),
    }),
  );

  // ---------- auth ----------
  api.post('/auth/register', (req, res) => {
    const { t } = req.i18n;
    const { name, email, password } = req.body || {};
    const errors = {};
    if (!name || String(name).trim().length < 2) errors.name = t('err.reg.name');
    if (!email || !EMAIL_RE.test(String(email).trim())) errors.email = t('err.reg.email');
    if (!password || String(password).length < 6) errors.password = t('err.reg.password');
    if (Object.keys(errors).length) throw new HttpError(422, 'err.invalid', errors);
    if (store.findUserByEmail(email)) throw new HttpError(409, 'err.reg.taken', { email: t('err.reg.used') });
    const user = store.createUser({ name: String(name), email: String(email), password: String(password) });
    res.status(201).json({ token: createToken(user.id), user: store.publicUser(user) });
  });

  api.post('/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const user = email && store.findUserByEmail(email);
    if (!user || !password || !verifyPassword(password, user.salt, user.passwordHash)) {
      throw new HttpError(401, 'err.login');
    }
    res.json({ token: createToken(user.id), user: store.publicUser(user) });
  });

  api.get('/auth/me', requireAuth, (req, res) => res.json({ user: store.publicUser(req.user) }));

  // ---------- tableau de bord ----------
  api.get('/dashboard', requireAuth, (req, res) => {
    const period = PERIODS.includes(req.query.period) ? req.query.period : '30d';
    const ctx = context(req);
    const consumption = consumptionPeriod(ctx, period);
    const anomalies = detectAnomalies(ctx);
    const budget = budgetStatus(ctx);
    const recs = recommendations(ctx, anomalies, budget);
    res.json({
      period,
      consumption,
      budget: { ...budget, daily: undefined },
      alerts: alertsFrom(ctx, anomalies, budget).slice(0, 4),
      recommendations: recs.slice(0, 3),
      potentialSavings: {
        kwhMonth: Math.round(recs.reduce((s, r) => s + r.savingsKwhMonth, 0)),
        dhMonth: Math.round(recs.reduce((s, r) => s + r.savingsDhMonth, 0)),
      },
      tariff: tariffInfo(ctx),
    });
  });

  api.get('/consumption', requireAuth, (req, res) => {
    const period = PERIODS.includes(req.query.period) ? req.query.period : '30d';
    const ctx = context(req);
    res.json({ ...consumptionPeriod(ctx, period), tariff: tariffInfo(ctx) });
  });

  api.get('/live', requireAuth, (req, res) => res.json(livePower(localizedDevices(req))));

  // ---------- appareils ----------
  api.get('/devices', requireAuth, (req, res) => {
    const ctx = context(req);
    const month = consumptionPeriod(ctx, '30d');
    const anomalies = detectAnomalies(ctx);
    const devices = ctx.devices.map((d) => {
      const b = month.breakdown.find((x) => x.id === d.id);
      const a = anomalies.find((x) => x.deviceId === d.id);
      return {
        id: d.id,
        name: d.name,
        category: d.category,
        room: d.room,
        powerW: d.powerW,
        hoursPerDay: d.hoursPerDay,
        standbyW: d.standbyW || 0,
        createdAt: d.createdAt,
        kwh30d: b ? b.kwh : 0,
        cost30d: b ? b.cost : 0,
        share: b ? b.share : 0,
        anomaly: a ? { severity: a.severity, increasePct: a.increasePct } : null,
      };
    });
    res.json({ devices, total30d: month.total, cost30d: month.cost });
  });

  api.post('/devices', requireAuth, (req, res) => {
    const data = parseDevice(req.body || {}, req.i18n.t);
    if (store.listDevices(req.user.id).length >= 50) throw new HttpError(400, 'err.device.limit');
    res.status(201).json({ device: store.addDevice(req.user.id, data) });
  });

  api.put('/devices/:id', requireAuth, (req, res) => {
    const data = parseDevice(req.body || {}, req.i18n.t, true);
    const dev = store.updateDevice(req.user.id, req.params.id, data);
    if (!dev) throw new HttpError(404, 'err.device.notFound');
    res.json({ device: dev });
  });

  api.delete('/devices/:id', requireAuth, (req, res) => {
    if (!store.deleteDevice(req.user.id, req.params.id)) throw new HttpError(404, 'err.device.notFound');
    res.status(204).end();
  });

  // ---------- analyse ----------
  api.get('/insights', requireAuth, (req, res) => {
    const ctx = context(req);
    const anomalies = detectAnomalies(ctx);
    const budget = budgetStatus(ctx);
    const recs = recommendations(ctx, anomalies, budget);
    const enriched = anomalies.map((a) => ({
      ...a,
      history: a.deviceId ? deviceHistory(ctx, a.deviceId, 30) : null,
      recommendation: recs.find((r) => r.deviceId && r.deviceId === a.deviceId) || null,
    }));
    const totalHistory = ctx.series.slice(-30).map((d) => ({ date: d.date, kwh: Math.round(d.total * 100) / 100 }));
    res.json({
      anomalies: enriched,
      totalHistory,
      forecast: {
        kwh: Math.round(ctx.forecastKwh),
        cost: Math.round(ctx.forecastCost),
        method: req.i18n.t('forecast.method'),
      },
      tariff: tariffInfo(ctx),
      method: req.i18n.t('insights.method'),
    });
  });

  api.get('/recommendations', requireAuth, (req, res) => {
    const ctx = context(req);
    const anomalies = detectAnomalies(ctx);
    const budget = budgetStatus(ctx);
    const recs = recommendations(ctx, anomalies, budget);
    res.json({
      recommendations: recs,
      totalSavingsKwhMonth: Math.round(recs.reduce((s, r) => s + r.savingsKwhMonth, 0)),
      totalSavingsDhMonth: Math.round(recs.reduce((s, r) => s + r.savingsDhMonth, 0)),
    });
  });

  // ---------- budget ----------
  api.get('/budget', requireAuth, (req, res) => {
    const ctx = context(req);
    res.json({ budget: budgetStatus(ctx), tariff: tariffInfo(ctx) });
  });

  api.put('/budget', requireAuth, (req, res) => {
    const { t, cur } = req.i18n;
    const { monthlyDh, alertPercent } = req.body || {};
    const errors = {};
    const patch = {};
    if (monthlyDh !== undefined) {
      const v = Number(monthlyDh);
      if (!Number.isFinite(v) || v < 10 || v > 100000) errors.monthlyDh = t('err.budget.range', { cur });
      else patch.monthlyDh = Math.round(v);
    }
    if (alertPercent !== undefined) {
      const v = Number(alertPercent);
      if (!Number.isFinite(v) || v < 50 || v > 100) errors.alertPercent = t('err.alert.range');
      else patch.alertPercent = Math.round(v);
    }
    if (Object.keys(errors).length) throw new HttpError(422, 'err.invalid', errors);
    store.setBudget(req.user.id, patch);
    const ctx = context(req);
    res.json({ budget: budgetStatus(ctx), tariff: tariffInfo(ctx) });
  });

  // ---------- démo ----------
  api.post('/demo/reset', requireAuth, (req, res) => {
    store.resetUserData(req.user.id);
    res.json({ ok: true });
  });

  api.use((_req, _res, next) => next(new HttpError(404, 'err.route')));
  app.use('/api', api);

  // Frontend compilé (déploiement en un seul service)
  if (fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
    app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api(\/|$)).*/, (_req, res) => res.sendFile(path.join(FRONTEND_DIST, 'index.html')));
  } else {
    app.get('/', (_req, res) => res.json({ name: 'WattWise API', status: 'ok', docs: '/api/health' }));
  }

  // Gestion des erreurs
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    const t = (req.i18n || makeI18n('fr')).t;
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: t('err.json') });
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    const message = status >= 500 ? t('err.internal') : err.key ? t(err.key, err.params) : err.message;
    res.status(status).json({ error: message, details: err.details });
  });

  return app;
}
