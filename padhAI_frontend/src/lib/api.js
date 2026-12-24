import { clearSession, getToken } from './session';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// One place for every request: adds the login, reads errors, and ends the session
// when the server says it has expired.
export async function api(path, body, { method = body ? 'POST' : 'GET', timeout = 100_000 } = {}) {
  const token = getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    throw new ApiError(
      error.name === 'AbortError'
        ? 'That took too long. Please try again.'
        : 'Could not reach the padhAI server. Check your connection and try again.',
      0
    );
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      clearSession();
      sessionStorage.setItem('loginNotice', 'Your session ended. Log in again to continue.');
    }
    throw new ApiError(data.msg || data.message || data.error || 'Something went wrong. Please try again.', response.status);
  }
  return data;
}
