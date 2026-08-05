import { apiRequest } from './client';

export function normalizePhone(phone) {
  let normalized = phone.replace(/\s+/g, '').replace(/^\+/, '');

  if (normalized.startsWith('0')) {
    normalized = `264${normalized.slice(1)}`;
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
