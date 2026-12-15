import axios from 'axios';

export const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const api = axios.create({ baseURL: API, timeout: 30000 });

export const TOKEN_KEY = 'giftora_token';
api.interceptors.request.use(c => {
  try { const t = localStorage.getItem(TOKEN_KEY); if (t) c.headers.Authorization = `Bearer ${t}`; } catch { /* storage blocked */ }
  return c;
});
api.interceptors.response.use(r => r, e => {
  // Session expired or account disabled: drop the token so the UI returns to signed-out state.
  if (e.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && !/\/auth\/(login|register)/.test(e.config?.url || '')) window.dispatchEvent(new Event('giftora:unauthorized'));
  return Promise.reject(e);
});
export default api;

/** Human-readable message from an axios error. */
export const errMsg = (e, fallback = 'Something went wrong. Please try again.') =>
  e?.response?.data?.message || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Check your connection.' : e?.message && !e.response ? e.message : fallback);

export const mediaUrl = p => {
  if (!p) return '';
  if (/^(https?:|data:|blob:)/.test(p)) return p;
  const base = import.meta.env.VITE_MEDIA_URL ?? (API.startsWith('http') ? API.replace(/\/api$/, '') : '');
  return `${base}${p}`;
};

/** Authenticated file download (CSV exports). */
export async function download(path, params = {}, filename = 'export.csv') {
  const res = await api.get(path, { params, responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
