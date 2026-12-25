import { clearAuth, getAuth, saveAuth } from '../services/authStorage';

const API_BASE = process.env.REACT_APP_API_URL || 'https://api.instantpathloans.com';

const SESSION_FAILURE_MESSAGES = new Set([
  'Authentication required',
  'Account no longer exists',
  'Account is deactivated',
  'Session expired. Please sign in again.',
  'Invalid or expired token',
  'Invalid or expired refresh token',
  'Admin access required',
  'This action is only available to customer accounts',
]);

const REFRESHABLE_MESSAGES = new Set([
  'Access token expired',
  'Invalid or expired token',
  'Session expired. Please sign in again.',
  'Authentication required',
]);

let refreshPromise = null;

function isCredentialAttempt(path) {
  return path === '/api/auth/login' || path === '/api/auth/admin/login';
}

function handleAuthFailure(status, path, message) {
  // A wrong password on the login form is not an expired session.
  if (isCredentialAttempt(path)) {
    return;
  }

  const isSessionFailure =
    status === 401 ||
    (status === 403 && SESSION_FAILURE_MESSAGES.has(message));

  if (!isSessionFailure) {
    return;
  }

  clearAuth();

  if (typeof window === 'undefined') {
    return;
  }

  const currentPath = window.location.pathname;
  const onAdminPage = currentPath.startsWith('/admin');
  const isAdminRoute = path.startsWith('/api/admin') || path.startsWith('/api/auth/admin') || onAdminPage;
  const loginPath = isAdminRoute ? '/admin/login' : '/login';
  const alreadyOnLogin = currentPath === loginPath || currentPath.startsWith(`${loginPath}/`);

  if (!alreadyOnLogin) {
    window.location.replace(loginPath);
  }
}

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const auth = getAuth();

      if (!auth?.refreshToken) {
        throw new ApiError('Session expired. Please sign in again.', 401);
      }

      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new ApiError(
          data.message || 'Session expired. Please sign in again.',
          response.status,
          data.errors || []
        );
      }

      saveAuth(data.data.token, data.data.user, data.data.refreshToken);
      return data.data.token;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function parseResponse(response, path, options = {}) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data.message || 'Something went wrong';
    const canRefresh =
      !options._retry &&
      path !== '/api/auth/refresh' &&
      response.status === 401 &&
      REFRESHABLE_MESSAGES.has(message);

    if (canRefresh) {
      try {
        const nextToken = await refreshAccessToken();
        return apiRequest(path, { ...options, token: nextToken, _retry: true });
      } catch (refreshError) {
        handleAuthFailure(
          refreshError.status || 401,
          path,
          refreshError.message || 'Session expired. Please sign in again.'
        );
        throw refreshError;
      }
    }

    handleAuthFailure(response.status, path, message);
    throw new ApiError(message, response.status, data.errors || []);
  }

  return data;
}

export async function apiRequest(path, options = {}) {
  const { token, body, headers, _retry, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const effectiveToken = getAuth()?.token || token;

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
      ...headers,
    },
    body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  return parseResponse(response, path, { ...options, _retry });
}

export { API_BASE, refreshAccessToken };

