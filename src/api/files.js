import { API_BASE, ApiError, refreshAccessToken } from './client';
import { getAuth } from '../services/authStorage';

function normalizeUploadPath(assetPath) {
  if (!assetPath) {
    return '';
  }

  if (/^(https?:|blob:|data:)/i.test(assetPath)) {
    return assetPath;
  }

  return assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
}

async function fetchSecureFileResponse(assetPath, token) {
  const normalizedPath = normalizeUploadPath(assetPath);
  const query = new URLSearchParams({ path: normalizedPath });

  return fetch(`${API_BASE}/api/files?${query.toString()}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

export async function fetchSecureFileBlob(assetPath) {
  const normalizedPath = normalizeUploadPath(assetPath);

  if (!normalizedPath) {
    return null;
  }

  if (/^(blob:|data:)/i.test(normalizedPath)) {
    const response = await fetch(normalizedPath);
    return response.blob();
  }

  if (/^https?:/i.test(normalizedPath) && !normalizedPath.includes('/uploads/')) {
    const response = await fetch(normalizedPath);
    if (!response.ok) {
      throw new ApiError('Unable to load file', response.status);
    }
    return response.blob();
  }

  const pathForApi = normalizedPath.replace(API_BASE, '');
  let token = getAuth()?.token;
  let response = await fetchSecureFileResponse(pathForApi, token);

  if (response.status === 401) {
    try {
      token = await refreshAccessToken();
      response = await fetchSecureFileResponse(pathForApi, token);
    } catch (error) {
      throw error;
    }
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || 'Unable to load file', response.status);
  }

  return response.blob();
}

export async function createSecureFileObjectUrl(assetPath) {
  const blob = await fetchSecureFileBlob(assetPath);

  if (!blob) {
    return '';
  }

  return URL.createObjectURL(blob);
}

export { normalizeUploadPath };
