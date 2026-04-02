const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1';

// ─── TOKEN ─────────────────────────────────────────────

function getToken() {
  return localStorage.getItem('access_token');
}

function authHeaders() {
  const token = getToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ─── RESPONSE ──────────────────────────────────────────

async function handleResponse(res) {
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) {
        message = JSON.stringify(body.detail);
      }
    } catch {}
    throw new Error(message);
  }

  if (res.status === 204) return null;
  return res.json();
}

// ─── AUTH ──────────────────────────────────────────────

export const auth = {
  login: async ({ username, password }) => {
    const form = new URLSearchParams();
    form.append('username', username);
    form.append('password', password);

    const res = await fetch(`${BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });

    const data = await handleResponse(res);

    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);

    return data;
  },

  register: (payload) =>
    fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handleResponse),

  logout: async () => {
    const refresh = localStorage.getItem('refresh_token');

    if (refresh) {
      await fetch(`${BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ refresh_token: refresh }),
      });
    }

    localStorage.clear();
  },

  isAuthenticated: () => !!getToken(),
};

// ─── BASE API ──────────────────────────────────────────

const api = {
  get: (url) =>
    fetch(`${BASE}${url}`, {
      headers: authHeaders(),
    }).then(handleResponse),

  post: (url, body) =>
    fetch(`${BASE}${url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(body),
    }).then(handleResponse),

  put: (url, body) =>
    fetch(`${BASE}${url}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(body),
    }).then(handleResponse),

  delete: (url) =>
    fetch(`${BASE}${url}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handleResponse),

  upload: (url, formData) =>
    fetch(`${BASE}${url}`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    }).then(handleResponse),

  getProfile: () =>
    fetch(`${BASE}/users/me`, {
      headers: authHeaders(),
    }).then(handleResponse),

  auth,
};

export default api;

// ─── INCOME ────────────────────────────────────────────

export const IncomeAPI = {
  list: (params = '') => api.get(`/income?${params}`),

  create: (formData) => api.upload('/income', formData),

  update: (id, data) => api.put(`/income/${id}`, data),

  delete: (id) => api.delete(`/income/${id}`),
};

// ─── SPENDING ──────────────────────────────────────────

export const SpendingAPI = {
  list: (params = '') => api.get(`/spending?${params}`),

  create: (formData) => api.upload('/spending', formData),

  update: (id, data) => api.put(`/spending/${id}`, data),

  delete: (id) => api.delete(`/spending/${id}`),
};

// ─── CATEGORIES ────────────────────────────────────────

export const CategoryAPI = {
  list: () => api.get('/categories/'),
};