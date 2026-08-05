import { apiRequest } from './client';

function withToken(token) {
  return { token };
}

export function getDashboard(token) {
  return apiRequest('/api/dashboard', withToken(token));
}

export function applyForLoan(token, payload) {
  return apiRequest('/api/dashboard/apply', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getApplications(token) {
  return apiRequest('/api/dashboard/applications', withToken(token));
}

export function submitNomination(token, payload) {
  return apiRequest('/api/dashboard/community/nominations', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getNominations(token) {
  return apiRequest('/api/dashboard/community/nominations', withToken(token));
}

export function submitIssue(token, payload) {
  return apiRequest('/api/dashboard/issues', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getIssues(token) {
  return apiRequest('/api/dashboard/issues', withToken(token));
}
