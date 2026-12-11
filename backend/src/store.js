/**
 * Stockage minimaliste dans un fichier JSON (suffisant pour le prototype).
 * Évolution prévue : remplacer par MySQL (voir README).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, DEMO_USER } from './config.js';
import { hashPassword } from './auth.js';
import { seedDevices } from './simulation.js';

const DB_FILE = path.join(DATA_DIR, 'db.json');
const DEFAULT_BUDGET = { monthlyDh: 400, alertPercent: 80 };

let db = { users: [], devices: {}, budgets: {} };

export function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function persist() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    // Sur certains hébergeurs le disque est en lecture seule : on continue en mémoire.
    console.warn('[wattwise] Impossible d’écrire la base JSON, stockage en mémoire uniquement :', err.message);
  }
}

export function load() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      db = { users: parsed.users || [], devices: parsed.devices || {}, budgets: parsed.budgets || {} };
    }
  } catch (err) {
    console.warn('[wattwise] Base JSON illisible, réinitialisation :', err.message);
    db = { users: [], devices: {}, budgets: {} };
  }
  ensureDemoUser();
}

function ensureDemoUser() {
  let demo = db.users.find((u) => u.email === DEMO_USER.email);
  if (!demo) {
    demo = createUser({ name: DEMO_USER.name, email: DEMO_USER.email, password: DEMO_USER.password, isDemo: true });
  }
}

function seedFor(userId) {
  db.devices[userId] = seedDevices().map((d) => ({ id: newId('dev'), seedKey: d.name, createdAt: new Date().toISOString(), ...d }));
  db.budgets[userId] = { ...DEFAULT_BUDGET };
}

// ---------- utilisateurs ----------

export function findUserByEmail(email) {
  return db.users.find((u) => u.email === String(email).trim().toLowerCase()) || null;
}

export function findUserById(id) {
  return db.users.find((u) => u.id === id) || null;
}

export function createUser({ name, email, password, isDemo = false }) {
  const { salt, hash } = hashPassword(password);
  const user = {
    id: newId('usr'),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    salt,
    passwordHash: hash,
    isDemo,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  seedFor(user.id);
  persist();
  return user;
}

export function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, isDemo: !!u.isDemo, createdAt: u.createdAt };
}

export function resetUserData(userId) {
  seedFor(userId);
  persist();
}

// ---------- appareils ----------

export function listDevices(userId) {
  if (!db.devices[userId]) seedFor(userId);
  return db.devices[userId];
}

export function addDevice(userId, data) {
  const dev = { id: newId('dev'), createdAt: new Date().toISOString(), ...data };
  listDevices(userId).push(dev);
  persist();
  return dev;
}

export function updateDevice(userId, id, data) {
  const list = listDevices(userId);
  const idx = list.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...data, id };
  persist();
  return list[idx];
}

export function deleteDevice(userId, id) {
  const list = listDevices(userId);
  const idx = list.findIndex((d) => d.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  persist();
  return true;
}

// ---------- budget ----------

export function getBudget(userId) {
  if (!db.budgets[userId]) db.budgets[userId] = { ...DEFAULT_BUDGET };
  return db.budgets[userId];
}

export function setBudget(userId, budget) {
  db.budgets[userId] = { ...getBudget(userId), ...budget };
  persist();
  return db.budgets[userId];
}
