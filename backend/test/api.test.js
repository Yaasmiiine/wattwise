import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

// Base de données isolée dans un dossier temporaire
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wattwise-test-'));
process.env.DATA_DIR = tmp;
process.env.FRONTEND_DIST = path.join(tmp, 'no-frontend');

const { createApp } = await import('../src/app.js');
const { load } = await import('../src/store.js');

let server;
let base;
let token;

async function call(method, url, body, auth = true) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

before(async () => {
  load();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(() => {
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('health', async () => {
  const r = await call('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
});

test('routes protégées sans jeton -> 401', async () => {
  const r = await call('GET', '/dashboard', null, false);
  assert.equal(r.status, 401);
});

test('connexion au compte démo', async () => {
  const bad = await call('POST', '/auth/login', { email: 'demo@wattwise.ma', password: 'wrong' });
  assert.equal(bad.status, 401);
  const r = await call('POST', '/auth/login', { email: 'demo@wattwise.ma', password: 'demo1234' });
  assert.equal(r.status, 200);
  assert.ok(r.body.token);
  token = r.body.token;
});

test('tableau de bord pour chaque période', async () => {
  for (const p of ['7d', '30d', '12m']) {
    const r = await call('GET', `/dashboard?period=${p}`);
    assert.equal(r.status, 200);
    assert.ok(r.body.consumption.points.length > 0);
    assert.ok(r.body.consumption.total > 0);
    assert.ok(r.body.budget.spent >= 0);
  }
});

test('anomalie de démonstration détectée sur le chauffe-eau', async () => {
  const r = await call('GET', '/insights');
  assert.equal(r.status, 200);
  const a = r.body.anomalies.find((x) => x.category === 'water_heating');
  assert.ok(a, 'anomalie chauffe-eau attendue');
  assert.ok(a.increasePct >= 35);
  assert.ok(a.recommendation);
});

test('CRUD appareils', async () => {
  const invalid = await call('POST', '/devices', { name: 'x', powerW: -1 });
  assert.equal(invalid.status, 422);

  const created = await call('POST', '/devices', { name: 'Bouilloire', category: 'cooking', powerW: 2000, hoursPerDay: 0.2, room: 'Cuisine' });
  assert.equal(created.status, 201);
  const id = created.body.device.id;

  const updated = await call('PUT', `/devices/${id}`, { hoursPerDay: 0.5 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.device.hoursPerDay, 0.5);
  assert.equal(updated.body.device.name, 'Bouilloire');

  const list = await call('GET', '/devices');
  assert.ok(list.body.devices.some((d) => d.id === id && d.kwh30d > 0));

  const del = await call('DELETE', `/devices/${id}`);
  assert.equal(del.status, 204);
  const del2 = await call('DELETE', `/devices/${id}`);
  assert.equal(del2.status, 404);
});

test('budget', async () => {
  const bad = await call('PUT', '/budget', { monthlyDh: 1 });
  assert.equal(bad.status, 422);
  const r = await call('PUT', '/budget', { monthlyDh: 500, alertPercent: 90 });
  assert.equal(r.status, 200);
  assert.equal(r.body.budget.monthlyDh, 500);
  assert.ok(r.body.budget.daily.length >= 1);
});

test('inscription puis doublon', async () => {
  const r = await call('POST', '/auth/register', { name: 'Test', email: 'test@exemple.ma', password: 'secret1' }, false);
  assert.equal(r.status, 201);
  const dup = await call('POST', '/auth/register', { name: 'Test', email: 'TEST@exemple.ma', password: 'secret1' }, false);
  assert.equal(dup.status, 409);
});

test('recommandations et puissance en direct', async () => {
  const r = await call('GET', '/recommendations');
  assert.equal(r.status, 200);
  assert.ok(r.body.recommendations.length > 0);
  const live = await call('GET', '/live');
  assert.equal(live.status, 200);
  assert.ok(live.body.totalW >= 0);
});

test('route API inconnue -> 404 JSON', async () => {
  const r = await call('GET', '/nope');
  assert.equal(r.status, 404);
  assert.ok(r.body.error);
});

test('prix du kWh déterminé par la tranche de la consommation mensuelle prévue', async () => {
  const r = await call('GET', '/budget');
  const tf = r.body.tariff;
  assert.ok(tf.avgDailyKwh > 0);
  assert.ok(tf.projectedKwh > 0);
  const tier = tf.tiers[tf.appliedTier.index];
  assert.ok(tf.projectedKwh >= tier.from - 1 && (tier.upTo === null || tf.projectedKwh <= tier.upTo));
  assert.equal(tf.price, tier.price);
  // la dépense estimée = consommation du mois × prix de la tranche
  assert.ok(Math.abs(r.body.budget.spent - r.body.budget.mtdKwh * tf.price) < 1);
});

test('textes traduits selon la langue (fr / en / ar)', async () => {
  const get = async (lang) => {
    const res = await fetch(`${base}/insights`, { headers: { Authorization: `Bearer ${token}`, 'X-Lang': lang } });
    return res.json();
  };
  const [fr, en, ar] = await Promise.all([get('fr'), get('en'), get('ar')]);
  assert.match(fr.anomalies[0].title, /Hausse inhabituelle/);
  assert.match(en.anomalies[0].title, /Unusual increase: Electric water heater/);
  assert.match(ar.anomalies[0].title, /ارتفاع غير معتاد/);
  const err = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lang': 'en' }, body: JSON.stringify({ email: 'x@y.z', password: 'nope' }) });
  assert.equal((await err.json()).error, 'Incorrect email or password.');
});
