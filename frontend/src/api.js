const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export function getToken() { return localStorage.getItem('token'); }

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the server. Is the Django backend running?');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.detail || Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : v}`).join(' | ')
      || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export const money = (v) => `৳${Number(v).toFixed(2)}`;
export const titleCase = (s) => (s || '').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
