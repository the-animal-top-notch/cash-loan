import { apiRequest, API_BASE, ApiError, refreshAccessToken } from './client';
import { getAuth } from '../services/authStorage';

function parseDownloadFilename(contentDisposition, fallback) {
  if (!contentDisposition) {
    return fallback;
  }

  const match = contentDisposition.match(/filename="([^"]+)"/i);

  return match?.[1] || fallback;
}

function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function downloadAdminExport(path, token, fallbackFilename) {
  let effectiveToken = getAuth()?.token || token;

  let response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${effectiveToken}`,
    },
  });

  if (response.status === 401) {
    effectiveToken = await refreshAccessToken();
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${effectiveToken}`,
      },
    });
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || 'Download failed', response.status, data.errors || []);
  }

  const blob = await response.blob();
  const filename = parseDownloadFilename(response.headers.get('Content-Disposition'), fallbackFilename);
  triggerFileDownload(blob, filename);
}

export function adminLogin(email, password) {
  return apiRequest('/api/auth/admin/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function adminForgotPassword(email) {
  return apiRequest('/api/auth/admin/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export function adminVerifyResetOtp(email, otp) {
  return apiRequest('/api/auth/admin/verify-otp', {
    method: 'POST',
    body: { email, otp },
  });
}

export function adminResetPassword(email, otp, newPassword) {
  return apiRequest('/api/auth/admin/reset-password', {
    method: 'POST',
    body: { email, otp, newPassword },
  });
}

export function getAdminOverview(token) {
  return apiRequest('/api/admin/overview', { token });
}

export function getAdminActivityStats(token) {
  return apiRequest('/api/admin/activity-stats', { token });
}

export function getAdminProfitSummary(token, month = '') {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiRequest(`/api/admin/profit-summary${query}`, { token });
}

export function getAdminApplications(token, { search = '', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({
    search,
    page: String(page),
    limit: String(limit),
  });

  return apiRequest(`/api/admin/applications?${params}`, { token });
}

export function getAdminLendingPool(token) {
  return apiRequest('/api/admin/lending-pool', { token });
}

export function updateAdminLendingPool(token, availableToLoan) {
  return apiRequest('/api/admin/lending-pool', {
    method: 'PATCH',
    token,
    body: { availableToLoan },
  });
}

export function getSiteMaintenance(token) {
  return apiRequest('/api/admin/site-maintenance', { token });
}

export function updateSiteMaintenance(token, maintenanceMode) {
  return apiRequest('/api/admin/site-maintenance', {
    method: 'PATCH',
    token,
    body: { maintenanceMode },
  });
}

export function getAdminLoanFees(token) {
  return apiRequest('/api/admin/loan-fees', { token });
}

export function updateAdminLoanFees(token, namfisaFeePercent) {
  return apiRequest('/api/admin/loan-fees', {
    method: 'PATCH',
    token,
    body: { namfisaFeePercent },
  });
}

export function updateApplicationStatus(
  token,
  id,
  status,
  reason = '',
  deductionDates = null
) {
  const body = { status, reason };

  if (deductionDates) {
    body.deductionDates = deductionDates;
  }

  return apiRequest(`/api/admin/applications/${id}/status`, {
    method: 'PATCH',
    token,
    body,
  });
}

export function attachAdditionalImage(token, id, slot, imageFile) {
  const formData = new FormData();
  formData.append('additionalImage', imageFile);

  return apiRequest(`/api/admin/applications/${id}/additional-images/${slot}`, {
    method: 'PATCH',
    token,
    body: formData,
  });
}

export function attachProofOfPayment(token, id, proofOfPaymentFile) {
  const formData = new FormData();
  formData.append('proofOfPayment', proofOfPaymentFile);

  return apiRequest(`/api/admin/applications/${id}/proof-of-payment`, {
    method: 'PATCH',
    token,
    body: formData,
  });
}

export function downloadAllApplicationsExport(token, { search = '' } = {}) {
  const params = new URLSearchParams();

  if (search) {
    params.set('search', search);
  }

  const query = params.toString();
  const path = query ? `/api/admin/applications/export?${query}` : '/api/admin/applications/export';

  return downloadAdminExport(path, token, 'loan-applications-all.xlsx');
}

export function downloadUserApplicationsExport(token, userId) {
  const params = new URLSearchParams({ userId: String(userId) });

  return downloadAdminExport(
    `/api/admin/applications/export?${params}`,
    token,
    `loan-applications-user-${userId}.xlsx`
  );
}

export function downloadApplicationExport(token, applicationId) {
  return downloadAdminExport(
    `/api/admin/applications/${applicationId}/export`,
    token,
    `loan-application-${applicationId}.xlsx`
  );
}

export function getApplicationPayments(token, applicationId) {
  return apiRequest(`/api/admin/applications/${applicationId}/payments`, { token });
}

export function markPaymentReceived(token, paymentId) {
  return apiRequest(`/api/admin/payments/${paymentId}/receive`, {
    method: 'PATCH',
    token,
  });
}

export function createAdminLoan(token, payload) {
  return apiRequest('/api/admin/applications', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function createAdminClient(token, payload) {
  return apiRequest('/api/admin/users', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function getAdminUsers(token, { search = '', page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({
    search,
    page: String(page),
    limit: String(limit),
  });

  return apiRequest(`/api/admin/users?${params}`, { token });
}

export function getAdminUserReview(token, id) {
  return apiRequest(`/api/admin/users/${id}/review`, { token });
}

export function updateUserStatus(token, id, isActive) {
  return apiRequest(`/api/admin/users/${id}/status`, {
    method: 'PATCH',
    token,
    body: { isActive },
  });
}

export function getAdmins(token) {
  return apiRequest('/api/admin/admins', { token });
}

export function createAdmin(token, payload) {
  return apiRequest('/api/admin/admins', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function updateAdmin(token, id, payload) {
  return apiRequest(`/api/admin/admins/${id}`, {
    method: 'PATCH',
    token,
    body: payload,
  });
}

export function deleteAdmin(token, id) {
  return apiRequest(`/api/admin/admins/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function changeAdminPassword(token, { currentPassword, newPassword, confirmPassword }) {
  return apiRequest('/api/admin/change-password', {
    method: 'POST',
    token,
    body: { currentPassword, newPassword, confirmPassword },
  });
}

export function updateAdminPhone(token, phone) {
  return apiRequest('/api/admin/profile/phone', {
    method: 'PATCH',
    token,
    body: { phone },
  });
}

export function getAdminIssues(token, { search = '', page = 1, limit = 20, status = '' } = {}) {
  const params = new URLSearchParams({
    search,
    page: String(page),
    limit: String(limit),
  });

  if (status) {
    params.set('status', status);
  }

  return apiRequest(`/api/admin/issues?${params}`, { token });
}

export function updateAdminIssue(token, id, { status, adminComment }) {
  return apiRequest(`/api/admin/issues/${id}`, {
    method: 'PATCH',
    token,
    body: { status, adminComment },
  });
}

export function getAdminSuggestions(token, { search = '', page = 1, limit = 20, status = '' } = {}) {
  const params = new URLSearchParams({
    search,
    page: String(page),
    limit: String(limit),
  });

  if (status) {
    params.set('status', status);
  }

  return apiRequest(`/api/admin/suggestions?${params}`, { token });
}

export function updateAdminSuggestion(token, id, { status, adminComment }) {
  return apiRequest(`/api/admin/suggestions/${id}`, {
    method: 'PATCH',
    token,
    body: { status, adminComment },
  });
}

export function updateAdminUserLoanBlock(token, userId, { isLoanBlocked, reason = '' }) {
  return apiRequest(`/api/admin/users/${userId}/loan-block`, {
    method: 'PATCH',
    token,
    body: { isLoanBlocked, reason },
  });
}

export function downloadAllUsersExport(token, { search = '' } = {}) {
  const params = new URLSearchParams();

  if (search) {
    params.set('search', search);
  }

  const query = params.toString();
  return downloadAdminExport(
    `/api/admin/users/export${query ? `?${query}` : ''}`,
    token,
    'instant-path-users.xlsx'
  );
}
