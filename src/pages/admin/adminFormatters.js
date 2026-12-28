export function formatCurrency(value, decimals = 2) {
  return `N$ ${Number(value || 0).toLocaleString('en-NA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-NA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function statusClass(displayStatus) {
  if (displayStatus === 'Approved' || displayStatus === 'Completed' || displayStatus === 'Paid') {
    return 'admin-status admin-status--approved';
  }

  if (displayStatus === 'Active') {
    return 'admin-status admin-status--progress';
  }

  if (
    displayStatus === 'Action Required'
    || displayStatus === 'Rejected'
    || displayStatus === 'Late'
    || displayStatus === 'Missed'
  ) {
    return 'admin-status admin-status--danger';
  }

  return 'admin-status admin-status--pending';
}

export function issueStatusClass(displayStatus) {
  if (displayStatus === 'Completed') {
    return 'admin-status admin-status--approved';
  }

  if (displayStatus === 'In Progress') {
    return 'admin-status admin-status--progress';
  }

  return 'admin-status admin-status--pending';
}

export function suggestionStatusClass(displayStatus) {
  if (displayStatus === 'Implemented') {
    return 'admin-status admin-status--approved';
  }

  if (displayStatus === 'Reviewed') {
    return 'admin-status admin-status--progress';
  }

  return 'admin-status admin-status--pending';
}

export function userRiskClass(level) {
  if (level === 'high') {
    return 'admin-user-risk admin-user-risk--high';
  }

  if (level === 'medium') {
    return 'admin-user-risk admin-user-risk--medium';
  }

  return 'admin-user-risk admin-user-risk--low';
}

export function paymentStatusClass(displayStatus) {
  if (displayStatus === 'Paid') {
    return 'admin-status admin-status--approved';
  }

  if (displayStatus === 'Late') {
    return 'admin-status admin-status--pending';
  }

  if (displayStatus === 'Missed') {
    return 'admin-status admin-status--danger';
  }

  return 'admin-status admin-status--progress';
}
