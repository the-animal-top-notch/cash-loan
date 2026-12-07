import { apiRequest } from './client';

export const PHONE_FORMAT_MESSAGE =
  'Enter a valid phone number, such as 0812345678, 264812345678, or +264812345678.';

export const PHONE_PLACEHOLDER = '0812345678, 264812345678 or +264812345678';

function compactPhone(phone) {
  return String(phone || '').trim().replace(/[\s().-]/g, '');
}

export function isValidPhone(phone) {
  const compact = compactPhone(phone);
  return /^\+?(?:2648\d{4,11}|0\d{8,14}|\d{9,15})$/.test(compact);
}

export function normalizePhone(phone) {
  let normalized = compactPhone(phone).replace(/^\+/, '');

  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  }

  if (normalized.startsWith('0')) {
    normalized = `264${normalized.slice(1)}`;
  }

  if (normalized.startsWith('2640')) {
    normalized = `264${normalized.slice(4)}`;
  }

  return normalized;
}

export function sendOtp(phone, purpose) {
  return apiRequest('/api/auth/send-otp', {
    method: 'POST',
    body: { phone: normalizePhone(phone), purpose },
  });
}

export function verifyOtp(phone, otp, purpose) {
  return apiRequest('/api/auth/verify-otp', {
    method: 'POST',
    body: { phone: normalizePhone(phone), otp, purpose },
  });
}

export function register(payload) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: {
      ...payload,
      phone: normalizePhone(payload.phone),
    },
  });
}

export function login(phone, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: { phone: normalizePhone(phone), password },
  });
}

export function forgotPassword(phone) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { phone: normalizePhone(phone) },
  });
}

export function resetPassword(phone, otp, newPassword) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: {
      phone: normalizePhone(phone),
      otp,
      newPassword,
    },
  });
}
