const RAW_API_URL = (import.meta.env.VITE_API_URL || '').trim();
export const API_BASE = RAW_API_URL ? RAW_API_URL.replace(/\/+$/, '') : '/api';

export const TOKEN_STORAGE_KEY = 'contentflow_token';

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (/^(https?:|blob:|data:)/i.test(pathOrUrl)) return pathOrUrl;

  if (API_BASE.startsWith('http')) {
    try {
      const origin = new URL(API_BASE).origin;
      return `${origin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
    } catch {
      return pathOrUrl;
    }
  }
  return pathOrUrl;
}

async function request(endpoint, { method = 'GET', body, isFormData = false, token } = {}) {
  const authToken = token ?? localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = {};

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (body && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
};

export const postsApi = {
  getStats: () => request('/posts/stats'),
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'All') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request(`/posts${qs ? `?${qs}` : ''}`);
  },
  getOne: (id) => request(`/posts/${id}`),
  create: (formData) => request('/posts', { method: 'POST', body: formData, isFormData: true }),
  update: (id, formData) => request(`/posts/${id}`, { method: 'PUT', body: formData, isFormData: true }),
  remove: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
};
