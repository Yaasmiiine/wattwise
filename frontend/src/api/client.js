import { getLang, translate } from '../i18n/index.jsx';

const BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;
const TOKEN_KEY = 'wattwise_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || {};
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(method, path, body) {
  const headers = { Accept: 'application/json', 'X-Lang': getLang() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(translate('api.unreachable'), 0);
  }

  if (res.status === 204) return null;
  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError(translate('api.unexpected'), res.status);
  }

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    throw new ApiError(data?.error || translate('api.error', { status: res.status }), res.status, data?.details);
  }
  return data;
}

export const api = {
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  register: (payload) => request('POST', '/auth/register', payload),
  me: () => request('GET', '/auth/me'),
  meta: () => request('GET', '/meta'),
  dashboard: (period) => request('GET', `/dashboard?period=${period}`),
  consumption: (period) => request('GET', `/consumption?period=${period}`),
  live: () => request('GET', '/live'),
  devices: () => request('GET', '/devices'),
  createDevice: (d) => request('POST', '/devices', d),
  updateDevice: (id, d) => request('PUT', `/devices/${id}`, d),
  deleteDevice: (id) => request('DELETE', `/devices/${id}`),
  insights: () => request('GET', '/insights'),
  recommendations: () => request('GET', '/recommendations'),
  budget: () => request('GET', '/budget'),
  saveBudget: (b) => request('PUT', '/budget', b),
  resetDemo: () => request('POST', '/demo/reset'),
};
