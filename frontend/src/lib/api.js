const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const FILE_BASE = process.env.NEXT_PUBLIC_FILE_URL || 'http://localhost:5000';

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('jp_token');
}

export function getUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('jp_user');
  return raw ? JSON.parse(raw) : null;
}

export function setAuthSession(token, user) {
  localStorage.setItem('jp_token', token);
  localStorage.setItem('jp_user', JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem('jp_token');
  localStorage.removeItem('jp_user');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}