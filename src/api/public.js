import { apiRequest } from './client';

export function getLoanFees() {
  return apiRequest('/api/loan-fees');
}
