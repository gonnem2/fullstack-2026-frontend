// src/api/api.js
// Совместимый с AuthContext:
//   import api from '../api/api'         → api.auth.login/logout/isAuthenticated, api.getProfile()
//   import { auth } from '../api/api.js' → тот же объект (для Register.jsx)
//   import { TransactionAPI, FileAPI }   → для страниц лаб. 3

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1';

// ─── Токен ────────────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('access_token');
}

function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ─── Обработка ответа ─────────────────────────────────────────────────────────

async function handleResponse(res) {
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body?.detail === 'string') {
        message = body.detail;
      } else if (Array.isArray(body?.detail)) {
        message = body.detail.map((e) => e.msg ?? JSON.stringify(e)).join('; ');
      }
    } catch {}
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
// Доступен как api.auth.XXX И как import { auth }

export const auth = {
  login: async (credentials) => {
    const form = new URLSearchParams();
    // поддерживаем { username, email, password } и просто строки
    form.append('username', credentials?.username ?? credentials?.email ?? credentials ?? '');
    form.append('password', credentials?.password ?? '');
    const res = await fetch(`${BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const data = await handleResponse(res);
    if (data?.access_token) {
      localStorage.setItem('access_token', data.access_token);
    }
    return data;
  },

  register: (payload) =>
    fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handleResponse),

  logout: () => localStorage.removeItem('access_token'),

  isAuthenticated: () => !!getToken(),
};

// ─── Базовый клиент (default export) ─────────────────────────────────────────

const api = {
  get: (path) =>
    fetch(`${BASE}${path}`, { headers: authHeaders() }).then(handleResponse),

  post: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handleResponse),

  patch: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handleResponse),

  put: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(body),
    }).then(handleResponse),

  delete: (path) =>
    fetch(`${BASE}${path}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handleResponse),

  // multipart — Content-Type браузер добавит сам
  upload: (path, formData) =>
    fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {},
      body: formData,
    }).then(handleResponse),

  // ── Профиль — используется в AuthContext: api.getProfile() ──
  getProfile: () =>
    fetch(`${BASE}/users/me`, { headers: authHeaders() }).then(handleResponse),

  // ── auth как свойство — используется в AuthContext: api.auth.XXX ──
  auth,
};

export default api;

// ─── TransactionAPI ───────────────────────────────────────────────────────────

export const TransactionAPI = {
  list: (queryString) => api.get(`/transactions/?${queryString}`),
  get:  (id)          => api.get(`/transactions/${id}`),
  create: (data)      => api.post('/transactions/', data),
  update: (id, data)  => api.patch(`/transactions/${id}`, data),
  delete: (id)        => api.delete(`/transactions/${id}`),
  categories: ()      => api.get('/transactions/categories/list'),
};

// ─── FileAPI ─────────────────────────────────────────────────────────────────

export const FileAPI = {
  list: (transactionId) => api.get(`/files/transaction/${transactionId}`),

  upload: (transactionId, file) => {
    const form = new FormData();
    form.append('transaction_id', transactionId);
    form.append('file', file);
    return api.upload('/files/upload', form);
  },

  downloadUrl: (fileId) => api.get(`/files/${fileId}/download-url`),
  delete: (fileId)      => api.delete(`/files/${fileId}`),
};