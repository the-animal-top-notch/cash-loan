export const BASE_NAV_ITEMS = [
  { id: 'stats', label: 'Admin Stats', icon: '📊' },
  { id: 'profit', label: 'Loan Profit', icon: '💰' },
  { id: 'reviews', label: 'Loan Reviews', icon: '✓' },
  { id: 'issues', label: 'Issue Reports', icon: '🛠' },
  { id: 'suggestions', label: 'Suggestions', icon: '💡' },
  { id: 'users', label: 'User Management', icon: '👤' },
  { id: 'loanAccess', label: 'Loan Access', icon: '🚫' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export const ADMIN_MANAGEMENT_NAV = { id: 'admins', label: 'Admin Management', icon: '🛡' };

export const ADMIN_SECTION_TITLES = {
  stats: 'Activity Stats',
  profit: 'Loan Profit',
  reviews: 'Loan Reviews',
  issues: 'Issue Reports',
  suggestions: 'Suggestions',
  users: 'User Management',
  loanAccess: 'Loan Access',
  admins: 'Admin Management',
  settings: 'Settings',
};

export const ADMIN_SEARCH_PLACEHOLDERS = {
  reviews: 'Search applications...',
  users: 'Search users...',
  loanAccess: 'Search users...',
  issues: 'Search issues...',
  suggestions: 'Search suggestions...',
};

export const ISSUE_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', description: 'Awaiting review' },
  { value: 'in_progress', label: 'In Progress', description: 'Being handled' },
  { value: 'completed', label: 'Completed', description: 'Resolved for user' },
];

export const SUGGESTION_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending Review', description: 'Awaiting admin review' },
  { value: 'reviewed', label: 'Reviewed', description: 'Reviewed by admin' },
  { value: 'implemented', label: 'Implemented', description: 'Suggestion implemented' },
];

export const TABLE_PAGE_SIZE = 20;

export const EMPTY_ADMIN_FORM = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  role: 'admin',
  isActive: true,
};

export const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};
