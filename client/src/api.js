const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const REQUEST_TIMEOUT_MS = 10000;

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });

    if (response.status === 204) return null;
    let data;
    try {
      data = await response.json();
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      data = {};
    }

    if (!response.ok) {
      const error = new Error(data.message || 'The request could not be completed.');
      error.status = response.status;
      error.conflicts = data.conflicts || [];
      error.errors = data.errors || [];
      throw error;
    }
    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('The API request timed out. Check that the server is running and try again.');
    }
    if (error.status) throw error;
    throw new Error('Could not reach the API. Check that the server is running.');
  } finally {
    window.clearTimeout(timeout);
  }
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  getHealth: () => request('/health'),
  getPosts: () => request('/posts'),
  getConflicts: () => request('/posts/conflicts'),
  createPost: (post) => request('/posts', json('POST', post)),
  updatePost: (id, post) => request(`/posts/${id}`, json('PUT', post)),
  updateStatus: (id, status, allowOverlap = false) => request(`/posts/${id}/status`, json('PATCH', { status, allowOverlap })),
  deletePost: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
};
