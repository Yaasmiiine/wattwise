import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(here, '..');

// Charge backend/.env s'il existe (les variables déjà définies par l'hébergeur restent prioritaires).
const envFile = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envFile) && typeof process.loadEnvFile === 'function') process.loadEnvFile(envFile);
export const PORT = Number(process.env.PORT) || 4000;
export const IS_PROD = process.env.NODE_ENV === 'production';
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT_DIR, 'data');

// Dossier du frontend compilé : servi par le backend s'il existe (déploiement en un seul service).
export const FRONTEND_DIST = process.env.FRONTEND_DIST
  ? path.resolve(process.env.FRONTEND_DIST)
  : path.resolve(ROOT_DIR, '..', 'frontend', 'dist');

// Liste d'origines autorisées séparées par des virgules. Vide = toutes les origines.
export const CORS_ORIGINS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

let secret = process.env.JWT_SECRET;
if (!secret) {
  if (IS_PROD) {
    console.warn('[wattwise] JWT_SECRET absent : un secret aléatoire est utilisé (les sessions expirent au redémarrage).');
    secret = crypto.randomBytes(32).toString('hex');
  } else {
    secret = 'wattwise-dev-secret-change-me';
  }
}
export const TOKEN_SECRET = secret;
export const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours

export const DEMO_USER = {
  name: 'Compte Démo',
  email: 'demo@wattwise.ma',
  password: 'demo1234',
};
