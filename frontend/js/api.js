/**
 * API client + login state.
 *  - Auth: stores the login token in the browser and tells pages who is logged in.
 *  - API:  one small function per backend endpoint.
 *
 * The API address is picked automatically:
 *  - opened from the Node server (any port, e.g. http://localhost:3000) -> "/api" (same server)
 *  - opened from Live Server or file://                                -> http://localhost:3000/api
 * In production, or if your backend PORT is not 3000, set API_PORT below
 * (or define window.API_BASE_URL before loading this file).
 */
(function () {
  'use strict';

  const API_PORT = 3000;
  const TOKEN_KEY = 'eventify_token';
  const USER_KEY = 'eventify_user';

  const Auth = {
    getToken() {
      try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
    },
    getUser() {
      try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
    },
    save(token, user) {
      try {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } catch { /* storage unavailable (private mode) */ }
    },
    clear() {
      try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      } catch { /* ignore */ }
    },
    isLoggedIn() { return Boolean(this.getToken() && this.getUser()); },
    isAdmin() { const u = this.getUser(); return Boolean(u && u.role === 'admin'); },
  };

  // Ports used by "static file" tools such as VS Code Live Server. When the page comes from one of
  // these (or from a file:// address) the API lives on the Node server instead.
  const STATIC_DEV_PORTS = ['5500', '5501', '5502', '5173', '4173', '8000', '8080'];
  const useDevServer = location.protocol === 'file:' || STATIC_DEV_PORTS.includes(location.port);
  const BASE = window.API_BASE_URL || (useDevServer ? `http://localhost:${API_PORT}/api` : '/api');

  class ApiError extends Error {
    constructor(message, status, errors) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.errors = errors || null;
    }
  }

  async function request(path, { method = 'GET', body, query } = {}) {
    const url = new URL(BASE + path, location.href);
    if (query) {
      Object.entries(query).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
      });
    }

    const headers = { Accept: 'application/json' };
    const token = Auth.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';

    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('Cannot reach the server. Please check your connection and try again.', 0);
    }

    let data = null;
    try { data = await res.json(); } catch { /* empty or non-JSON response */ }

    if (!res.ok) {
      // An expired or invalid token: log out and send the user to the login page.
      if (res.status === 401 && token) {
        Auth.clear();
        const here = location.pathname.split('/').pop() + location.search;
        if (!/login\.html|register\.html/.test(location.pathname)) {
          location.href = `login.html?expired=1&redirect=${encodeURIComponent(here)}`;
        }
      }
      throw new ApiError((data && data.message) || `Request failed (${res.status}).`, res.status, data && data.errors);
    }
    return data;
  }

  const API = {
    ApiError,
    auth: {
      register: (body) => request('/auth/register', { method: 'POST', body }),
      login: (body) => request('/auth/login', { method: 'POST', body }),
      me: () => request('/auth/me'),
    },
    events: {
      list: (query) => request('/events', { query }),
      explore: () => request('/events/explore'),
      get: (id) => request(`/events/${id}`),
      categories: () => request('/events/categories'),
      manageAll: () => request('/events/manage/all'),
      create: (body) => request('/events', { method: 'POST', body }),
      update: (id, body) => request(`/events/${id}`, { method: 'PUT', body }),
      remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
    },
    contact: {
      create: (body) => request('/contact', { method: 'POST', body }),
      list: () => request('/contact'),
      markRead: (id) => request(`/contact/${id}`, { method: 'PATCH' }),
    },
    bookings: {
      create: (body) => request('/bookings', { method: 'POST', body }),
      qr: (id, url) => request(`/bookings/${id}/qr`, { method: 'POST', body: { url } }),
      mine: () => request('/bookings/my'),
      cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'PATCH' }),
      all: () => request('/bookings'),
    },
    users: {
      list: () => request('/users'),
      update: (id, body) => request(`/users/${id}`, { method: 'PATCH', body }),
      remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
    },
  };

  window.Auth = Auth;
  window.API = API;
})();
