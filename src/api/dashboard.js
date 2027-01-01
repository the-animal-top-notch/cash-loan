import { apiRequest } from './client';

function withToken(token) {
  return { token };
}

export function getDashboard(token) {
  return apiRequest('/api/dashboard', withToken(token));
}

export function getFinancialInsights(token) {
  return apiRequest('/api/dashboard/financial-insights', withToken(token));
}

export function applyForLoan(token, payload) {
  return apiRequest('/api/dashboard/apply', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function acceptLoanOffer(token, applicationId, payload) {
  return apiRequest(`/api/dashboard/applications/${applicationId}/accept`, {
    method: 'POST',
    token,
    body: payload,
  });
}

export function declineLoanOffer(token, applicationId) {
  return apiRequest(`/api/dashboard/applications/${applicationId}/decline`, {
    method: 'POST',
    token,
  });
}

export function updateApplication(token, applicationId, payload) {
  return apiRequest(`/api/dashboard/applications/${applicationId}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function deleteApplication(token, applicationId) {
  return apiRequest(`/api/dashboard/applications/${applicationId}`, {
    method: 'DELETE',
    token,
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

export function updateNomination(token, nominationId, payload) {
  return apiRequest(`/api/dashboard/community/nominations/${nominationId}`, {
    method: 'PATCH',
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

export function submitSuggestion(token, payload) {
  return apiRequest('/api/dashboard/suggestions', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getSuggestions(token) {
  return apiRequest('/api/dashboard/suggestions', withToken(token));
}

export function getProfile(token) {
  return apiRequest('/api/dashboard/profile', withToken(token));
}

export function updateProfile(token, payload) {
  return apiRequest('/api/dashboard/profile', {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function changePassword(token, payload) {
  return apiRequest('/api/dashboard/profile/password', {
    method: 'PATCH',
    token,
    body: payload,
  });
}
