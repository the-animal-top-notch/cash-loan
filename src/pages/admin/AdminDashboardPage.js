import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import * as adminApi from '../../api/admin';
import { API_BASE } from '../../api/client';
import { clearAuth, getApiErrorMessage, getAdminRoleLabel, isSuperAdmin, saveAuth } from '../../services/authStorage';
import 'sweetalert2/dist/sweetalert2.min.css';
import AdminActivityCharts from '../../components/AdminActivityCharts';
import '../../Admin.css';

const BASE_NAV_ITEMS = [
  { id: 'stats', label: 'Admin Stats', icon: '📊' },
  { id: 'reviews', label: 'Loan Reviews', icon: '✓' },
  { id: 'issues', label: 'Issue Reports', icon: '🛠' },
  { id: 'users', label: 'User Management', icon: '👤' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

const ISSUE_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', description: 'Awaiting review' },
  { value: 'in_progress', label: 'In Progress', description: 'Being handled' },
  { value: 'completed', label: 'Completed', description: 'Resolved for user' },
];

const ADMIN_MANAGEMENT_NAV = { id: 'admins', label: 'Admin Management', icon: '🛡' };

const TABLE_PAGE_SIZE = 20;

const EMPTY_ADMIN_FORM = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  role: 'admin',
  isActive: true,
};

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-NA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function statusClass(displayStatus) {
  if (displayStatus === 'Approved' || displayStatus === 'Completed' || displayStatus === 'Paid') {
    return 'admin-status admin-status--approved';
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

function issueStatusClass(displayStatus) {
  if (displayStatus === 'Completed') {
    return 'admin-status admin-status--approved';
  }

  if (displayStatus === 'In Progress') {
    return 'admin-status admin-status--progress';
  }

  return 'admin-status admin-status--pending';
}

function userRiskClass(level) {
  if (level === 'high') {
    return 'admin-user-risk admin-user-risk--high';
  }

  if (level === 'medium') {
    return 'admin-user-risk admin-user-risk--medium';
  }

  return 'admin-user-risk admin-user-risk--low';
}

function paymentStatusClass(displayStatus) {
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

function AdminDashboardPage({ user, token }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(user);
  const canManageAdmins = isSuperAdmin(currentUser);
  const navItems = canManageAdmins
    ? [...BASE_NAV_ITEMS.slice(0, 4), ADMIN_MANAGEMENT_NAV, ...BASE_NAV_ITEMS.slice(4)]
    : BASE_NAV_ITEMS;
  const [activeNav, setActiveNav] = useState('reviews');
  const [activityStats, setActivityStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [issues, setIssues] = useState([]);
  const [issueStatusFilter, setIssueStatusFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [adminStats, setAdminStats] = useState({ totalAdmins: 0, totalSuperAdmins: 0 });
  const [adminForm, setAdminForm] = useState(EMPTY_ADMIN_FORM);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState(null);
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [profilePhone, setProfilePhone] = useState(user.phone || '');
  const [isUpdatingPhone, setIsUpdatingPhone] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [reviewApplication, setReviewApplication] = useState(null);
  const [reviewIssue, setReviewIssue] = useState(null);
  const [reviewUser, setReviewUser] = useState(null);
  const [userReview, setUserReview] = useState(null);
  const [issueUpdateForm, setIssueUpdateForm] = useState({ status: 'pending', adminComment: '' });
  const [isUpdatingApplication, setIsUpdatingApplication] = useState(false);
  const [isUpdatingIssue, setIsUpdatingIssue] = useState(false);
  const [isLoadingUserReview, setIsLoadingUserReview] = useState(false);
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lendingPool, setLendingPool] = useState(null);
  const [lendingPoolInput, setLendingPoolInput] = useState('');
  const [isSavingLendingPool, setIsSavingLendingPool] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportingUserId, setExportingUserId] = useState(null);
  const [isExportingApplication, setIsExportingApplication] = useState(false);
  const [loanPayments, setLoanPayments] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [isLoadingPayments, setIsLoadingPayments] = useState(false);
  const [markingPaymentId, setMarkingPaymentId] = useState(null);
  const [deductionDates, setDeductionDates] = useState([]);

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  const clearMessage = () => {
    setMessage('');
    setMessageType('');
  };

  const adminName = [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ') || 'System Admin';
  const adminRoleLabel = getAdminRoleLabel(currentUser) || 'Admin';

  const loadActivityStats = useCallback(async () => {
    const response = await adminApi.getAdminActivityStats(token);
    setActivityStats(response.data);
  }, [token]);

  const loadApplications = useCallback(async () => {
    const response = await adminApi.getAdminApplications(token, { search, page, limit: TABLE_PAGE_SIZE });
    setApplications(response.data.applications);
    setPagination(response.data.pagination);
  }, [token, search, page]);

  const handleDownloadAllApplications = async () => {
    setIsExportingAll(true);
    clearMessage();

    try {
      await adminApi.downloadAllApplicationsExport(token, { search });
      showMessage('Loan records downloaded successfully.');
    } catch (error) {
      showMessage(getApiErrorMessage(error, 'Unable to download loan records.'), 'error');
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleDownloadUserApplications = async (application) => {
    const userId = application.applicant.id;
    setExportingUserId(userId);
    clearMessage();

    try {
      await adminApi.downloadUserApplicationsExport(token, userId);
      showMessage(`Downloaded all loan records for ${application.applicant.name}.`);
    } catch (error) {
      showMessage(getApiErrorMessage(error, 'Unable to download user records.'), 'error');
    } finally {
      setExportingUserId(null);
    }
  };

  const handleDownloadApplicationRecord = async () => {
    if (!reviewApplication) {
      return;
    }

    setIsExportingApplication(true);

    try {
      await adminApi.downloadApplicationExport(token, reviewApplication.id);
      showMessage('Application record downloaded.');
    } catch (error) {
      showMessage(getApiErrorMessage(error, 'Unable to download this record.'), 'error');
    } finally {
      setIsExportingApplication(false);
    }
  };

  const loadLendingPool = useCallback(async () => {
    const response = await adminApi.getAdminLendingPool(token);
    setLendingPool(response.data);
    setLendingPoolInput(String(response.data.availableAmount));
  }, [token]);

  const loadIssues = useCallback(async () => {
    const response = await adminApi.getAdminIssues(token, {
      search,
      page,
      limit: TABLE_PAGE_SIZE,
      status: issueStatusFilter,
    });
    setIssues(response.data.issues);
    setPagination(response.data.pagination);
  }, [token, search, page, issueStatusFilter]);

  const loadUsers = useCallback(async () => {
    const response = await adminApi.getAdminUsers(token, { search, page, limit: TABLE_PAGE_SIZE });
    setUsers(response.data.users);
    setPagination(response.data.pagination);
  }, [token, search, page]);

  const loadAdmins = useCallback(async () => {
    const response = await adminApi.getAdmins(token);
    setAdmins(response.data.admins);
    setAdminStats(response.data.stats || { totalAdmins: 0, totalSuperAdmins: 0 });
  }, [token]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      clearMessage();

      try {
        if (activeNav === 'stats') {
          await loadActivityStats();
        }

        if (activeNav === 'reviews') {
          await Promise.all([loadApplications(), loadLendingPool()]);
        }

        if (activeNav === 'issues') {
          await loadIssues();
        }

        if (activeNav === 'users') {
          await loadUsers();
        }

        if (activeNav === 'admins' && canManageAdmins) {
          await loadAdmins();
        }
      } catch (error) {
        if (error.status === 401 || error.status === 403) {
          clearAuth();
          navigate('/admin/login', { replace: true });
          return;
        }

        showMessage(getApiErrorMessage(error), 'error');
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [activeNav, canManageAdmins, loadActivityStats, loadAdmins, loadApplications, loadIssues, loadLendingPool, loadUsers, navigate]);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((current) => !current);
  };

  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen, closeSidebar]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 900) {
        closeSidebar();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [closeSidebar]);

  const closeReviewModal = useCallback(() => {
    if (isUpdatingApplication || markingPaymentId) {
      return;
    }

    setReviewApplication(null);
    setLoanPayments([]);
    setPaymentSummary(null);
    setDeductionDates([]);
  }, [isUpdatingApplication, markingPaymentId]);

  useEffect(() => {
    if (!reviewApplication) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeReviewModal();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reviewApplication, closeReviewModal]);

  const loadLoanPayments = useCallback(async (applicationId) => {
    setIsLoadingPayments(true);

    try {
      const response = await adminApi.getApplicationPayments(token, applicationId);
      setLoanPayments(response.data.payments || []);
      setPaymentSummary(response.data.summary || null);
    } catch (error) {
      setLoanPayments([]);
      setPaymentSummary(null);
      showMessage(getApiErrorMessage(error, 'Unable to load payment schedule.'), 'error');
    } finally {
      setIsLoadingPayments(false);
    }
  }, [token]);

  const openReviewModal = async (application) => {
    clearMessage();
    setReviewApplication(application);
    setLoanPayments([]);
    setPaymentSummary(null);
    setDeductionDates(
      Array.from({ length: application.termMonths || 1 }, () => '')
    );

    if (['approved', 'active', 'closed'].includes(application.status)) {
      await loadLoanPayments(application.id);
    }
  };

  const handleDeductionDateChange = (index, value) => {
    setDeductionDates((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  };

  const validateDeductionDates = () => {
    const termMonths = reviewApplication?.termMonths || 0;

    if (!termMonths) {
      return 'Invalid repayment term.';
    }

    if (deductionDates.length !== termMonths) {
      return `Please set all ${termMonths} deduction dates before approving.`;
    }

    for (let index = 0; index < termMonths; index += 1) {
      if (!deductionDates[index]) {
        return `Please set the deduction date for month ${index + 1}.`;
      }
    }

    for (let index = 1; index < deductionDates.length; index += 1) {
      if (deductionDates[index] <= deductionDates[index - 1]) {
        return 'Deduction dates must be in chronological order.';
      }
    }

    return null;
  };

  const handleMarkPaymentReceived = async (payment) => {
    const confirmResult = await Swal.fire({
      title: 'Mark payment collected?',
      text: `Confirm collection of ${payment.amountFormatted} for installment ${payment.installmentNumber}. An SMS acknowledgement will be sent to the applicant.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Mark Collected',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#ff6a00',
    });

    if (!confirmResult.isConfirmed) {
      return;
    }

    setMarkingPaymentId(payment.id);

    try {
      const response = await adminApi.markPaymentReceived(token, payment.id);
      showMessage(response.message || 'Payment marked as collected.');

      await loadLoanPayments(reviewApplication.id);

      if (response.data?.loanClosed) {
        setReviewApplication((current) =>
          current
            ? {
                ...current,
                status: 'closed',
                displayStatus: 'Completed',
              }
            : current
        );
        await loadApplications();
      }
    } catch (error) {
      showMessage(getApiErrorMessage(error, 'Unable to mark payment as collected.'), 'error');
    } finally {
      setMarkingPaymentId(null);
    }
  };

  const closeIssueModal = useCallback(() => {
    if (isUpdatingIssue) {
      return;
    }

    setReviewIssue(null);
  }, [isUpdatingIssue]);

  useEffect(() => {
    if (!reviewIssue) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeIssueModal();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reviewIssue, closeIssueModal]);

  const openIssueModal = (issue) => {
    clearMessage();
    setReviewIssue(issue);
    setIssueUpdateForm({
      status: issue.status,
      adminComment: issue.adminComment || '',
    });
  };

  const handleIssueUpdate = async (event) => {
    event.preventDefault();

    if (!reviewIssue) {
      return;
    }

    setIsUpdatingIssue(true);

    try {
      await adminApi.updateAdminIssue(token, reviewIssue.id, issueUpdateForm);
      showMessage(`Issue #${reviewIssue.id} has been updated.`);
      setReviewIssue(null);
      await loadIssues();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsUpdatingIssue(false);
    }
  };

  const handleReviewDecision = async (nextStatus) => {
    if (!reviewApplication) {
      return;
    }

    let rejectionReason = '';

    if (nextStatus === 'rejected') {
      const rejectResult = await Swal.fire({
        title: 'Reject application?',
        text: `Provide a reason for rejecting ${reviewApplication.applicant.name}'s application. This will be sent to the applicant.`,
        input: 'textarea',
        inputLabel: 'Rejection reason',
        inputPlaceholder: 'Explain why this application was rejected...',
        inputAttributes: {
          'aria-label': 'Rejection reason',
        },
        inputValidator: (value) => {
          if (!value?.trim()) {
            return 'A rejection reason is required';
          }

          if (value.trim().length < 5) {
            return 'Please provide a more detailed reason';
          }

          return undefined;
        },
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#c0392b',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Reject application',
        cancelButtonText: 'Cancel',
      });

      if (!rejectResult.isConfirmed) {
        return;
      }

      rejectionReason = rejectResult.value.trim();
    } else {
      if (nextStatus === 'approved') {
        const validationError = validateDeductionDates();

        if (validationError) {
          showMessage(validationError, 'error');
          return;
        }
      }

      const decisionCopy = {
        approved: {
          title: 'Approve application?',
          text: `Approve the loan application for ${reviewApplication.applicant.name}? The applicant will be notified by SMS.`,
          confirmText: 'Yes, approve',
        },
        active: {
          title: 'Activate loan?',
          text: `Mark this loan as active for ${reviewApplication.applicant.name}?`,
          confirmText: 'Yes, activate',
        },
      };

      const copy = decisionCopy[nextStatus];

      if (!copy) {
        return;
      }

      const result = await Swal.fire({
        title: copy.title,
        text: copy.text,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ff6a00',
        cancelButtonColor: '#6b7280',
        confirmButtonText: copy.confirmText,
        cancelButtonText: 'Cancel',
      });

      if (!result.isConfirmed) {
        return;
      }
    }

    setIsUpdatingApplication(true);

    try {
      await adminApi.updateApplicationStatus(
        token,
        reviewApplication.id,
        nextStatus,
        rejectionReason,
        nextStatus === 'approved' ? deductionDates : null
      );
      showMessage(
        `Application for ${reviewApplication.applicant.name} has been ${
          nextStatus === 'active' ? 'activated' : nextStatus
        }.`
      );
      setReviewApplication(null);
      await Promise.all([loadApplications(), loadLendingPool()]);
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsUpdatingApplication(false);
    }
  };

  const handleUpdateLendingPool = async (event) => {
    event.preventDefault();

    const nextAvailable = Number(lendingPoolInput);

    if (!Number.isFinite(nextAvailable) || nextAvailable < 0) {
      showMessage('Enter a valid available to loan amount.', 'error');
      return;
    }

    const result = await Swal.fire({
      title: 'Update available to loan?',
      text: `Set the amount available to loan out to N$ ${nextAvailable.toLocaleString('en-NA')}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff6a00',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, update',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsSavingLendingPool(true);
    clearMessage();

    try {
      const response = await adminApi.updateAdminLendingPool(token, nextAvailable);
      setLendingPool(response.data);
      setLendingPoolInput(String(response.data.availableAmount));
      showMessage('Available to loan updated successfully.');
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsSavingLendingPool(false);
    }
  };

  const handleUserStatusChange = async (nextIsActive) => {
    if (!reviewUser || !userReview) {
      return;
    }

    const actionCopy = nextIsActive
      ? {
          title: 'Activate user?',
          text: `Restore access for ${userReview.user.name}?`,
          confirmText: 'Yes, activate',
        }
      : {
          title: 'Deactivate user?',
          text: `Deactivate ${userReview.user.name}? They will not be able to sign in until reactivated.`,
          confirmText: 'Yes, deactivate',
        };

    const result = await Swal.fire({
      title: actionCopy.title,
      text: actionCopy.text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: nextIsActive ? '#ff6a00' : '#c0392b',
      cancelButtonColor: '#6b7280',
      confirmButtonText: actionCopy.confirmText,
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsUpdatingUser(true);

    try {
      await adminApi.updateUserStatus(token, reviewUser.id, nextIsActive);
      showMessage(`${userReview.user.name} has been ${nextIsActive ? 'activated' : 'deactivated'}.`);
      setReviewUser(null);
      setUserReview(null);
      await loadUsers();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsUpdatingUser(false);
    }
  };

  const openUserReview = async (userRecord) => {
    clearMessage();
    setReviewUser(userRecord);
    setUserReview(null);
    setIsLoadingUserReview(true);

    try {
      const response = await adminApi.getAdminUserReview(token, userRecord.id);
      setUserReview(response.data);
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
      setReviewUser(null);
    } finally {
      setIsLoadingUserReview(false);
    }
  };

  const closeUserReviewModal = useCallback(() => {
    if (isUpdatingUser) {
      return;
    }

    setReviewUser(null);
    setUserReview(null);
  }, [isUpdatingUser]);

  useEffect(() => {
    if (!reviewUser) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeUserReviewModal();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reviewUser, closeUserReviewModal]);

  const handleAdminFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setAdminForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const resetAdminForm = () => {
    setAdminForm(EMPTY_ADMIN_FORM);
    setEditingAdminId(null);
    setShowAdminForm(false);
  };

  const handleEditAdmin = (adminRecord) => {
    setEditingAdminId(adminRecord.id);
    setAdminForm({
      email: adminRecord.email || '',
      firstName: adminRecord.firstName || '',
      lastName: adminRecord.lastName || '',
      phone: adminRecord.phone || '',
      role: adminRecord.role || 'admin',
      isActive: Boolean(adminRecord.isActive),
    });
    setShowAdminForm(true);
    clearMessage();
  };

  const handleSaveAdmin = async (event) => {
    event.preventDefault();
    clearMessage();

    if (editingAdminId) {
      const result = await Swal.fire({
        title: 'Update admin?',
        text: `Save changes for ${adminForm.firstName} ${adminForm.lastName}?`.trim(),
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ff6a00',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Yes, update',
        cancelButtonText: 'Cancel',
      });

      if (!result.isConfirmed) {
        return;
      }
    }

    setIsSavingAdmin(true);

    try {
      if (editingAdminId) {
        const response = await adminApi.updateAdmin(token, editingAdminId, adminForm);
        showMessage('Admin account updated successfully.');

        if (Number(editingAdminId) === Number(currentUser.id)) {
          const updatedUser = {
            ...currentUser,
            email: response.data.email,
            phone: response.data.phone,
            firstName: response.data.firstName,
            lastName: response.data.lastName,
            role: response.data.role,
          };
          setCurrentUser(updatedUser);
          setProfilePhone(response.data.phone || '');
          saveAuth(token, updatedUser);
        }

        await Swal.fire({
          title: 'Updated',
          text: 'Admin account has been updated successfully.',
          icon: 'success',
          confirmButtonColor: '#ff6a00',
        });
      } else {
        await adminApi.createAdmin(token, adminForm);
        showMessage('Admin account created. Login details were emailed to the new admin.');
      }

      resetAdminForm();
      await loadAdmins();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (adminRecord) => {
    const result = await Swal.fire({
      title: 'Delete admin?',
      text: `Remove ${adminRecord.name}? This cannot be undone.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c0392b',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await adminApi.deleteAdmin(token, adminRecord.id);
      await Swal.fire({
        title: 'Deleted',
        text: `${adminRecord.name} has been removed.`,
        icon: 'success',
        confirmButtonColor: '#ff6a00',
      });
      await loadAdmins();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
    } catch (error) {
      Swal.fire({
        title: 'Could not delete',
        text: getApiErrorMessage(error),
        icon: 'error',
        confirmButtonColor: '#ff6a00',
      });
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/admin/login', { replace: true });
  };

  const handlePasswordFormChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showMessage('New password and confirmation do not match.', 'error');
      return;
    }

    setIsChangingPassword(true);
    clearMessage();

    try {
      await adminApi.changeAdminPassword(token, passwordForm);
      setPasswordForm(EMPTY_PASSWORD_FORM);
      await Swal.fire({
        title: 'Password updated',
        text: 'Your password has been changed successfully.',
        icon: 'success',
        confirmButtonColor: '#ff6a00',
      });
    } catch (error) {
      showMessage(getApiErrorMessage(error), 'error');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleUpdatePhone = async (event) => {
    event.preventDefault();

    const nextPhone = profilePhone.trim();

    if (!nextPhone) {
      showMessage('Phone number is required.', 'error');
      return;
    }

    if (nextPhone === (currentUser.phone || '')) {
      showMessage('No changes to save.', 'error');
      return;
    }

    const result = await Swal.fire({
      title: 'Update phone number?',
      text: `Change your phone number to ${nextPhone}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ff6a00',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, update',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsUpdatingPhone(true);
    clearMessage();

    try {
      const response = await adminApi.updateAdminPhone(token, nextPhone);
      const updatedUser = { ...currentUser, phone: response.data.phone };
      setCurrentUser(updatedUser);
      setProfilePhone(response.data.phone);
      saveAuth(token, updatedUser);

      await Swal.fire({
        title: 'Phone updated',
        text: 'Your phone number has been updated successfully.',
        icon: 'success',
        confirmButtonColor: '#ff6a00',
      });
    } catch (error) {
      Swal.fire({
        title: 'Could not update phone',
        text: getApiErrorMessage(error),
        icon: 'error',
        confirmButtonColor: '#ff6a00',
      });
    } finally {
      setIsUpdatingPhone(false);
    }
  };

  return (
    <div className={`admin-layout${sidebarOpen ? ' admin-layout--sidebar-open' : ''}`}>
      <button
        type="button"
        className="admin-sidebar-backdrop"
        onClick={closeSidebar}
        aria-label="Close menu"
        tabIndex={sidebarOpen ? 0 : -1}
      />

      <aside className="admin-sidebar">
        <div className="admin-sidebar-top">
          <div className="admin-brand">Instant Path</div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            ×
          </button>
        </div>

        <div className="admin-profile">
          <div>
            <strong>{adminName}</strong>
            <span>{adminRoleLabel}</span>
          </div>
        </div>

        <nav className="admin-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item${activeNav === item.id ? ' is-active' : ''}`}
              onClick={() => {
                setActiveNav(item.id);
                setPage(1);
                setSearch('');
                closeSidebar();
              }}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="admin-logout"
          onClick={() => {
            closeSidebar();
            handleLogout();
          }}
        >
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div className="admin-header-main">
            <button
              type="button"
              className="admin-menu-toggle"
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={sidebarOpen}
            >
              <span aria-hidden="true">{sidebarOpen ? '×' : '☰'}</span>
            </button>
            <h1>
            {activeNav === 'stats' && 'Activity Stats'}
            {activeNav === 'reviews' && 'Loan Reviews'}
            {activeNav === 'issues' && 'Issue Reports'}
            {activeNav === 'users' && 'User Management'}
            {activeNav === 'admins' && 'Admin Management'}
            {activeNav === 'settings' && 'Settings'}
            </h1>
          </div>
          <div className="admin-header-actions">
            {(activeNav === 'reviews' || activeNav === 'users' || activeNav === 'issues') && (
              <div className="admin-search">
                <input
                  type="search"
                  placeholder={
                    activeNav === 'users'
                      ? 'Search users...'
                      : activeNav === 'issues'
                        ? 'Search issues...'
                        : 'Search applications...'
                  }
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
                <span aria-hidden="true">🔍</span>
              </div>
            )}
            {activeNav === 'issues' && (
              <select
                className="admin-filter-select"
                value={issueStatusFilter}
                onChange={(event) => {
                  setIssueStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            )}
          </div>
        </header>

        {message && (
          <p className={`admin-message${messageType === 'error' ? ' admin-message--error' : ' admin-message--success'}`}>
            {message}
          </p>
        )}

        {activeNav === 'stats' && (
          <AdminActivityCharts activityStats={isLoading ? null : activityStats} />
        )}

        {activeNav === 'reviews' && (
          <>
            <section className="admin-lending-pool-card">
              <div className="admin-lending-pool-head">
                <div>
                  <h2>Available to Loan</h2>
                  <p>Set how much capital is available for new loan applications.</p>
                </div>
              </div>

              {lendingPool ? (
                <>
                  <div className="admin-lending-pool-metrics admin-lending-pool-metrics--single">
                    <article className="admin-lending-pool-metric admin-lending-pool-metric--highlight">
                      <span>Available to Loan</span>
                      <strong>{lendingPool.availableAmountFormatted}</strong>
                    </article>
                  </div>

                  {canManageAdmins && (
                    <form className="admin-lending-pool-form" onSubmit={handleUpdateLendingPool}>
                      <label htmlFor="lending-pool-available">
                        Update available to loan
                        <input
                          id="lending-pool-available"
                          type="number"
                          min="0"
                          step="100"
                          value={lendingPoolInput}
                          onChange={(event) => setLendingPoolInput(event.target.value)}
                          disabled={isSavingLendingPool}
                          required
                        />
                      </label>
                      <button
                        type="submit"
                        className="admin-btn admin-btn--primary"
                        disabled={isSavingLendingPool}
                      >
                        {isSavingLendingPool ? 'Saving...' : 'Save Amount'}
                      </button>
                    </form>
                  )}
                </>
              ) : (
                <p className="admin-message">Loading lending availability...</p>
              )}
            </section>

          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Loan Applications</h2>
                <p>
                  {isLoading
                    ? 'Loading applications...'
                    : pagination.total === 0
                      ? 'No loan applications to review.'
                      : `${pagination.total} application${pagination.total === 1 ? '' : 's'} submitted.`}
                </p>
              </div>
              <div className="admin-panel-actions">
                <button
                  type="button"
                  className="admin-btn"
                  onClick={handleDownloadAllApplications}
                  disabled={isLoading || isExportingAll || pagination.total === 0}
                >
                  {isExportingAll ? 'Downloading...' : 'Download All Records'}
                </button>
              </div>
            </div>

            {isLoading ? (
              <p className="admin-message">Loading applications...</p>
            ) : (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Applicant</th>
                        <th>Loan Amount</th>
                        <th>Purpose</th>
                        <th>Submission Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.length === 0 ? (
                        <tr>
                          <td colSpan="6">No applications found.</td>
                        </tr>
                      ) : (
                        applications.map((application) => (
                          <tr key={application.id}>
                            <td data-label="Applicant" className="admin-table-cell--wide">
                              <div className="admin-applicant">
                                <span className="admin-applicant-avatar">{application.applicant.initials}</span>
                                <div>
                                  <strong>{application.applicant.name}</strong>
                                  <small>{application.applicant.email}</small>
                                </div>
                              </div>
                            </td>
                            <td data-label="Loan Amount">
                              <strong>{application.loanAmountFormatted}</strong>
                              <small>{application.termLabel}</small>
                            </td>
                            <td data-label="Purpose">{application.purpose}</td>
                            <td data-label="Submitted">{formatDate(application.submissionDate)}</td>
                            <td data-label="Status">
                              <span className={statusClass(application.displayStatus)}>
                                {application.displayStatus}
                              </span>
                            </td>
                            <td data-label="Actions">
                              <div className="admin-table-actions">
                                <button
                                  type="button"
                                  className="admin-action-link"
                                  onClick={() => openReviewModal(application)}
                                >
                                  {['active', 'closed'].includes(application.status)
                                    ? 'Payments'
                                    : 'Review'}
                                </button>
                                <button
                                  type="button"
                                  className="admin-action-link"
                                  onClick={() => handleDownloadUserApplications(application)}
                                  disabled={exportingUserId === application.applicant.id}
                                >
                                  {exportingUserId === application.applicant.id ? 'Downloading...' : 'Download User'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="admin-pagination">
                  <span>
                    Showing {applications.length} of {pagination.total} applications
                  </span>
                  <div className="admin-pagination-controls">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      ‹
                    </button>
                    <span>{page}</span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
          </>
        )}

        {activeNav === 'issues' && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Reported Issues</h2>
                <p>
                  {isLoading
                    ? 'Loading issues...'
                    : pagination.total === 0
                      ? 'No issues reported yet.'
                      : `${pagination.total} issue${pagination.total === 1 ? '' : 's'} reported.`}
                </p>
              </div>
            </div>

            {isLoading ? (
              <p className="admin-message">Loading issues...</p>
            ) : (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Reporter</th>
                        <th>Issue Type</th>
                        <th>Description</th>
                        <th>Reported</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issues.length === 0 ? (
                        <tr>
                          <td colSpan="6">No issues found.</td>
                        </tr>
                      ) : (
                        issues.map((issue) => (
                          <tr key={issue.id}>
                            <td data-label="Reporter" className="admin-table-cell--wide">
                              <div className="admin-applicant">
                                <span className="admin-applicant-avatar">{issue.reporter.initials}</span>
                                <div>
                                  <strong>{issue.reporter.name}</strong>
                                  <small>{issue.reporter.email || issue.reporter.phone}</small>
                                </div>
                              </div>
                            </td>
                            <td data-label="Issue Type">{issue.issueType}</td>
                            <td data-label="Description" className="admin-issue-description">
                              {issue.description}
                            </td>
                            <td data-label="Reported">{formatDate(issue.reportedAt)}</td>
                            <td data-label="Status">
                              <span className={issueStatusClass(issue.displayStatus)}>
                                {issue.displayStatus}
                              </span>
                            </td>
                            <td data-label="Actions">
                              <button
                                type="button"
                                className="admin-action-link"
                                onClick={() => openIssueModal(issue)}
                              >
                                Manage
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="admin-pagination">
                  <span>
                    Showing {issues.length} of {pagination.total} issues
                  </span>
                  <div className="admin-pagination-controls">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      ‹
                    </button>
                    <span>{page}</span>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      ›
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {activeNav === 'users' && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>User Management</h2>
                <p>Review user statistics and payment behaviour before changing account access.</p>
              </div>
            </div>

            {isLoading ? (
              <p className="admin-message">Loading users...</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Region</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan="6">No users found.</td>
                      </tr>
                    ) : (
                      users.map((userRecord) => (
                        <tr key={userRecord.id}>
                          <td data-label="Name">{userRecord.name}</td>
                          <td data-label="Email">{userRecord.email || '—'}</td>
                          <td data-label="Phone">{userRecord.phone}</td>
                          <td data-label="Region">{userRecord.region || '—'}</td>
                          <td data-label="Status">
                            <span className={userRecord.isActive ? 'admin-status admin-status--approved' : 'admin-status admin-status--danger'}>
                              {userRecord.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td data-label="Actions">
                            <button
                              type="button"
                              className="admin-action-link"
                              onClick={() => openUserReview(userRecord)}
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {!isLoading && pagination.total > 0 && (
              <div className="admin-pagination">
                <span>
                  Showing {users.length} of {pagination.total} users
                </span>
                <div className="admin-pagination-controls">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    ‹
                  </button>
                  <span>{page}</span>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {activeNav === 'admins' && canManageAdmins && (
          <>
            {!isLoading && (
              <section className="admin-metrics admin-metrics--duo">
                <article className="admin-metric-card">
                  <div className="admin-metric-head">
                    <span>Total Admins</span>
                    <span className="admin-metric-icon">👤</span>
                  </div>
                  <strong>{adminStats.totalAdmins}</strong>
                  <p>Standard admin accounts.</p>
                </article>

                <article className="admin-metric-card">
                  <div className="admin-metric-head">
                    <span>Total Super Admins</span>
                    <span className="admin-metric-icon">🛡</span>
                  </div>
                  <strong>{adminStats.totalSuperAdmins}</strong>
                  <p>Accounts with admin management access.</p>
                </article>
              </section>
            )}

          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Admin Management</h2>
                <p>
                  {editingAdminId
                    ? 'Update an existing admin account.'
                    : 'Create admin accounts. A temporary password is emailed to each new admin.'}
                </p>
              </div>
              <div className="admin-panel-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() => {
                    if (showAdminForm) {
                      resetAdminForm();
                    } else {
                      setEditingAdminId(null);
                      setAdminForm(EMPTY_ADMIN_FORM);
                      setShowAdminForm(true);
                    }
                  }}
                >
                  {showAdminForm ? 'Cancel' : '+ Add Admin'}
                </button>
              </div>
            </div>

            {showAdminForm && (
              <form className="admin-form" onSubmit={handleSaveAdmin}>
                <div className="admin-form-grid">
                  <label>
                    First name
                    <input
                      name="firstName"
                      value={adminForm.firstName}
                      onChange={handleAdminFormChange}
                      disabled={isSavingAdmin}
                      required
                    />
                  </label>
                  <label>
                    Last name
                    <input
                      name="lastName"
                      value={adminForm.lastName}
                      onChange={handleAdminFormChange}
                      disabled={isSavingAdmin}
                      required
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      name="email"
                      value={adminForm.email}
                      onChange={handleAdminFormChange}
                      disabled={isSavingAdmin}
                      required
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      name="phone"
                      value={adminForm.phone}
                      onChange={handleAdminFormChange}
                      placeholder="0812345678"
                      disabled={isSavingAdmin}
                      required
                    />
                  </label>
                  <label>
                    Role
                    <select
                      name="role"
                      value={adminForm.role}
                      onChange={handleAdminFormChange}
                      disabled={isSavingAdmin}
                    >
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                    </select>
                  </label>
                  {editingAdminId && (
                    <label className="admin-checkbox-field">
                      <span>Active</span>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={adminForm.isActive}
                        onChange={handleAdminFormChange}
                        disabled={isSavingAdmin || Number(editingAdminId) === Number(currentUser.id)}
                      />
                    </label>
                  )}
                </div>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={isSavingAdmin}
                >
                  {isSavingAdmin ? (
                    <>
                      <span className="admin-btn-spinner" aria-hidden="true" />
                      {editingAdminId ? 'Updating...' : 'Creating...'}
                    </>
                  ) : editingAdminId ? (
                    'Update Admin'
                  ) : (
                    'Create Admin'
                  )}
                </button>
              </form>
            )}

            {isLoading ? (
              <p className="admin-message">Loading admins...</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.length === 0 ? (
                      <tr>
                        <td colSpan="6">No admin accounts found.</td>
                      </tr>
                    ) : (
                      admins.map((adminRecord) => (
                        <tr key={adminRecord.id}>
                          <td data-label="Name">{adminRecord.name}</td>
                          <td data-label="Email">{adminRecord.email}</td>
                          <td data-label="Phone">{adminRecord.phone}</td>
                          <td data-label="Role">
                            <span
                              className={`admin-role-badge${
                                adminRecord.role === 'super_admin' ? ' admin-role-badge--super' : ''
                              }`}
                            >
                              {adminRecord.roleLabel}
                            </span>
                          </td>
                          <td data-label="Status">
                            <span
                              className={
                                adminRecord.isActive
                                  ? 'admin-status admin-status--approved'
                                  : 'admin-status admin-status--danger'
                              }
                            >
                              {adminRecord.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td data-label="Actions">
                            <div className="admin-table-actions">
                              <button
                                type="button"
                                className="admin-action-link"
                                onClick={() => handleEditAdmin(adminRecord)}
                              >
                                Update
                              </button>
                              {adminRecord.id === currentUser.id ? (
                                <span className="admin-action-muted">Current account</span>
                              ) : (
                                <button
                                  type="button"
                                  className="admin-action-link admin-action-link--danger"
                                  onClick={() => handleDeleteAdmin(adminRecord)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          </>
        )}

        {activeNav === 'settings' && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Settings</h2>
                <p>View your account details and update your phone or password.</p>
              </div>
            </div>

            <div className="admin-settings-grid">
              <div className="admin-settings-card">
                <h3>Account details</h3>
                <p className="admin-settings-copy">Only your phone number can be updated here.</p>
                <form className="admin-form admin-form--settings" onSubmit={handleUpdatePhone}>
                  <dl className="admin-details-list">
                    <div>
                      <dt>Full name</dt>
                      <dd>{adminName}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{currentUser.email || '—'}</dd>
                    </div>
                    <div>
                      <dt>Role</dt>
                      <dd>
                        <span
                          className={`admin-role-badge${
                            currentUser.role === 'super_admin' ? ' admin-role-badge--super' : ''
                          }`}
                        >
                          {adminRoleLabel}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt>Account ID</dt>
                      <dd>#{currentUser.id}</dd>
                    </div>
                  </dl>

                  <label className="admin-phone-field">
                    Phone
                    <input
                      type="tel"
                      name="phone"
                      value={profilePhone}
                      onChange={(event) => setProfilePhone(event.target.value)}
                      placeholder="0812345678"
                      disabled={isUpdatingPhone}
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="admin-btn admin-btn--primary"
                    disabled={isUpdatingPhone}
                  >
                    {isUpdatingPhone ? (
                      <>
                        <span className="admin-btn-spinner" aria-hidden="true" />
                        Saving...
                      </>
                    ) : (
                      'Save phone number'
                    )}
                  </button>
                </form>
              </div>

              <div className="admin-settings-card">
                <h3>Change password</h3>
                <p className="admin-settings-copy">
                  Enter your current password, then choose a new one with at least 8 characters.
                </p>
                <form className="admin-form admin-form--settings" onSubmit={handleChangePassword}>
                  <div className="admin-form-grid admin-form-grid--single">
                    <label>
                      Current password
                      <input
                        type="password"
                        name="currentPassword"
                        value={passwordForm.currentPassword}
                        onChange={handlePasswordFormChange}
                        disabled={isChangingPassword}
                        autoComplete="current-password"
                        required
                      />
                    </label>
                    <label>
                      New password
                      <input
                        type="password"
                        name="newPassword"
                        value={passwordForm.newPassword}
                        onChange={handlePasswordFormChange}
                        disabled={isChangingPassword}
                        minLength={8}
                        autoComplete="new-password"
                        required
                      />
                    </label>
                    <label>
                      Confirm new password
                      <input
                        type="password"
                        name="confirmPassword"
                        value={passwordForm.confirmPassword}
                        onChange={handlePasswordFormChange}
                        disabled={isChangingPassword}
                        minLength={8}
                        autoComplete="new-password"
                        required
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="admin-btn admin-btn--primary"
                    disabled={isChangingPassword}
                  >
                    {isChangingPassword ? (
                      <>
                        <span className="admin-btn-spinner" aria-hidden="true" />
                        Updating...
                      </>
                    ) : (
                      'Update password'
                    )}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}
      </main>

      {reviewApplication && (
        <div
          className="admin-review-overlay"
          onClick={closeReviewModal}
          role="presentation"
        >
          <div
            className="admin-review-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-review-title"
          >
            <div className="admin-review-header">
              <div>
                <h2 id="admin-review-title">Review Loan Application</h2>
                <p>
                  Review all application details before approving or rejecting.
                </p>
              </div>
              <button
                type="button"
                className="admin-review-close"
                onClick={closeReviewModal}
                disabled={isUpdatingApplication}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="admin-review-section">
              <h3>Applicant</h3>
              <div className="admin-review-grid">
                <div className="admin-review-item">
                  <span>Name</span>
                  <strong>{reviewApplication.applicant.name}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Email</span>
                  <strong>{reviewApplication.applicant.email}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Phone</span>
                  <strong>{reviewApplication.applicant.phone || '—'}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Submitted</span>
                  <strong>{formatDate(reviewApplication.submissionDate)}</strong>
                </div>
              </div>
            </div>

            <div className="admin-review-section">
              <h3>Loan Details</h3>
              <div className="admin-review-grid">
                <div className="admin-review-item">
                  <span>Loan Amount</span>
                  <strong>{reviewApplication.loanAmountFormatted}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Repayment Term</span>
                  <strong>{reviewApplication.termLabel}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Purpose</span>
                  <strong>{reviewApplication.purpose}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Status</span>
                  <strong>{reviewApplication.displayStatus}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Total Interest (30%)</span>
                  <strong>{reviewApplication.interestAmountFormatted}</strong>
                </div>
                <div className="admin-review-item">
                  <span>NAMFISA Fee (1%)</span>
                  <strong>{reviewApplication.namfisaFeeFormatted}</strong>
                </div>
                <div className="admin-review-item admin-review-item--highlight">
                  <span>Total Repayable</span>
                  <strong>{reviewApplication.totalRepayableFormatted}</strong>
                </div>
                <div className="admin-review-item admin-review-item--highlight">
                  <span>Monthly Payment</span>
                  <strong>{reviewApplication.monthlyPaymentFormatted}</strong>
                </div>
              </div>
            </div>

            {reviewApplication.status === 'submitted' && (
              <div className="admin-review-section">
                <h3>Deduction Dates</h3>
                <p className="admin-review-note">
                  Set the scheduled deduction date for each repayment month before approving.
                  The applicant will see these dates once the loan is approved.
                </p>

                <div className="admin-deduction-dates">
                  {deductionDates.map((dateValue, index) => (
                    <label key={`deduction-date-${index + 1}`} className="admin-deduction-date-field">
                      <span>Month {index + 1} deduction date</span>
                      <input
                        type="date"
                        value={dateValue}
                        onChange={(event) => handleDeductionDateChange(index, event.target.value)}
                        disabled={isUpdatingApplication}
                        required
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {reviewApplication.deductionDates?.length > 0 && reviewApplication.status !== 'submitted' && (
              <div className="admin-review-section">
                <h3>Scheduled Deduction Dates</h3>
                <div className="admin-review-grid">
                  {reviewApplication.deductionDates.map((deductionDate) => (
                    <div key={deductionDate.installmentNumber} className="admin-review-item">
                      <span>Month {deductionDate.installmentNumber}</span>
                      <strong>{deductionDate.dueDateFormatted}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {reviewApplication.isEmergency && (
              <div className="admin-review-section">
                <h3>Emergency Request</h3>
                <p className="admin-review-note">
                  {reviewApplication.emergencyNote || 'No emergency description provided.'}
                </p>
              </div>
            )}

            <div className="admin-review-section">
              <h3>Documentation</h3>
              <p className="admin-review-note">
                Confirm all required documents were submitted before making a decision.
              </p>

              <div className="admin-review-doc-list">
                {(reviewApplication.documents || []).map((document) => {
                  const previewUrl = document.fileUrl
                    ? (document.fileUrl.startsWith('http')
                      ? document.fileUrl
                      : `${API_BASE}${document.fileUrl}`)
                    : document.dataUrl;

                  return (
                  <article key={document.key} className="admin-review-doc-card">
                    <div className="admin-review-doc-head">
                      <div>
                        <strong>{document.label}</strong>
                        <span>{document.fileName || 'Not submitted'}</span>
                      </div>
                      {previewUrl && (
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-action-link"
                        >
                          Open PDF
                        </a>
                      )}
                    </div>

                    {previewUrl ? (
                      <iframe
                        src={previewUrl}
                        title={document.fileName || document.label}
                        className="admin-review-doc-frame"
                      />
                    ) : (
                      <p className="admin-review-doc-missing">Document not uploaded for this application.</p>
                    )}
                  </article>
                  );
                })}
              </div>
            </div>

            {['approved', 'active', 'closed'].includes(reviewApplication.status) && (
              <div className="admin-review-section">
                <h3>Payment Collection</h3>
                <p className="admin-review-note">
                  Track repayments against the total loan amount and mark each monthly installment as collected when received.
                </p>

                <div className="admin-collection-summary">
                  <article className="admin-collection-card">
                    <span>Total Amount to Collect</span>
                    <strong>
                      {paymentSummary?.totalToCollectFormatted
                        || reviewApplication.totalRepayableFormatted}
                    </strong>
                  </article>
                  <article className="admin-collection-card">
                    <span>Total Collected</span>
                    <strong>
                      {paymentSummary?.totalCollectedFormatted || 'N$ 0.00'}
                    </strong>
                  </article>
                  <article className="admin-collection-card admin-collection-card--outstanding">
                    <span>Outstanding Balance</span>
                    <strong>
                      {paymentSummary?.outstandingFormatted
                        || reviewApplication.totalRepayableFormatted}
                    </strong>
                  </article>
                </div>

                {isLoadingPayments ? (
                  <p className="admin-review-note">Loading payment schedule...</p>
                ) : loanPayments.length === 0 ? (
                  <p className="admin-review-note">No payment schedule found for this loan.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table admin-payment-table">
                      <thead>
                        <tr>
                          <th>Installment</th>
                          <th>Due Date</th>
                          <th>Monthly Payment</th>
                          <th>Status</th>
                          <th>Collected</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loanPayments.map((payment) => (
                          <tr key={payment.id}>
                            <td data-label="Installment">
                              #{payment.installmentNumber}
                            </td>
                            <td data-label="Due Date">{formatDate(payment.dueDate)}</td>
                            <td data-label="Monthly Payment">
                              <strong>{payment.amountFormatted}</strong>
                            </td>
                            <td data-label="Status">
                              <span className={statusClass(payment.displayStatus)}>
                                {payment.displayStatus}
                              </span>
                            </td>
                            <td data-label="Collected">
                              {payment.isCollected ? (
                                <span className="admin-collection-badge">
                                  Collected {payment.paidAt ? formatDate(payment.paidAt) : ''}
                                </span>
                              ) : payment.canMarkReceived ? (
                                <button
                                  type="button"
                                  className="admin-btn admin-btn--small"
                                  onClick={() => handleMarkPaymentReceived(payment)}
                                  disabled={Boolean(markingPaymentId)}
                                >
                                  {markingPaymentId === payment.id
                                    ? 'Saving...'
                                    : 'Mark Collected'}
                                </button>
                              ) : (
                                <span className="admin-action-muted">Not collected</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <div className="admin-review-actions">
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={closeReviewModal}
                disabled={isUpdatingApplication || Boolean(markingPaymentId)}
              >
                Close
              </button>

              <button
                type="button"
                className="admin-btn"
                onClick={handleDownloadApplicationRecord}
                disabled={isUpdatingApplication || isExportingApplication || Boolean(markingPaymentId)}
              >
                {isExportingApplication ? 'Downloading...' : 'Download Record'}
              </button>

              {reviewApplication.status === 'submitted' && (
                <>
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger"
                    onClick={() => handleReviewDecision('rejected')}
                    disabled={isUpdatingApplication}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--primary"
                    onClick={() => handleReviewDecision('approved')}
                    disabled={isUpdatingApplication}
                  >
                    {isUpdatingApplication ? 'Saving...' : 'Approve'}
                  </button>
                </>
              )}

              {reviewApplication.status === 'approved' && (
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() => handleReviewDecision('active')}
                  disabled={isUpdatingApplication}
                >
                  {isUpdatingApplication ? 'Saving...' : 'Activate Loan'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {reviewIssue && (
        <div
          className="admin-review-overlay"
          onClick={closeIssueModal}
          role="presentation"
        >
          <div
            className="admin-review-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-issue-title"
          >
            <div className="admin-review-header">
              <div>
                <h2 id="admin-issue-title">Manage Issue Report</h2>
                <p>Review the issue details, update its status, and leave a comment for the user.</p>
              </div>
              <button
                type="button"
                className="admin-review-close"
                onClick={closeIssueModal}
                disabled={isUpdatingIssue}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="admin-review-section">
              <h3>Reporter</h3>
              <div className="admin-review-grid">
                <div className="admin-review-item">
                  <span>Name</span>
                  <strong>{reviewIssue.reporter.name}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Email</span>
                  <strong>{reviewIssue.reporter.email || '—'}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Phone</span>
                  <strong>{reviewIssue.reporter.phone || '—'}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Reported</span>
                  <strong>{formatDate(reviewIssue.reportedAt)}</strong>
                </div>
              </div>
            </div>

            <div className="admin-review-section">
              <h3>Issue Details</h3>
              <div className="admin-review-grid">
                <div className="admin-review-item">
                  <span>Type</span>
                  <strong>{reviewIssue.issueType}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Current Status</span>
                  <strong>{reviewIssue.displayStatus}</strong>
                </div>
              </div>
              <p className="admin-review-note">{reviewIssue.description}</p>
            </div>

            {reviewIssue.imageUrl && (
              <div className="admin-review-section">
                <h3>Attachment</h3>
                <img
                  className="admin-issue-image"
                  src={`${API_BASE}${reviewIssue.imageUrl}`}
                  alt="Issue attachment"
                />
              </div>
            )}

            <form className="admin-review-section admin-issue-form" onSubmit={handleIssueUpdate}>
              <h3>Update Issue</h3>

              <div className="admin-issue-fields">
                <div className="admin-issue-status-picker">
                  <div className="admin-issue-field-head">
                    <span className="admin-issue-field-label">Status</span>
                    <span className="admin-issue-field-hint">Choose where this issue sits in the workflow</span>
                  </div>
                  <div className="admin-issue-status-options" role="radiogroup" aria-label="Issue status">
                    {ISSUE_STATUS_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={issueUpdateForm.status === option.value}
                        className={`admin-issue-status-option admin-issue-status-option--${option.value}${
                          issueUpdateForm.status === option.value ? ' is-active' : ''
                        }`}
                        onClick={() =>
                          setIssueUpdateForm((current) => ({
                            ...current,
                            status: option.value,
                          }))
                        }
                        disabled={isUpdatingIssue}
                      >
                        <span className="admin-issue-status-option-label">{option.label}</span>
                        <span className="admin-issue-status-option-copy">{option.description}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-issue-comment-field">
                  <div className="admin-issue-field-head">
                    <span className="admin-issue-field-label">Comment to user</span>
                    <span className="admin-issue-field-hint">
                      Visible to the reporter on their dashboard
                    </span>
                  </div>
                  <div className="admin-issue-comment-box">
                    <textarea
                      className="admin-issue-comment-input"
                      rows="4"
                      value={issueUpdateForm.adminComment}
                      onChange={(event) =>
                        setIssueUpdateForm((current) => ({
                          ...current,
                          adminComment: event.target.value,
                        }))
                      }
                      placeholder="Share an update, next steps, or resolution details with the user..."
                      disabled={isUpdatingIssue}
                      maxLength={5000}
                    />
                    <div className="admin-issue-comment-footer">
                      <span>{issueUpdateForm.adminComment.length}/5000</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="admin-review-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--ghost"
                  onClick={closeIssueModal}
                  disabled={isUpdatingIssue}
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={isUpdatingIssue}
                >
                  {isUpdatingIssue ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewUser && (
        <div
          className="admin-review-overlay"
          onClick={closeUserReviewModal}
          role="presentation"
        >
          <div
            className="admin-review-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-user-review-title"
          >
            <div className="admin-review-header">
              <div>
                <h2 id="admin-user-review-title">Review User Account</h2>
                <p>
                  Review payment history, loan activity, and risk indicators before changing access.
                </p>
              </div>
              <button
                type="button"
                className="admin-review-close"
                onClick={closeUserReviewModal}
                disabled={isUpdatingUser}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {isLoadingUserReview || !userReview ? (
              <p className="admin-message">Loading user review...</p>
            ) : (
              <>
                <div className="admin-review-section">
                  <h3>User Profile</h3>
                  <div className="admin-review-grid">
                    <div className="admin-review-item">
                      <span>Name</span>
                      <strong>{userReview.user.name}</strong>
                    </div>
                    <div className="admin-review-item">
                      <span>Email</span>
                      <strong>{userReview.user.email || '—'}</strong>
                    </div>
                    <div className="admin-review-item">
                      <span>Phone</span>
                      <strong>{userReview.user.phone}</strong>
                    </div>
                    <div className="admin-review-item">
                      <span>Account Status</span>
                      <strong>
                        {userReview.user.isActive ? 'Active' : 'Inactive'}
                      </strong>
                    </div>
                    <div className="admin-review-item">
                      <span>Region</span>
                      <strong>{userReview.user.region || '—'}</strong>
                    </div>
                    <div className="admin-review-item">
                      <span>Member Since</span>
                      <strong>{formatDate(userReview.user.memberSince)}</strong>
                    </div>
                  </div>
                </div>

                <div className={`admin-review-section ${userRiskClass(userReview.assessment.level)}`}>
                  <div className="admin-user-risk-head">
                    <div>
                      <h3>Deactivation Assessment</h3>
                      <p>{userReview.assessment.recommendation}</p>
                    </div>
                    <span className="admin-user-risk-badge">
                      {userReview.assessment.actionLabel}
                    </span>
                  </div>
                  {userReview.assessment.factors.length > 0 && (
                    <ul className="admin-user-risk-factors">
                      {userReview.assessment.factors.map((factor) => (
                        <li key={factor}>{factor}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="admin-review-section">
                  <h3>Account Statistics</h3>
                  <div className="admin-user-stats-grid">
                    <article className="admin-user-stat-card">
                      <span>Late Payments</span>
                      <strong>{userReview.stats.latePayments}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Missed Payments</span>
                      <strong>{userReview.stats.missedPayments}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>On-Time Payments</span>
                      <strong>{userReview.stats.onTimePayments}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Overdue Amount</span>
                      <strong>{userReview.stats.overdueAmountFormatted}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Active Loans</span>
                      <strong>{userReview.stats.activeLoans}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Rejected Applications</span>
                      <strong>{userReview.stats.rejectedApplications}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Open Issues</span>
                      <strong>{userReview.stats.openIssues}</strong>
                    </article>
                    <article className="admin-user-stat-card">
                      <span>Approval Rate</span>
                      <strong>{userReview.stats.approvalRate}%</strong>
                    </article>
                  </div>
                  {userReview.nextDuePayment && (
                    <p className="admin-review-note">
                      Next payment of {userReview.nextDuePayment.amountFormatted} due on{' '}
                      {formatDate(userReview.nextDuePayment.dueDate)}.
                    </p>
                  )}
                </div>

                <div className="admin-review-section">
                  <h3>Payment History</h3>
                  {userReview.paymentHistory.length === 0 ? (
                    <p className="admin-review-note">No payment schedule recorded for this user yet.</p>
                  ) : (
                    <div className="admin-user-payment-list">
                      {userReview.paymentHistory.map((payment) => (
                        <article key={payment.id} className="admin-user-payment-item">
                          <div>
                            <strong>Installment {payment.installmentNumber}</strong>
                            <small>Due {formatDate(payment.dueDate)}</small>
                          </div>
                          <div className="admin-user-payment-meta">
                            <span>{payment.amountFormatted}</span>
                            <span className={paymentStatusClass(payment.displayStatus)}>
                              {payment.displayStatus}
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                <div className="admin-review-section">
                  <h3>Recent Loan Applications</h3>
                  {userReview.recentApplications.length === 0 ? (
                    <p className="admin-review-note">No loan applications submitted yet.</p>
                  ) : (
                    <div className="admin-user-payment-list">
                      {userReview.recentApplications.map((application) => (
                        <article key={application.id} className="admin-user-payment-item">
                          <div>
                            <strong>{application.loanAmountFormatted}</strong>
                            <small>{formatDate(application.submittedAt)}</small>
                          </div>
                          <span className={statusClass(application.displayStatus)}>
                            {application.displayStatus}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                <div className="admin-review-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost"
                    onClick={closeUserReviewModal}
                    disabled={isUpdatingUser}
                  >
                    Close
                  </button>
                  {userReview.user.isActive ? (
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger"
                      onClick={() => handleUserStatusChange(false)}
                      disabled={isUpdatingUser}
                    >
                      {isUpdatingUser ? 'Saving...' : 'Deactivate User'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      onClick={() => handleUserStatusChange(true)}
                      disabled={isUpdatingUser}
                    >
                      {isUpdatingUser ? 'Saving...' : 'Activate User'}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboardPage;
