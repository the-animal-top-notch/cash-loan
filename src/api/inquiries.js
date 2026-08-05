import { apiRequest } from './client';

export function submitContactForm(payload) {
  return apiRequest('/api/contact', {
    method: 'POST',
    body: payload,
  });
}

export function submitComplaintForm(payload) {
  return apiRequest('/api/complaints', {
    method: 'POST',
    body: payload,
  });
}
