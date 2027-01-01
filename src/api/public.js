import { apiRequest } from './client';

export function getLoanFees() {
  return apiRequest('/api/loan-fees');
}

export function getSiteStatus() {
  return apiRequest('/api/site-status');
}
