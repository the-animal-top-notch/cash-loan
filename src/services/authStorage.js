const TOKEN_KEY = 'instant-path-token';
const REFRESH_TOKEN_KEY = 'instant-path-refresh-token';
const USER_KEY = 'instant-path-user';

export function saveAuth(token, user, refreshToken) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function getAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);

  if (!token || !userRaw) {
    return null;
  }

  try {
    return {
      token,
      refreshToken: refreshToken || null,
      user: JSON.parse(userRaw),
    };
  } catch {
    clearAuth();
    return null;
  }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getDisplayName(user) {
  if (!user) {
    return 'User';
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  if (fullName) {
    return fullName;
  }

  if (user.username) {
    return user.username;
  }

  return user.phone || 'User';
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.errors?.length) {
    return error.errors.map((item) => item.message).join(' ');
  }

  return error?.message || fallback;
}

export function isAdmin(user) {
  return user?.role === 'admin' || user?.role === 'super_admin';
}

export function isSuperAdmin(user) {
  return user?.role === 'super_admin';
}

export function getAdminRoleLabel(user) {
  if (user?.role === 'super_admin') {
    return 'Super Admin';
  }

  if (user?.role === 'admin') {
    return 'Admin';
  }

  return null;
}
