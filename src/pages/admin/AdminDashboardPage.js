import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import * as adminApi from '../../api/admin';
import { isValidPhone, PHONE_FORMAT_MESSAGE } from '../../api/auth';
import { clearAuth, getApiErrorMessage, getAdminRoleLabel, isSuperAdmin, saveAuth } from '../../services/authStorage';
import 'sweetalert2/dist/sweetalert2.min.css';
import '../../Admin.css';
import AdminLayout from '../../components/admin/AdminLayout';
import StatsSection from '../../components/admin/sections/StatsSection';
import ProfitSection from '../../components/admin/sections/ProfitSection';
import ReviewsSection from '../../components/admin/sections/ReviewsSection';
import IssuesSection from '../../components/admin/sections/IssuesSection';
import SuggestionsSection from '../../components/admin/sections/SuggestionsSection';
import UsersSection from '../../components/admin/sections/UsersSection';
import ApplicantAccessSection from '../../components/admin/sections/ApplicantAccessSection';
import AdminsSection from '../../components/admin/sections/AdminsSection';
import SettingsSection from '../../components/admin/sections/SettingsSection';
import LoanReviewModal from '../../components/admin/modals/LoanReviewModal';
import IssueReviewModal from '../../components/admin/modals/IssueReviewModal';
import SuggestionReviewModal from '../../components/admin/modals/SuggestionReviewModal';
import UserReviewModal from '../../components/admin/modals/UserReviewModal';
import {
  confirmAction,
  showError,
  showInfo,
  showSuccess,
  SWAL_CONFIRM,
} from './adminSwal';
import {
  ADMIN_MANAGEMENT_NAV,
  ADMIN_SEARCH_PLACEHOLDERS,
  ADMIN_SECTION_TITLES,
  BASE_NAV_ITEMS,
  EMPTY_ADMIN_FORM,
  EMPTY_PASSWORD_FORM,
  ISSUE_STATUS_OPTIONS,
  SUGGESTION_STATUS_OPTIONS,
  TABLE_PAGE_SIZE,
} from './adminConstants';

const EMPTY_CLIENT_FORM = {
  firstName: '',
  lastName: '',
  phone: '',
  age: '',
  region: '',
  town: '',
  password: '',
};

const EMPTY_LOAN_FORM = {
  userId: '',
  clientName: '',
  clientPhone: '',
  clientRegion: '',
  clientTown: '',
  monthlySalary: '',
  loanAmount: '',
  payoutMethod: '',
  firstDeductionDate: '',
};

const LOAN_DOCUMENT_FIELDS = [
  { key: 'certifiedId', label: 'Certified ID' },
  { key: 'bankStatement', label: 'Bank Statement' },
  { key: 'payslip', label: 'Latest Payslip' },
];

const EMPTY_LOAN_DOCUMENTS = {
  certifiedId: null,
  bankStatement: null,
  payslip: null,
};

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
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionStatusFilter, setSuggestionStatusFilter] = useState('');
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
  const [reviewSuggestion, setReviewSuggestion] = useState(null);
  const [reviewUser, setReviewUser] = useState(null);
  const [userReview, setUserReview] = useState(null);
  const [issueUpdateForm, setIssueUpdateForm] = useState({ status: 'pending', adminComment: '' });
  const [suggestionUpdateForm, setSuggestionUpdateForm] = useState({
    status: 'pending',
    adminComment: '',
  });
  const [isUpdatingApplication, setIsUpdatingApplication] = useState(false);
  const [isUpdatingIssue, setIsUpdatingIssue] = useState(false);
  const [isUpdatingSuggestion, setIsUpdatingSuggestion] = useState(false);
  const [isLoadingUserReview, setIsLoadingUserReview] = useState(false);
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lendingPool, setLendingPool] = useState(null);
  const [lendingPoolInput, setLendingPoolInput] = useState('');
  const [isSavingLendingPool, setIsSavingLendingPool] = useState(false);
  const [loanFees, setLoanFees] = useState(null);
  const [namfisaFeeInput, setNamfisaFeeInput] = useState('1');
  const [isSavingLoanFees, setIsSavingLoanFees] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [isSavingMaintenance, setIsSavingMaintenance] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportingUserId, setExportingUserId] = useState(null);
  const [isExportingApplication, setIsExportingApplication] = useState(false);
  const [loanPayments, setLoanPayments] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [isLoadingPayments, setIsLoadingPayments] = useState(false);
  const [markingPaymentId, setMarkingPaymentId] = useState(null);
  const [deductionDates, setDeductionDates] = useState([]);
  const [proofOfPaymentFile, setProofOfPaymentFile] = useState(null);
  const [proofOfPaymentPreview, setProofOfPaymentPreview] = useState('');
  const [proofOfPaymentName, setProofOfPaymentName] = useState('');
  const [isSavingProof, setIsSavingProof] = useState(false);
  const [additionalImageDrafts, setAdditionalImageDrafts] = useState({});
  const [savingAdditionalImageSlot, setSavingAdditionalImageSlot] = useState(null);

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

  const [profitSummary, setProfitSummary] = useState(null);
  const [profitMonth, setProfitMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [updatingLoanBlockUserId, setUpdatingLoanBlockUserId] = useState(null);
  const [showClientForm, setShowClientForm] = useState(false);
  const [clientForm, setClientForm] = useState(EMPTY_CLIENT_FORM);
  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [isExportingUsers, setIsExportingUsers] = useState(false);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [loanForm, setLoanForm] = useState(EMPTY_LOAN_FORM);
  const [loanClients, setLoanClients] = useState([]);
  const [isLoadingLoanClients, setIsLoadingLoanClients] = useState(false);
  const [isCreatingLoan, setIsCreatingLoan] = useState(false);
  const [loanDocuments, setLoanDocuments] = useState(EMPTY_LOAN_DOCUMENTS);

  const loadActivityStats = useCallback(async () => {
    const response = await adminApi.getAdminActivityStats(token);
    setActivityStats(response.data);
  }, [token]);

  const loadProfitSummary = useCallback(async () => {
    const response = await adminApi.getAdminProfitSummary(token, profitMonth);
    setProfitSummary(response.data);
  }, [token, profitMonth]);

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

  const loadLoanFees = useCallback(async () => {
    const response = await adminApi.getAdminLoanFees(token);
    setLoanFees(response.data);
    setNamfisaFeeInput(String(response.data.namfisaFeePercent));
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

  const loadSuggestions = useCallback(async () => {
    const response = await adminApi.getAdminSuggestions(token, {
      search,
      page,
      limit: TABLE_PAGE_SIZE,
      status: suggestionStatusFilter,
    });
    setSuggestions(response.data.suggestions);
    setPagination(response.data.pagination);
  }, [token, search, page, suggestionStatusFilter]);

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

  const loadSiteMaintenance = useCallback(async () => {
    const response = await adminApi.getSiteMaintenance(token);
    setMaintenanceMode(Boolean(response.data.maintenanceMode));
  }, [token]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      clearMessage();

      try {
        if (activeNav === 'stats') {
          await loadActivityStats();
        }

        if (activeNav === 'profit') {
          await loadProfitSummary();
        }

        if (activeNav === 'reviews') {
          await Promise.all([loadApplications(), loadLendingPool(), loadLoanFees()]);
        }

        if (activeNav === 'issues') {
          await loadIssues();
        }

        if (activeNav === 'suggestions') {
          await loadSuggestions();
        }

        if (activeNav === 'users' || activeNav === 'loanAccess') {
          await loadUsers();
        }

        if (activeNav === 'admins' && canManageAdmins) {
          await Promise.all([loadAdmins(), loadSiteMaintenance()]);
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
  }, [activeNav, canManageAdmins, loadActivityStats, loadProfitSummary, loadAdmins, loadSiteMaintenance, loadApplications, loadIssues, loadSuggestions, loadLendingPool, loadLoanFees, loadUsers, navigate]);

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

  const clearProofOfPayment = useCallback(() => {
    setProofOfPaymentFile(null);
    setProofOfPaymentName('');
    setProofOfPaymentPreview((currentPreview) => {
      if (currentPreview) {
        URL.revokeObjectURL(currentPreview);
      }

      return '';
    });

    const input = document.getElementById('admin-proof-of-payment');
    if (input) {
      input.value = '';
    }
  }, []);

  const clearAdditionalImageDrafts = useCallback(() => {
    setAdditionalImageDrafts((current) => {
      Object.values(current).forEach((draft) => {
        if (draft?.previewUrl) {
          URL.revokeObjectURL(draft.previewUrl);
        }
      });
      return {};
    });
  }, []);

  const closeReviewModal = useCallback(() => {
    if (isUpdatingApplication || isSavingProof || markingPaymentId || savingAdditionalImageSlot) {
      return;
    }

    setReviewApplication(null);
    setLoanPayments([]);
    setPaymentSummary(null);
    setDeductionDates([]);
    clearProofOfPayment();
    clearAdditionalImageDrafts();
  }, [
    isUpdatingApplication,
    isSavingProof,
    markingPaymentId,
    savingAdditionalImageSlot,
    clearProofOfPayment,
    clearAdditionalImageDrafts,
  ]);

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

  const buildDeductionSchedule = (firstDate, termMonths) => {
    const months = Number(termMonths) || 0;
    const date = String(firstDate || '').trim();

    if (!months || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return Array.from({ length: months }, () => '');
    }

    const [year, month, day] = date.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);

    if (
      parsed.getFullYear() !== year
      || parsed.getMonth() !== month - 1
      || parsed.getDate() !== day
    ) {
      return Array.from({ length: months }, () => '');
    }

    return Array.from({ length: months }, (_, index) => {
      const totalMonths = month - 1 + index;
      const nextYear = year + Math.floor(totalMonths / 12);
      const nextMonthIndex = ((totalMonths % 12) + 12) % 12;
      const daysInMonth = new Date(nextYear, nextMonthIndex + 1, 0).getDate();
      const nextDay = Math.min(day, daysInMonth);

      return `${nextYear}-${String(nextMonthIndex + 1).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`;
    });
  };

  const openReviewModal = async (application) => {
    clearMessage();
    clearProofOfPayment();
    clearAdditionalImageDrafts();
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

  const handleProofOfPaymentChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      event.target.value = '';
      await showError('Invalid file type', 'Proof of payment must be an image file.');
      return;
    }

    setProofOfPaymentPreview((currentPreview) => {
      if (currentPreview) {
        URL.revokeObjectURL(currentPreview);
      }

      return URL.createObjectURL(file);
    });
    setProofOfPaymentFile(file);
    setProofOfPaymentName(file.name);
  };

  const handleFirstDeductionDateChange = (value) => {
    const termMonths = reviewApplication?.termMonths || 1;
    setDeductionDates(buildDeductionSchedule(value, termMonths));
  };

  const validateDeductionDates = () => {
    const termMonths = reviewApplication?.termMonths || 0;

    if (!termMonths) {
      return 'Invalid repayment term.';
    }

    if (!deductionDates[0]) {
      return 'Please set the Month 1 deduction date before approving.';
    }

    const schedule = buildDeductionSchedule(deductionDates[0], termMonths);

    if (schedule.length !== termMonths || schedule.some((date) => !date)) {
      return 'Month 1 deduction date must be a valid date.';
    }

    return null;
  };

  const handleMarkPaymentReceived = async (payment) => {
    const confirmResult = await confirmAction({
      title: 'Mark payment collected?',
      text: `Confirm collection of ${payment.amountFormatted} for installment ${payment.installmentNumber}. An SMS acknowledgement will be sent to the applicant.`,
      confirmButtonText: 'Mark Collected',
    });

    if (!confirmResult.isConfirmed) {
      return;
    }

    setMarkingPaymentId(payment.id);

    try {
      const response = await adminApi.markPaymentReceived(token, payment.id);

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

      await showSuccess(
        'Payment collected',
        response.message || 'Payment marked as collected.'
      );
    } catch (error) {
      await showError(
        'Could not mark payment',
        getApiErrorMessage(error, 'Unable to mark payment as collected.')
      );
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

    const confirmation = await confirmAction({
      title: 'Update issue?',
      text: `Save changes for issue #${reviewIssue.id}?`,
      confirmButtonText: 'Yes, update',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsUpdatingIssue(true);

    try {
      await adminApi.updateAdminIssue(token, reviewIssue.id, issueUpdateForm);
      setReviewIssue(null);
      await loadIssues();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
      await showSuccess('Issue updated', `Issue #${reviewIssue.id} has been updated.`);
    } catch (error) {
      await showError('Could not update issue', getApiErrorMessage(error));
    } finally {
      setIsUpdatingIssue(false);
    }
  };

  const closeSuggestionModal = useCallback(() => {
    if (isUpdatingSuggestion) {
      return;
    }

    setReviewSuggestion(null);
  }, [isUpdatingSuggestion]);

  useEffect(() => {
    if (!reviewSuggestion) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeSuggestionModal();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reviewSuggestion, closeSuggestionModal]);

  const openSuggestionModal = (suggestion) => {
    clearMessage();
    setReviewSuggestion(suggestion);
    setSuggestionUpdateForm({
      status: suggestion.status,
      adminComment: suggestion.adminComment || '',
    });
  };

  const handleSuggestionUpdate = async (event) => {
    event.preventDefault();

    if (!reviewSuggestion) {
      return;
    }

    const confirmation = await confirmAction({
      title: 'Update suggestion?',
      text: `Save changes for suggestion #${reviewSuggestion.id}?`,
      confirmButtonText: 'Yes, update',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsUpdatingSuggestion(true);

    try {
      await adminApi.updateAdminSuggestion(
        token,
        reviewSuggestion.id,
        suggestionUpdateForm
      );
      setReviewSuggestion(null);
      await loadSuggestions();
      await showSuccess(
        'Suggestion updated',
        `Suggestion #${reviewSuggestion.id} has been updated.`
      );
    } catch (error) {
      await showError('Could not update suggestion', getApiErrorMessage(error));
    } finally {
      setIsUpdatingSuggestion(false);
    }
  };

  const handleReviewDecision = async (nextStatus) => {
    if (!reviewApplication) {
      return;
    }

    let rejectionReason = '';

    if (nextStatus === 'rejected') {
      const awaitingAcceptance = reviewApplication.status === 'awaiting_acceptance';
      const rejectResult = await Swal.fire({
        title: awaitingAcceptance ? 'Cancel this loan?' : 'Reject application?',
        text: awaitingAcceptance
          ? `Cancel the loan created for ${reviewApplication.applicant.name}? No SMS will be sent.`
          : `Provide a reason for rejecting ${reviewApplication.applicant.name}'s application. This will be sent to the applicant.`,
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
        confirmButtonText: reviewApplication.status === 'awaiting_acceptance' ? 'Cancel loan' : 'Reject application',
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
          await showError('Missing deduction dates', validationError);
          return;
        }
      }

      const decisionCopy = {
        approved: {
          title: 'Approve application?',
          text: `Approve the loan for ${reviewApplication.applicant.name}? They will receive an SMS. You can attach the proof of payment at any time afterwards.`,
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

      const result = await confirmAction({
        title: copy.title,
        text: copy.text,
        confirmButtonText: copy.confirmText,
      });

      if (!result.isConfirmed) {
        return;
      }
    }

    setIsUpdatingApplication(true);

    try {
      const applicantName = reviewApplication.applicant.name;
      const outcomeLabel =
        nextStatus === 'active'
          ? 'activated'
          : nextStatus === 'approved'
            ? 'approved'
            : 'rejected';

      await adminApi.updateApplicationStatus(
        token,
        reviewApplication.id,
        nextStatus,
        rejectionReason,
        nextStatus === 'approved' ? deductionDates : null
      );
      clearProofOfPayment();
      setReviewApplication(null);
      await Promise.all([loadApplications(), loadLendingPool()]);
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
      await showSuccess(
        `Application ${outcomeLabel}`,
        nextStatus === 'approved'
          ? `Application for ${applicantName} has been approved and an SMS was sent. Open the application again to attach the proof of payment once you have paid.`
          : `Application for ${applicantName} has been ${outcomeLabel}.`
      );
    } catch (error) {
      await showError('Could not update application', getApiErrorMessage(error));
    } finally {
      setIsUpdatingApplication(false);
    }
  };

  const handleAdditionalImageChange = async (slot, event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      event.target.value = '';
      await showError('Invalid file type', 'Additional images must be image files.');
      return;
    }

    setAdditionalImageDrafts((current) => {
      if (current[slot]?.previewUrl) {
        URL.revokeObjectURL(current[slot].previewUrl);
      }

      return {
        ...current,
        [slot]: {
          file,
          name: file.name,
          previewUrl: URL.createObjectURL(file),
        },
      };
    });
  };

  const handleSaveAdditionalImage = async (slot) => {
    const draft = additionalImageDrafts[slot];

    if (!reviewApplication || !draft?.file) {
      return;
    }

    setSavingAdditionalImageSlot(slot);

    try {
      const response = await adminApi.attachAdditionalImage(
        token,
        reviewApplication.id,
        slot,
        draft.file
      );
      setReviewApplication(response.data);
      setAdditionalImageDrafts((current) => {
        if (current[slot]?.previewUrl) {
          URL.revokeObjectURL(current[slot].previewUrl);
        }

        const next = { ...current };
        delete next[slot];
        return next;
      });
      await loadApplications();
      await showSuccess('Image saved', `Additional image ${slot} is now visible to the client.`);
    } catch (error) {
      await showError('Could not save image', getApiErrorMessage(error));
    } finally {
      setSavingAdditionalImageSlot(null);
    }
  };

  const handleSaveProofOfPayment = async () => {
    if (!reviewApplication || !proofOfPaymentFile) {
      return;
    }

    const isReplacement = Boolean(reviewApplication.proofOfPaymentUrl);
    const willActivate = reviewApplication.status === 'approved';
    const activationNote = willActivate ? ' The loan will move to Active.' : '';
    const applicantName = reviewApplication.applicant.name;
    const confirmation = await confirmAction({
      title: isReplacement ? 'Replace proof of payment?' : 'Save proof of payment?',
      text: isReplacement
        ? `Replace the saved proof of payment for ${applicantName}? No SMS will be sent.${activationNote}`
        : `Save the proof of payment for ${applicantName}? An SMS will tell them payment has been completed to their account/EFT.${activationNote}`,
      confirmButtonText: isReplacement ? 'Yes, replace' : 'Yes, save',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSavingProof(true);

    try {
      const response = await adminApi.attachProofOfPayment(
        token,
        reviewApplication.id,
        proofOfPaymentFile
      );
      setReviewApplication(response.data);
      clearProofOfPayment();
      await loadApplications();
      await showSuccess(
        isReplacement ? 'Proof of payment replaced' : 'Proof of payment saved',
        isReplacement
          ? `The proof of payment for ${applicantName} has been updated.`
          : `Proof of payment saved and an SMS was sent to ${applicantName}.${willActivate ? ' The loan is now Active.' : ''}`
      );
    } catch (error) {
      await showError('Could not save proof of payment', getApiErrorMessage(error));
    } finally {
      setIsSavingProof(false);
    }
  };

  const handleUpdateLendingPool = async (event) => {
    event.preventDefault();

    const nextAvailable = Number(lendingPoolInput);

    if (!Number.isFinite(nextAvailable) || nextAvailable < 0) {
      await showError('Invalid amount', 'Enter a valid available to loan amount.');
      return;
    }

    const result = await confirmAction({
      title: 'Update available to loan?',
      text: `Set the amount available to loan out to N$ ${nextAvailable.toLocaleString('en-NA')}?`,
      confirmButtonText: 'Yes, update',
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
      await showSuccess('Available to loan updated', 'Available to loan updated successfully.');
    } catch (error) {
      await showError('Could not update pool', getApiErrorMessage(error));
    } finally {
      setIsSavingLendingPool(false);
    }
  };

  const handleUpdateLoanFees = async (event) => {
    event.preventDefault();

    const nextPercent = Number(namfisaFeeInput);

    if (!Number.isFinite(nextPercent) || nextPercent < 0 || nextPercent > 100) {
      await showError('Invalid fee', 'Enter a valid NAMFISA fee between 0% and 100%.');
      return;
    }

    const result = await confirmAction({
      title: 'Update NAMFISA fee?',
      text: `Set the NAMFISA fee to ${nextPercent}% of the loan amount?`,
      confirmButtonText: 'Yes, update',
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsSavingLoanFees(true);
    clearMessage();

    try {
      const response = await adminApi.updateAdminLoanFees(token, nextPercent);
      setLoanFees(response.data);
      setNamfisaFeeInput(String(response.data.namfisaFeePercent));
      await showSuccess('NAMFISA fee updated', 'NAMFISA fee updated successfully.');
    } catch (error) {
      await showError('Could not update fee', getApiErrorMessage(error));
    } finally {
      setIsSavingLoanFees(false);
    }
  };

  const handleToggleMaintenance = async (event) => {
    const nextMode = event.target.checked;
    const confirmation = await confirmAction({
      title: nextMode ? 'Turn on maintenance?' : 'Turn off maintenance?',
      text: nextMode
        ? "Clients will not be able to register, reset a password, or apply for a loan. The site is under maintenance. Please contact us on What's App."
        : 'Clients will be able to register, reset a password, and apply for a loan again.',
      confirmButtonText: nextMode ? 'Yes, turn on' : 'Yes, turn off',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSavingMaintenance(true);

    try {
      const response = await adminApi.updateSiteMaintenance(token, nextMode);
      setMaintenanceMode(Boolean(response.data.maintenanceMode));
      await showSuccess(
        nextMode ? 'Maintenance on' : 'Maintenance off',
        response.message
      );
    } catch (error) {
      await showError('Could not update maintenance', getApiErrorMessage(error));
    } finally {
      setIsSavingMaintenance(false);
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

    const result = await confirmAction({
      title: actionCopy.title,
      text: actionCopy.text,
      icon: 'warning',
      confirmButtonText: actionCopy.confirmText,
      confirmButtonColor: nextIsActive
        ? SWAL_CONFIRM.confirmButtonColor
        : '#c0392b',
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsUpdatingUser(true);

    try {
      const userName = userReview.user.name;
      await adminApi.updateUserStatus(token, reviewUser.id, nextIsActive);
      setReviewUser(null);
      setUserReview(null);
      await loadUsers();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
      await showSuccess(
        nextIsActive ? 'User activated' : 'User deactivated',
        `${userName} has been ${nextIsActive ? 'activated' : 'deactivated'}.`
      );
    } catch (error) {
      await showError('Could not update user', getApiErrorMessage(error));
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

  const handleToggleAdminForm = () => {
    if (showAdminForm) {
      resetAdminForm();
    } else {
      setEditingAdminId(null);
      setAdminForm(EMPTY_ADMIN_FORM);
      setShowAdminForm(true);
    }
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

  const handleDownloadAllUsers = async () => {
    setIsExportingUsers(true);
    clearMessage();

    try {
      await adminApi.downloadAllUsersExport(token, { search });
      showMessage('User records downloaded successfully.');
    } catch (error) {
      showMessage(getApiErrorMessage(error, 'Unable to download user records.'), 'error');
    } finally {
      setIsExportingUsers(false);
    }
  };

  const handleToggleClientForm = () => {
    setShowClientForm((current) => !current);
    setClientForm(EMPTY_CLIENT_FORM);
  };

  const handleClientFormChange = (event) => {
    const { name, value } = event.target;
    setClientForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'region' ? { town: '' } : {}),
    }));
  };

  const handleCreateClient = async (event) => {
    event.preventDefault();

    if (!isValidPhone(clientForm.phone)) {
      await showError('Check the phone number', PHONE_FORMAT_MESSAGE);
      return;
    }

    if (
      clientForm.password.length < 8
      || !/[A-Z]/.test(clientForm.password)
      || !/[a-z]/.test(clientForm.password)
      || !/[0-9]/.test(clientForm.password)
    ) {
      await showError(
        'Choose a stronger password',
        'The temporary password must be at least 8 characters and include an uppercase letter, a lowercase letter and a number.'
      );
      return;
    }

    const clientName = `${clientForm.firstName.trim()} ${clientForm.lastName.trim()}`;
    const confirmation = await confirmAction({
      title: 'Create client account?',
      text: `Create an account for ${clientName}? They will sign in with their phone number and the temporary password.`,
      confirmButtonText: 'Yes, create',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsCreatingClient(true);

    try {
      await adminApi.createAdminClient(token, {
        firstName: clientForm.firstName.trim(),
        lastName: clientForm.lastName.trim(),
        phone: clientForm.phone.trim(),
        age: Number(clientForm.age),
        region: clientForm.region,
        town: clientForm.town,
        password: clientForm.password,
      });

      setShowClientForm(false);
      setClientForm(EMPTY_CLIENT_FORM);
      setPage(1);
      await loadUsers();
      await showSuccess(
        'Client created',
        `${clientName} can now sign in with their phone number and the temporary password.`
      );
    } catch (error) {
      await showError('Could not create client', getApiErrorMessage(error));
    } finally {
      setIsCreatingClient(false);
    }
  };

  const loadLoanClients = async () => {
    setIsLoadingLoanClients(true);

    try {
      const firstPage = await adminApi.getAdminUsers(token, {
        search: '',
        page: 1,
        limit: 100,
      });
      const users = [...(firstPage.data.users || [])];
      const totalPages = firstPage.data.pagination?.totalPages || 1;

      for (let pageNumber = 2; pageNumber <= totalPages; pageNumber += 1) {
        const nextPage = await adminApi.getAdminUsers(token, {
          search: '',
          page: pageNumber,
          limit: 100,
        });
        users.push(...(nextPage.data.users || []));
      }

      setLoanClients(users);
    } catch (error) {
      setLoanClients([]);
      await showError('Could not load clients', getApiErrorMessage(error));
    } finally {
      setIsLoadingLoanClients(false);
    }
  };

  const clearLoanDocuments = () => {
    setLoanDocuments((current) => {
      Object.values(current).forEach((document) => {
        if (document?.previewUrl) {
          URL.revokeObjectURL(document.previewUrl);
        }
      });
      return EMPTY_LOAN_DOCUMENTS;
    });
  };

  const handleToggleLoanForm = () => {
    if (showLoanForm) {
      setShowLoanForm(false);
      setLoanForm(EMPTY_LOAN_FORM);
      clearLoanDocuments();
      setLoanClients([]);
      return;
    }

    setShowLoanForm(true);
    setLoanForm(EMPTY_LOAN_FORM);
    clearLoanDocuments();
    loadLoanClients();
  };

  const handleLoanDocumentChange = (docKey, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      showError('Check the document', 'Only PDF documents are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showError('Check the document', 'Each document must be 5MB or smaller.');
      return;
    }

    setLoanDocuments((current) => {
      if (current[docKey]?.previewUrl) {
        URL.revokeObjectURL(current[docKey].previewUrl);
      }

      return {
        ...current,
        [docKey]: {
          file,
          name: file.name,
          previewUrl: URL.createObjectURL(file),
        },
      };
    });
  };

  const handleLoanFormChange = (event) => {
    const { name, value } = event.target;
    setLoanForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleLoanClientChange = (event) => {
    const userId = event.target.value;
    const client = loanClients.find((item) => String(item.id) === String(userId));

    setLoanForm((current) => ({
      ...current,
      userId,
      clientName: client?.name || '',
      clientPhone: client?.phone || '',
      clientRegion: client?.region || '',
      clientTown: client?.town || '',
    }));
  };

  const handleCreateLoan = async (event) => {
    event.preventDefault();

    if (!loanForm.userId) {
      await showError('Choose a client', 'Search for the client and select them before creating the loan.');
      return;
    }

    const amount = Number(loanForm.loanAmount);
    const salary = Number(loanForm.monthlySalary);

    if (!Number.isFinite(salary) || salary <= 0) {
      await showError('Enter the monthly salary', 'Monthly salary is required and must be greater than 0.');
      return;
    }

    if (!Number.isFinite(amount) || amount < 500) {
      await showError('Check the loan amount', 'Enter a loan amount of at least N$500.');
      return;
    }

    if (!loanForm.payoutMethod) {
      await showError('Choose a payout method', 'Select Account Transfer or EFT.');
      return;
    }

    const termMonths = amount >= 20000 ? 3 : amount >= 10000 ? 2 : 1;
    const deductionSchedule = buildDeductionSchedule(loanForm.firstDeductionDate, termMonths);

    if (!loanForm.firstDeductionDate || deductionSchedule.length !== termMonths || deductionSchedule.some((date) => !date)) {
      await showError('Set the deduction date', 'Set the Month 1 deduction date before creating the loan.');
      return;
    }

    const missingDocuments = LOAN_DOCUMENT_FIELDS.filter((field) => !loanDocuments[field.key]).map(
      (field) => field.label
    );

    if (missingDocuments.length > 0) {
      await showError('Upload the documents', `Please upload: ${missingDocuments.join(', ')}.`);
      return;
    }

    const confirmation = await confirmAction({
      title: 'Create this loan?',
      text: `Create a loan of N$ ${amount.toLocaleString('en-NA')} for ${loanForm.clientName}? They must accept it on their dashboard. Once they accept, the loan is approved. No SMS will be sent.`,
      confirmButtonText: 'Yes, create',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsCreatingLoan(true);

    try {
      const formData = new FormData();
      formData.append('userId', String(loanForm.userId));
      formData.append('monthlySalary', String(salary));
      formData.append('loanAmount', String(amount));
      formData.append('payoutMethod', loanForm.payoutMethod);
      formData.append('firstDeductionDate', loanForm.firstDeductionDate);
      LOAN_DOCUMENT_FIELDS.forEach((field) => {
        formData.append(field.key, loanDocuments[field.key].file, loanDocuments[field.key].name);
      });

      await adminApi.createAdminLoan(token, formData);

      setShowLoanForm(false);
      setLoanForm(EMPTY_LOAN_FORM);
      clearLoanDocuments();
      setLoanClients([]);
      setPage(1);
      await loadApplications();
      await showSuccess(
        'Loan created',
        `${loanForm.clientName} must accept the loan on their dashboard. Once they accept, it is approved. No SMS was sent.`
      );
    } catch (error) {
      await showError('Could not create loan', getApiErrorMessage(error));
    } finally {
      setIsCreatingLoan(false);
    }
  };

  const handleToggleUserLoanBlock = async (userRecord) => {
    const nextBlocked = !userRecord.isLoanBlocked;
    let reason = '';

    if (nextBlocked) {
      const result = await Swal.fire({
        ...SWAL_CONFIRM,
        icon: 'warning',
        title: 'Block user from applying?',
        text: `${userRecord.name} will not be able to submit new loan applications until unblocked.`,
        input: 'text',
        inputLabel: 'Reason (optional)',
        inputPlaceholder: 'e.g. Unpaid balance or verification issue',
        confirmButtonText: 'Yes, block',
      });

      if (!result.isConfirmed) {
        return;
      }

      reason = (result.value || '').trim();
    } else {
      const result = await confirmAction({
        title: 'Unblock user?',
        text: `Allow ${userRecord.name} to submit new loan applications again?`,
        confirmButtonText: 'Yes, unblock',
      });

      if (!result.isConfirmed) {
        return;
      }
    }

    setUpdatingLoanBlockUserId(userRecord.id);
    clearMessage();

    try {
      const response = await adminApi.updateAdminUserLoanBlock(token, userRecord.id, {
        isLoanBlocked: nextBlocked,
        reason,
      });

      setUsers((current) =>
        current.map((item) =>
          item.id === userRecord.id
            ? {
                ...item,
                isLoanBlocked: response.data.isLoanBlocked,
                loanBlockReason: response.data.loanBlockReason,
              }
            : item
        )
      );

      await showSuccess(
        nextBlocked ? 'User blocked' : 'User unblocked',
        nextBlocked
          ? `${userRecord.name} can no longer apply for loans.`
          : `${userRecord.name} can apply for loans again.`
      );
    } catch (error) {
      await showError('Could not update loan access', getApiErrorMessage(error));
    } finally {
      setUpdatingLoanBlockUserId(null);
    }
  };

  const handleSaveAdmin = async (event) => {
    event.preventDefault();
    clearMessage();

    if (!isValidPhone(adminForm.phone)) {
      await showError('Invalid phone number', PHONE_FORMAT_MESSAGE);
      return;
    }

    const isUpdate = Boolean(editingAdminId);
    const confirmation = await confirmAction(
      isUpdate
        ? {
            title: 'Update admin?',
            text: `Save changes for ${adminForm.firstName} ${adminForm.lastName}?`.trim(),
            confirmButtonText: 'Yes, update',
          }
        : {
            title: 'Create admin?',
            text: `Create an admin account for ${adminForm.firstName} ${adminForm.lastName}? Login details will be emailed.`,
            confirmButtonText: 'Yes, create',
          }
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSavingAdmin(true);

    try {
      if (isUpdate) {
        const response = await adminApi.updateAdmin(token, editingAdminId, adminForm);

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

        resetAdminForm();
        await loadAdmins();
        if (activeNav === 'stats') {
          await loadActivityStats();
        }
        await showSuccess('Admin updated', 'Admin account has been updated successfully.');
      } else {
        await adminApi.createAdmin(token, adminForm);
        resetAdminForm();
        await loadAdmins();
        if (activeNav === 'stats') {
          await loadActivityStats();
        }
        await showSuccess(
          'Admin created',
          'Admin account created. Login details were emailed to the new admin.'
        );
      }
    } catch (error) {
      await showError(
        isUpdate ? 'Could not update admin' : 'Could not create admin',
        getApiErrorMessage(error)
      );
    } finally {
      setIsSavingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (adminRecord) => {
    const result = await confirmAction({
      title: 'Delete admin?',
      text: `Remove ${adminRecord.name}? This cannot be undone.`,
      icon: 'warning',
      confirmButtonText: 'Yes, delete',
      confirmButtonColor: '#c0392b',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await adminApi.deleteAdmin(token, adminRecord.id);
      await loadAdmins();
      if (activeNav === 'stats') {
        await loadActivityStats();
      }
      await showSuccess('Admin deleted', `${adminRecord.name} has been removed.`);
    } catch (error) {
      await showError('Could not delete', getApiErrorMessage(error));
    }
  };

  const handleLogout = async () => {
    const confirmation = await confirmAction({
      title: 'Log out?',
      text: 'You will need to sign in again to access the admin dashboard.',
      confirmButtonText: 'Yes, log out',
      icon: 'warning',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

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
      await showError('Passwords do not match', 'New password and confirmation do not match.');
      return;
    }

    const confirmation = await confirmAction({
      title: 'Change password?',
      text: 'Update your admin password now?',
      confirmButtonText: 'Yes, change password',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsChangingPassword(true);
    clearMessage();

    try {
      await adminApi.changeAdminPassword(token, passwordForm);
      setPasswordForm(EMPTY_PASSWORD_FORM);
      await showSuccess('Password updated', 'Your password has been changed successfully.');
    } catch (error) {
      await showError('Could not change password', getApiErrorMessage(error));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleUpdatePhone = async (event) => {
    event.preventDefault();

    const nextPhone = profilePhone.trim();

    if (!nextPhone) {
      await showError('Phone required', 'Phone number is required.');
      return;
    }

    if (!isValidPhone(nextPhone)) {
      await showError('Invalid phone number', PHONE_FORMAT_MESSAGE);
      return;
    }

    if (nextPhone === (currentUser.phone || '')) {
      await showInfo('No changes', 'No changes to save.');
      return;
    }

    const result = await confirmAction({
      title: 'Update phone number?',
      text: `Change your phone number to ${nextPhone}?`,
      confirmButtonText: 'Yes, update',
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

      await showSuccess('Phone updated', 'Your phone number has been updated successfully.');
    } catch (error) {
      await showError('Could not update phone', getApiErrorMessage(error));
    } finally {
      setIsUpdatingPhone(false);
    }
  };

  const headerFilters = (
    <>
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
          {ISSUE_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      )}
      {activeNav === 'suggestions' && (
        <select
          className="admin-filter-select"
          value={suggestionStatusFilter}
          onChange={(event) => {
            setSuggestionStatusFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {SUGGESTION_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      )}
    </>
  );

  const modals = (
    <>
      <LoanReviewModal
        reviewApplication={reviewApplication}
        closeReviewModal={closeReviewModal}
        isUpdatingApplication={isUpdatingApplication}
        namfisaFeeRate={loanFees?.namfisaFeeRate}
        poolRemaining={lendingPool?.remainingAmount}
        deductionDates={deductionDates}
        handleFirstDeductionDateChange={handleFirstDeductionDateChange}
        proofOfPaymentName={proofOfPaymentName}
        proofOfPaymentPreview={proofOfPaymentPreview}
        handleProofOfPaymentChange={handleProofOfPaymentChange}
        clearProofOfPayment={clearProofOfPayment}
        isSavingProof={isSavingProof}
        handleSaveProofOfPayment={handleSaveProofOfPayment}
        additionalImageDrafts={additionalImageDrafts}
        handleAdditionalImageChange={handleAdditionalImageChange}
        handleSaveAdditionalImage={handleSaveAdditionalImage}
        savingAdditionalImageSlot={savingAdditionalImageSlot}
        isLoadingPayments={isLoadingPayments}
        loanPayments={loanPayments}
        paymentSummary={paymentSummary}
        markingPaymentId={markingPaymentId}
        handleMarkPaymentReceived={handleMarkPaymentReceived}
        isExportingApplication={isExportingApplication}
        handleDownloadApplicationRecord={handleDownloadApplicationRecord}
        handleReviewDecision={handleReviewDecision}
      />
      <IssueReviewModal
        reviewIssue={reviewIssue}
        closeIssueModal={closeIssueModal}
        isUpdatingIssue={isUpdatingIssue}
        issueUpdateForm={issueUpdateForm}
        setIssueUpdateForm={setIssueUpdateForm}
        handleIssueUpdate={handleIssueUpdate}
      />
      <SuggestionReviewModal
        reviewSuggestion={reviewSuggestion}
        closeSuggestionModal={closeSuggestionModal}
        isUpdatingSuggestion={isUpdatingSuggestion}
        suggestionUpdateForm={suggestionUpdateForm}
        setSuggestionUpdateForm={setSuggestionUpdateForm}
        handleSuggestionUpdate={handleSuggestionUpdate}
      />
      <UserReviewModal
        reviewUser={reviewUser}
        userReview={userReview}
        isLoadingUserReview={isLoadingUserReview}
        closeUserReviewModal={closeUserReviewModal}
        isUpdatingUser={isUpdatingUser}
        handleUserStatusChange={handleUserStatusChange}
      />
    </>
  );

  return (
    <AdminLayout
      navItems={navItems}
      activeNav={activeNav}
      setActiveNav={setActiveNav}
      setPage={setPage}
      setSearch={setSearch}
      search={search}
      searchPlaceholder={ADMIN_SEARCH_PLACEHOLDERS[activeNav]}
      headerFilters={headerFilters}
      title={ADMIN_SECTION_TITLES[activeNav]}
      sidebarOpen={sidebarOpen}
      closeSidebar={closeSidebar}
      toggleSidebar={toggleSidebar}
      adminName={adminName}
      adminRoleLabel={adminRoleLabel}
      handleLogout={handleLogout}
      modals={modals}
    >
      {message && (
        <p className={`admin-message${messageType === 'error' ? ' admin-message--error' : ' admin-message--success'}`}>
          {message}
        </p>
      )}

      {activeNav === 'stats' && (
        <StatsSection activityStats={activityStats} isLoading={isLoading} />
      )}

      {activeNav === 'profit' && (
        <ProfitSection
          profitSummary={profitSummary}
          profitMonth={profitMonth}
          setProfitMonth={setProfitMonth}
          isLoading={isLoading}
        />
      )}

      {activeNav === 'reviews' && (
        <ReviewsSection
          isLoading={isLoading}
          applications={applications}
          pagination={pagination}
          page={page}
          setPage={setPage}
          canManageAdmins={canManageAdmins}
          lendingPool={lendingPool}
          lendingPoolInput={lendingPoolInput}
          setLendingPoolInput={setLendingPoolInput}
          isSavingLendingPool={isSavingLendingPool}
          handleUpdateLendingPool={handleUpdateLendingPool}
          loanFees={loanFees}
          namfisaFeeInput={namfisaFeeInput}
          setNamfisaFeeInput={setNamfisaFeeInput}
          isSavingLoanFees={isSavingLoanFees}
          handleUpdateLoanFees={handleUpdateLoanFees}
          isExportingAll={isExportingAll}
          handleDownloadAllApplications={handleDownloadAllApplications}
          exportingUserId={exportingUserId}
          handleDownloadUserApplications={handleDownloadUserApplications}
          openReviewModal={openReviewModal}
          showLoanForm={showLoanForm}
          loanForm={loanForm}
          loanClients={loanClients}
          isLoadingLoanClients={isLoadingLoanClients}
          isCreatingLoan={isCreatingLoan}
          loanDocuments={loanDocuments}
          loanDocumentFields={LOAN_DOCUMENT_FIELDS}
          handleToggleLoanForm={handleToggleLoanForm}
          handleLoanFormChange={handleLoanFormChange}
          handleLoanClientChange={handleLoanClientChange}
          handleLoanDocumentChange={handleLoanDocumentChange}
          handleCreateLoan={handleCreateLoan}
        />
      )}

      {activeNav === 'issues' && (
        <IssuesSection
          isLoading={isLoading}
          issues={issues}
          pagination={pagination}
          page={page}
          setPage={setPage}
          openIssueModal={openIssueModal}
        />
      )}

      {activeNav === 'suggestions' && (
        <SuggestionsSection
          isLoading={isLoading}
          suggestions={suggestions}
          pagination={pagination}
          page={page}
          setPage={setPage}
          openSuggestionModal={openSuggestionModal}
        />
      )}

      {activeNav === 'users' && (
        <UsersSection
          isLoading={isLoading}
          users={users}
          pagination={pagination}
          page={page}
          setPage={setPage}
          openUserReview={openUserReview}
          isExportingUsers={isExportingUsers}
          handleDownloadAllUsers={handleDownloadAllUsers}
        />
      )}

      {activeNav === 'loanAccess' && (
        <ApplicantAccessSection
          isLoading={isLoading}
          users={users}
          pagination={pagination}
          page={page}
          setPage={setPage}
          updatingLoanBlockUserId={updatingLoanBlockUserId}
          handleToggleUserLoanBlock={handleToggleUserLoanBlock}
          isExportingUsers={isExportingUsers}
          handleDownloadAllUsers={handleDownloadAllUsers}
          showClientForm={showClientForm}
          clientForm={clientForm}
          isCreatingClient={isCreatingClient}
          handleToggleClientForm={handleToggleClientForm}
          handleClientFormChange={handleClientFormChange}
          handleCreateClient={handleCreateClient}
        />
      )}

      {activeNav === 'admins' && canManageAdmins && (
        <AdminsSection
          isLoading={isLoading}
          adminStats={adminStats}
          admins={admins}
          currentUser={currentUser}
          adminForm={adminForm}
          showAdminForm={showAdminForm}
          editingAdminId={editingAdminId}
          isSavingAdmin={isSavingAdmin}
          handleToggleAdminForm={handleToggleAdminForm}
          handleAdminFormChange={handleAdminFormChange}
          handleSaveAdmin={handleSaveAdmin}
          handleEditAdmin={handleEditAdmin}
          handleDeleteAdmin={handleDeleteAdmin}
          maintenanceMode={maintenanceMode}
          isSavingMaintenance={isSavingMaintenance}
          handleToggleMaintenance={handleToggleMaintenance}
        />

      )}

      {activeNav === 'settings' && (
        <SettingsSection
          adminName={adminName}
          adminRoleLabel={adminRoleLabel}
          currentUser={currentUser}
          profilePhone={profilePhone}
          setProfilePhone={setProfilePhone}
          isUpdatingPhone={isUpdatingPhone}
          handleUpdatePhone={handleUpdatePhone}
          passwordForm={passwordForm}
          handlePasswordFormChange={handlePasswordFormChange}
          isChangingPassword={isChangingPassword}
          handleChangePassword={handleChangePassword}
        />
      )}
    </AdminLayout>
  );
}

export default AdminDashboardPage;
