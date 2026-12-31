import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import * as dashboardApi from '../api/dashboard';
import { createSecureFileObjectUrl } from '../api/files';
import SecureMedia from '../components/SecureMedia';
import { isValidPhone, normalizePhone, PHONE_FORMAT_MESSAGE, PHONE_PLACEHOLDER } from '../api/auth';
import { NAMIBIAN_REGIONS, REGION_TOWNS } from '../content/regions';
import {
  clearAuth,
  getApiErrorMessage,
  getAuth,
  getDisplayName,
  saveAuth,
} from '../services/authStorage';
import logo from '../assets/instant path.png';
import DashboardCharts from '../components/DashboardCharts';
import 'sweetalert2/dist/sweetalert2.min.css';
import '../Dashboard.css';

const SWAL_CONFIRM = {
  confirmButtonColor: '#f58220',
  cancelButtonColor: '#6b7280',
};

const confirmAction = ({
  title,
  text,
  confirmButtonText = 'Yes, continue',
  icon = 'question',
  confirmButtonColor = SWAL_CONFIRM.confirmButtonColor,
}) =>
  Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    confirmButtonColor,
    cancelButtonColor: SWAL_CONFIRM.cancelButtonColor,
  });

const showSuccess = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'success',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });

const showError = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });

const showInfo = (title, text) =>
  Swal.fire({
    title,
    text,
    icon: 'info',
    confirmButtonColor: SWAL_CONFIRM.confirmButtonColor,
  });

const EMPTY_PROFILE_FORM = {
  firstName: '',
  lastName: '',
  phone: '',
  age: '',
  region: '',
  town: '',
};

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const DEFAULT_INTEREST_RATE = 0.3;
const DEFAULT_NAMFISA_FEE_RATE = 0.0103;

const DEFAULT_STATS = [
  { label: 'Pre-approved Limit', value: 'N$ 9,999', note: 'Tier 1 starting limit' },
  { label: 'Active Loan Balance', value: 'N$ 0.00', note: 'Currently outstanding' },
  { label: 'Next Payment', value: 'N$ 0.00', note: 'No payment due' },
  { label: 'Total Repaid', value: 'N$ 0.00', note: 'Lifetime repayments' },
  { label: 'Applications', value: '0', note: 'Submitted this year' },
  { label: 'Approval Rate', value: '100%', note: 'Last 12 months' },
];

const ISSUE_TYPES = [
  'Login Problem',
  'Payment Issue',
  'Application Error',
  'Account Access',
  'Document Upload',
  'Loan Calculator',
  'Other',
];

const APPLY_STEPS = ['Details', 'Docs', 'Review'];

const APPLY_DOCUMENT_FIELDS = [
  { key: 'certifiedId', label: 'Certified ID', description: 'Certified copy (PDF)', icon: '🪪' },
  { key: 'bankStatement', label: 'Bank Statement', description: 'Last 3 months (PDF)', icon: '🏦' },
  { key: 'payslip', label: 'Latest Payslip', description: 'Proof of income (PDF)', icon: '📄' },
];

const PAYOUT_METHODS = [
  { value: 'account_transfer', label: 'Account Transfer' },
  { value: 'eft', label: 'EFT' },
];

const EMPTY_APPLY_DOCUMENTS = {
  certifiedId: null,
  bankStatement: null,
  payslip: null,
};

const formatFileSize = (bytes) => {
  if (!bytes) {
    return '';
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const revokePreviewUrl = (previewUrl) => {
  if (previewUrl && previewUrl.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl);
  }
};

const loadExistingApplyDocument = async (existing, fallbackLabel) => {
  const assetPath = existing?.path || existing?.data || '';

  if (!assetPath) {
    return null;
  }

  try {
    const previewUrl = await createSecureFileObjectUrl(assetPath);
    const response = await fetch(previewUrl);
    const blob = await response.blob();

    return {
      name: existing.name || fallbackLabel,
      size: blob.size,
      previewUrl,
      file: null,
      existing: true,
    };
  } catch {
    return null;
  }
};

const MAX_UPLOAD_FILE_MB = 5;

const isPdfFile = (file) =>
  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

const formatCurrency = (value, digits = 2) =>
  `N$ ${Number(value || 0).toLocaleString('en-NA', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

const formatNominationDate = (value) =>
  new Date(value).toLocaleDateString('en-NA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

function getApplicationStatusClass(displayStatus) {
  if (displayStatus === 'Approved') {
    return 'application-status application-status--approved';
  }

  if (displayStatus === 'Completed') {
    return 'application-status application-status--completed';
  }

  if (displayStatus === 'Rejected') {
    return 'application-status application-status--rejected';
  }

  if (
    displayStatus === 'Submitted (pending review)'
    || displayStatus === 'Pending'
  ) {
    return 'application-status application-status--pending';
  }

  return 'application-status application-status--pending';
}

function renderLoanSchedule(application) {
  if (application.deductionDates?.length > 0) {
    return (
      <div className="repayment-schedule-cards">
        {application.deductionDates.map((deductionDate) => (
          <article
            key={deductionDate.installmentNumber}
            className={`repayment-schedule-card${
              deductionDate.isCollected
                ? ' repayment-schedule-card--collected'
                : ' repayment-schedule-card--pending'
            }`}
          >
            <span className="repayment-schedule-card__label">
              Month {deductionDate.installmentNumber}
            </span>
            <strong className="repayment-schedule-card__date">
              {deductionDate.dueDateFormatted}
            </strong>
            <span className="repayment-schedule-card__status">
              {deductionDate.isCollected
                ? `Collected${deductionDate.paidAtFormatted ? ` ${deductionDate.paidAtFormatted}` : ''}`
                : 'Pending collection'}
            </span>
          </article>
        ))}
      </div>
    );
  }

  if (application.displayStatus === 'Submitted (pending review)') {
    return (
      <div className="repayment-schedule-cards">
        <article className="repayment-schedule-card repayment-schedule-card--info">
          <p className="loan-details-note">
            Deduction dates will be shared once your application is approved.
          </p>
        </article>
      </div>
    );
  }

  if (application.displayStatus === 'Rejected' && application.decisionReason) {
    return (
      <div className="repayment-schedule-cards">
        <article className="repayment-schedule-card repayment-schedule-card--rejected">
          <p className="application-decision-reason">{application.decisionReason}</p>
        </article>
      </div>
    );
  }

  return (
    <div className="repayment-schedule-cards">
      <article className="repayment-schedule-card repayment-schedule-card--info">
        <p className="loan-details-note">No repayment schedule available yet.</p>
      </article>
    </div>
  );
}

function DashboardPage({ userName = 'User' }) {
  const navigate = useNavigate();
  const auth = getAuth();
  const token = auth?.token;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [displayName, setDisplayName] = useState(userName);
  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE_FORM);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [changePasswordEnabled, setChangePasswordEnabled] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [loanAmount, setLoanAmount] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('');
  const [editingApplicationId, setEditingApplicationId] = useState(null);
  const [isDeletingApplicationId, setIsDeletingApplicationId] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [nominationQuota, setNominationQuota] = useState({
    yearLimit: 2,
    yearCount: 0,
    remaining: 2,
    year: new Date().getFullYear(),
  });
  const [showNominateForm, setShowNominateForm] = useState(false);
  const [editingNominationId, setEditingNominationId] = useState(null);
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRegion, setNomineeRegion] = useState('');
  const [nomineeTown, setNomineeTown] = useState('');
  const [nomineeContactPerson, setNomineeContactPerson] = useState('');
  const [nomineeContactPhone, setNomineeContactPhone] = useState('');
  const [nomineeReason, setNomineeReason] = useState('');
  const [communityMessage, setCommunityMessage] = useState('');
  const [issues, setIssues] = useState([]);
  const [issueType, setIssueType] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueImageFile, setIssueImageFile] = useState(null);
  const [issueImagePreview, setIssueImagePreview] = useState('');
  const [issueImageName, setIssueImageName] = useState('');
  const [issueMessage, setIssueMessage] = useState('');
  const [suggestionText, setSuggestionText] = useState('');
  const [suggestionMessage, setSuggestionMessage] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSubmittingSuggestion, setIsSubmittingSuggestion] = useState(false);
  const [applyMessage, setApplyMessage] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applications, setApplications] = useState([]);
  const [dashboardError, setDashboardError] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyStep, setApplyStep] = useState(1);
  const [applyDocuments, setApplyDocuments] = useState(EMPTY_APPLY_DOCUMENTS);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isSubmittingApply, setIsSubmittingApply] = useState(false);
  const [isLoadingEditDocuments, setIsLoadingEditDocuments] = useState(false);
  const [isSubmittingNomination, setIsSubmittingNomination] = useState(false);
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);

  const firstName = displayName.split(' ')[0];
  const profileTowns = profileForm.region ? REGION_TOWNS[profileForm.region] || [] : [];
  const nomineeTowns = nomineeRegion ? REGION_TOWNS[nomineeRegion] || [] : [];
  const principal = Number(loanAmount) || 0;
  const salaryValue = Number(monthlySalary) || 0;
  const months = principal >= 20000 ? 3 : principal >= 10000 ? 2 : 1;

  const interestRate = dashboardData?.interestRate ?? DEFAULT_INTEREST_RATE;
  const namfisaFeeRate = dashboardData?.namfisaFeeRate ?? DEFAULT_NAMFISA_FEE_RATE;
  const interestPercent = dashboardData?.interestPercent
    ?? Math.round(interestRate * 100);
  const namfisaFeePercent = dashboardData?.namfisaFeePercent
    ?? Math.round(namfisaFeeRate * 10000) / 100;

  const summary = useMemo(() => {
    const interest = principal * interestRate;
    const namfisaFee = principal * namfisaFeeRate;
    const totalRepayable = principal + interest + namfisaFee;
    const monthly = months > 0 ? totalRepayable / months : 0;

    return { interest, namfisaFee, totalRepayable, monthly };
  }, [principal, months, interestRate, namfisaFeeRate]);

  const stats = dashboardData?.stats || DEFAULT_STATS;
  const preApprovedLimit = dashboardData?.preApprovedLimit || 9999;
  const tierOrPoolMax = dashboardData?.effectiveMaxLoanAmount ?? preApprovedLimit;
  const isPoolLimited = Boolean(dashboardData?.isPoolLimited);
  const limitNote = dashboardData?.limitNote || 'Available to borrow today';
  const applicantTierLabel = dashboardData?.applicantTierLabel || 'Tier 1';
  const paidRepaymentCount = dashboardData?.paidRepaymentCount || 0;
  const salaryLoanRatio = Number(dashboardData?.salaryLoanRatio) || 0.5;
  const salaryLoanPercent = Number(dashboardData?.salaryLoanPercent) || Math.round(salaryLoanRatio * 100);
  const maxLoanFromSalary =
    salaryValue > 0 ? Math.round(salaryValue * salaryLoanRatio * 100) / 100 : null;
  const maxLoanAmount =
    maxLoanFromSalary != null
      ? Math.min(tierOrPoolMax, maxLoanFromSalary)
      : tierOrPoolMax;
  const isSalaryLimited =
    maxLoanFromSalary != null && maxLoanFromSalary < tierOrPoolMax;
  const exceedsEligibleMax = principal > 0 && principal > maxLoanAmount;
  const canApplyForLoan = Boolean(dashboardData?.canApplyForLoan);
  const applyBlockMessage = dashboardData?.applyBlockMessage || '';
  const currentApplication = dashboardData?.currentApplication || applications[0] || null;

  const loadDashboardData = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoadingDashboard(true);
    setDashboardError('');

    try {
      const [dashboardRes, nominationsRes, issuesRes, applicationsRes, suggestionsRes] =
        await Promise.all([
          dashboardApi.getDashboard(token),
          dashboardApi.getNominations(token),
          dashboardApi.getIssues(token),
          dashboardApi.getApplications(token),
          dashboardApi.getSuggestions(token),
        ]);

      setDashboardData(dashboardRes.data);
      setNominees(nominationsRes.data?.nominations || []);
      setNominationQuota({
        yearLimit: nominationsRes.data?.yearLimit ?? 2,
        yearCount: nominationsRes.data?.yearCount ?? 0,
        remaining: nominationsRes.data?.remaining ?? 2,
        year: nominationsRes.data?.year ?? new Date().getFullYear(),
      });
      setIssues(issuesRes.data);
      setApplications(applicationsRes.data || []);
      setSuggestions(suggestionsRes.data || []);
    } catch (error) {
      if (error.status === 401) {
        clearAuth();
        navigate('/login', { replace: true });
      } else {
        setDashboardError(getApiErrorMessage(error, 'Unable to load your loan details.'));
      }
    } finally {
      setIsLoadingDashboard(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const resetApplyDocuments = useCallback(() => {
    setApplyDocuments((current) => {
      Object.values(current).forEach((doc) => {
        revokePreviewUrl(doc?.previewUrl);
      });

      return { ...EMPTY_APPLY_DOCUMENTS };
    });
  }, []);

  const resetApplyForm = useCallback(() => {
    setLoanAmount('');
    setMonthlySalary('');
    setPayoutMethod('');
    setEditingApplicationId(null);
    setApplyError('');
    setApplyStep(1);
    resetApplyDocuments();
  }, [resetApplyDocuments]);

  const openApplyModal = useCallback(() => {
    if (!canApplyForLoan) {
      setApplyError(applyBlockMessage || 'You cannot submit another loan application right now.');
      return;
    }

    resetApplyForm();
    setShowApplyModal(true);
  }, [canApplyForLoan, applyBlockMessage, resetApplyForm]);

  const openEditApplicationModal = useCallback(async (application) => {
    if (!application?.canUpdate) {
      setApplyError('Only pending applications can be updated.');
      return;
    }

    resetApplyDocuments();
    setEditingApplicationId(application.id);
    setLoanAmount(String(application.loanAmount || ''));
    setMonthlySalary('');
    setPayoutMethod(application.payoutMethod || '');
    setApplyStep(1);
    setApplyError('');
    setApplyMessage('');
    setShowApplyModal(true);
    setIsLoadingEditDocuments(true);

    try {
      const nextDocuments = { ...EMPTY_APPLY_DOCUMENTS };

      await Promise.all(
        APPLY_DOCUMENT_FIELDS.map(async (field) => {
          const existing = application.documents?.[field.key];

          if (!existing?.path && !existing?.data && !existing?.name) {
            return;
          }

          nextDocuments[field.key] = await loadExistingApplyDocument(existing, field.label);
        })
      );

      setApplyDocuments(nextDocuments);
    } catch (error) {
      setApplyError(getApiErrorMessage(error, 'Unable to load the uploaded documents for editing.'));
    } finally {
      setIsLoadingEditDocuments(false);
    }
  }, [resetApplyDocuments]);

  const closeApplyModal = useCallback(() => {
    if (isSubmittingApply || isLoadingEditDocuments) {
      return;
    }

    setShowApplyModal(false);
    resetApplyForm();
  }, [isSubmittingApply, isLoadingEditDocuments, resetApplyForm]);

  const applyFormBusy = isSubmittingApply || isLoadingEditDocuments;

  useEffect(() => {
    if (!showApplyModal) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeApplyModal();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showApplyModal, closeApplyModal]);

  const validateApplyStep1 = () => {
    if (!salaryValue || salaryValue <= 0) {
      setApplyError('Please enter your monthly salary.');
      return false;
    }

    if (!principal || principal < 500 || principal > maxLoanAmount) {
      setApplyError(
        isSalaryLimited
          ? `Application declined: your max loan is ${formatCurrency(maxLoanAmount)} (lower of your tier limit and ${salaryLoanPercent}% of salary).`
          : isPoolLimited
            ? `Loan amount must be between N$500 and ${formatCurrency(maxLoanAmount, 0)} based on the current lending pool.`
            : `Loan amount must be between N$500 and ${formatCurrency(maxLoanAmount, 0)} for your current tier.`
      );
      return false;
    }

    if (!payoutMethod) {
      setApplyError('Please choose how you want to receive your funds.');
      return false;
    }

    setApplyError('');
    return true;
  };

  const validateApplyStep2 = () => {
    const requiredKeys = ['certifiedId', 'bankStatement', 'payslip'];

    const missingLabels = APPLY_DOCUMENT_FIELDS.filter(
      (field) => requiredKeys.includes(field.key) && !applyDocuments[field.key]
    ).map((field) => field.label);

    if (missingLabels.length > 0) {
      setApplyError(`Please upload: ${missingLabels.join(', ')}.`);
      return false;
    }

    setApplyError('');
    return true;
  };

  const handleApplyDocChange = (docKey, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!isPdfFile(file)) {
      setApplyError('Only PDF documents are allowed.');
      return;
    }

    if (file.size > MAX_UPLOAD_FILE_MB * 1024 * 1024) {
      setApplyError(`Each document must be ${MAX_UPLOAD_FILE_MB}MB or smaller.`);
      return;
    }

    setApplyError('');

    setApplyDocuments((current) => {
      revokePreviewUrl(current[docKey]?.previewUrl);

      return {
        ...current,
        [docKey]: {
          name: file.name,
          size: file.size,
          previewUrl: URL.createObjectURL(file),
          file,
        },
      };
    });
  };

  const removeApplyDoc = (docKey, event) => {
    event.preventDefault();
    event.stopPropagation();

    setApplyDocuments((current) => {
      revokePreviewUrl(current[docKey]?.previewUrl);

      return {
        ...current,
        [docKey]: null,
      };
    });
  };

  const handleApplyNext = () => {
    if (applyStep === 1 && !validateApplyStep1()) {
      return;
    }

    if (applyStep === 2 && !validateApplyStep2()) {
      return;
    }

    setApplyError('');
    setApplyStep((current) => Math.min(APPLY_STEPS.length, current + 1));
  };

  const handleApplyBack = () => {
    setApplyError('');
    setApplyStep((current) => Math.max(1, current - 1));
  };

  const buildApplyFormData = (status) => {
    const formData = new FormData();
    formData.append('loanAmount', String(principal));
    formData.append('monthlySalary', String(salaryValue));
    formData.append('repaymentTermMonths', String(months));
    formData.append('payoutMethod', payoutMethod);
    formData.append('status', status);

    APPLY_DOCUMENT_FIELDS.forEach((field) => {
      const doc = applyDocuments[field.key];

      if (doc?.file) {
        formData.append(field.key, doc.file, doc.name);
      }
    });

    return formData;
  };

  const handleDeleteApplication = async (application) => {
    if (!application?.canDelete) {
      await showError('Cannot delete', 'Only pending applications can be deleted.');
      return;
    }

    const confirmation = await confirmAction({
      title: 'Delete loan application?',
      text: `Delete your pending application for ${application.loanAmountFormatted}? You can submit a new one afterwards.`,
      confirmButtonText: 'Yes, delete',
      icon: 'warning',
      confirmButtonColor: '#c0392b',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsDeletingApplicationId(application.id);
    setApplyError('');
    setApplyMessage('');

    try {
      await dashboardApi.deleteApplication(token, application.id);
      await loadDashboardData();
      await showSuccess('Application deleted', 'Your pending loan application has been deleted.');
    } catch (error) {
      await showError(
        'Could not delete',
        getApiErrorMessage(error, 'Unable to delete this application.')
      );
    } finally {
      setIsDeletingApplicationId(null);
    }
  };

  const handleApply = async (event, status = 'submitted') => {
    event.preventDefault();
    setApplyError('');
    setApplyMessage('');

    if (!validateApplyStep1()) {
      setApplyStep(1);
      return;
    }

    if (!validateApplyStep2()) {
      setApplyStep(2);
      return;
    }

    const isUpdate = Boolean(editingApplicationId);
    const isDraft = !isUpdate && status === 'draft';

    const confirmation = await confirmAction(
      isUpdate
        ? {
            title: 'Update loan application?',
            text: `Save changes to your pending application for ${formatCurrency(principal)} over ${months} month${months === 1 ? '' : 's'}?`,
            confirmButtonText: 'Yes, update',
          }
        : isDraft
          ? {
              title: 'Save draft?',
              text: `Save a draft application for ${formatCurrency(principal)}? You can submit it later.`,
              confirmButtonText: 'Yes, save draft',
            }
          : {
              title: 'Submit loan application?',
              text: `Submit an application for ${formatCurrency(principal)} over ${months} month${months === 1 ? '' : 's'}?`,
              confirmButtonText: 'Yes, submit',
            }
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSubmittingApply(true);

    try {
      if (isUpdate) {
        const response = await dashboardApi.updateApplication(
          token,
          editingApplicationId,
          buildApplyFormData('submitted')
        );

        if (response.updated === false) {
          await showInfo(
            'No changes made',
            response.message ||
              'No changes were made. Update the amount, payout method, or documents before saving.'
          );
          return;
        }

        resetApplyForm();
        setShowApplyModal(false);
        await loadDashboardData();
        await showSuccess(
          'Application updated',
          response.message || 'Your loan application has been updated successfully.'
        );
      } else {
        await dashboardApi.applyForLoan(token, buildApplyFormData(status));
        resetApplyForm();
        setShowApplyModal(false);
        await loadDashboardData();
        await showSuccess(
          isDraft ? 'Draft saved' : 'Application submitted',
          isDraft
            ? 'Your application draft has been saved.'
            : 'Your loan application has been submitted successfully.'
        );
      }
    } catch (error) {
      await showError(
        isUpdate ? 'Could not update' : isDraft ? 'Could not save draft' : 'Could not submit',
        getApiErrorMessage(error, 'Unable to submit your application.')
      );
    } finally {
      setIsSubmittingApply(false);
    }
  };

  const resetNominationForm = () => {
    setEditingNominationId(null);
    setNomineeName('');
    setNomineeRegion('');
    setNomineeTown('');
    setNomineeContactPerson('');
    setNomineeContactPhone('');
    setNomineeReason('');
    setShowNominateForm(false);
  };

  const openNewNominationForm = () => {
    if (nominationQuota.remaining <= 0) {
      setCommunityMessage(
        `You have used both of your ${nominationQuota.yearLimit} nominations for ${nominationQuota.year}. You can update an existing nomination instead.`
      );
      return;
    }

    setEditingNominationId(null);
    setNomineeName('');
    setNomineeRegion('');
    setNomineeTown('');
    setNomineeContactPerson('');
    setNomineeContactPhone('');
    setNomineeReason('');
    setShowNominateForm(true);
    setCommunityMessage('');
  };

  const openEditNominationForm = (nominee) => {
    const nominationYear = new Date(nominee.nominatedAt).getFullYear();

    if (nominationYear !== nominationQuota.year) {
      setCommunityMessage('You can only update nominations from the current year.');
      return;
    }

    setEditingNominationId(nominee.id);
    setNomineeName(nominee.name || '');
    setNomineeRegion(nominee.region || '');
    setNomineeTown(nominee.town || '');
    setNomineeContactPerson(nominee.contactPerson || '');
    setNomineeContactPhone(nominee.contactPersonPhone || '');
    setNomineeReason(nominee.reason || '');
    setShowNominateForm(true);
    setCommunityMessage('');
  };

  const handleNominate = async (event) => {
    event.preventDefault();

    if (
      !nomineeName.trim() ||
      !nomineeRegion.trim() ||
      !nomineeTown.trim() ||
      !nomineeContactPerson.trim() ||
      !nomineeContactPhone.trim() ||
      !nomineeReason.trim()
    ) {
      setCommunityMessage('Please complete all nomination fields.');
      return;
    }

    if (!isValidPhone(nomineeContactPhone)) {
      setCommunityMessage(PHONE_FORMAT_MESSAGE);
      return;
    }

    const isUpdate = Boolean(editingNominationId);
    const confirmation = await confirmAction(
      isUpdate
        ? {
            title: 'Update nomination?',
            text: `Save changes to the nomination for ${nomineeName.trim()}?`,
            confirmButtonText: 'Yes, update',
          }
        : {
            title: 'Submit nomination?',
            text: `Nominate ${nomineeName.trim()} for Instant Path Helping Hand?`,
            confirmButtonText: 'Yes, submit',
          }
    );

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSubmittingNomination(true);
    setCommunityMessage('');

    const payload = {
      nomineeName: nomineeName.trim(),
      nomineeRegion: nomineeRegion.trim(),
      nomineeTown: nomineeTown.trim(),
      contactPerson: nomineeContactPerson.trim(),
      contactPersonPhone: nomineeContactPhone.trim(),
      reason: nomineeReason.trim(),
    };

    try {
      if (isUpdate) {
        const response = await dashboardApi.updateNomination(token, editingNominationId, payload);
        setNominees((current) =>
          current.map((item) => (item.id === editingNominationId ? response.data : item))
        );
        resetNominationForm();
        await showSuccess('Nomination updated', `${response.data.name} has been updated.`);
      } else {
        const response = await dashboardApi.submitNomination(token, payload);
        setNominees((current) => [response.data, ...current]);
        setNominationQuota((current) => {
          const yearCount = current.yearCount + 1;
          return {
            ...current,
            yearCount,
            remaining: Math.max(0, current.yearLimit - yearCount),
          };
        });
        resetNominationForm();
        await showSuccess(
          'Nomination submitted',
          `${response.data.name} has been added to your nominations.`
        );
      }
    } catch (error) {
      await showError(
        isUpdate ? 'Could not update nomination' : 'Could not submit nomination',
        getApiErrorMessage(
          error,
          isUpdate ? 'Unable to update nomination.' : 'Unable to submit nomination.'
        )
      );
    } finally {
      setIsSubmittingNomination(false);
    }
  };

  const handleIssueImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setIssueImageFile(null);
      setIssueImagePreview('');
      setIssueImageName('');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setIssueMessage('Please upload an image file only.');
      event.target.value = '';
      return;
    }

    setIssueImageFile(file);
    setIssueImageName(file.name);
    setIssueImagePreview(URL.createObjectURL(file));
    setIssueMessage('');
  };

  const clearIssueImage = () => {
    if (issueImagePreview) {
      URL.revokeObjectURL(issueImagePreview);
    }

    setIssueImageFile(null);
    setIssueImagePreview('');
    setIssueImageName('');
  };

  const handleIssueSubmit = async (event) => {
    event.preventDefault();

    if (!issueType) {
      setIssueMessage('Please select an issue type.');
      return;
    }

    if (!issueDescription.trim()) {
      setIssueMessage('Please describe the issue.');
      return;
    }

    const confirmation = await confirmAction({
      title: 'Submit issue?',
      text: 'Send this issue report to the support team?',
      confirmButtonText: 'Yes, submit',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSubmittingIssue(true);
    setIssueMessage('');

    try {
      const formData = new FormData();
      formData.append('issueType', issueType);
      formData.append('description', issueDescription.trim());

      if (issueImageFile) {
        formData.append('image', issueImageFile);
      }

      const response = await dashboardApi.submitIssue(token, formData);

      setIssues((current) => [response.data, ...current]);
      setIssueType('');
      setIssueDescription('');
      clearIssueImage();
      await showSuccess(
        'Issue submitted',
        'Your issue has been submitted. Our support team will review it shortly.'
      );
    } catch (error) {
      await showError(
        'Could not submit issue',
        getApiErrorMessage(error, 'Unable to submit your issue.')
      );
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  const loadProfile = useCallback(async () => {
    if (!token) {
      return;
    }

    setIsLoadingProfile(true);
    setProfileError('');

    try {
      const response = await dashboardApi.getProfile(token);
      const profile = response.data;

      setProfileForm({
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        phone: profile.phone || '',
        age: profile.age ? String(profile.age) : '',
        region: profile.region || '',
        town: profile.town || '',
      });
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setChangePasswordEnabled(false);
      setDisplayName(getDisplayName(profile));
    } catch (error) {
      if (error.status === 401) {
        clearAuth();
        navigate('/login', { replace: true });
        return;
      }

      setProfileError(getApiErrorMessage(error, 'Unable to load your profile.'));
    } finally {
      setIsLoadingProfile(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    if (activeTab === 'profile') {
      loadProfile();
    }
  }, [activeTab, loadProfile]);

  const handleProfileFieldChange = (field, value) => {
    setProfileForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'region' ? { town: '' } : {}),
    }));
    setProfileError('');
    setProfileMessage('');
  };

  const handlePasswordFieldChange = (field, value) => {
    setPasswordForm((current) => ({
      ...current,
      [field]: value,
    }));
    setProfileError('');
    setProfileMessage('');
  };

  const handleChangePasswordToggle = (enabled) => {
    setChangePasswordEnabled(enabled);
    setPasswordForm(EMPTY_PASSWORD_FORM);
    setProfileError('');
    setProfileMessage('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();

    if (!profileForm.firstName.trim() || !profileForm.lastName.trim()) {
      setProfileError('First name and last name are required.');
      return;
    }

    if (!profileForm.phone.trim()) {
      setProfileError('Phone number is required.');
      return;
    }

    if (!isValidPhone(profileForm.phone)) {
      setProfileError(PHONE_FORMAT_MESSAGE);
      return;
    }

    if (Number(profileForm.age) < 18) {
      setProfileError('You must be at least 18 years old.');
      return;
    }

    if (!profileForm.region || !profileForm.town) {
      setProfileError('Please select your region and town.');
      return;
    }

    if (changePasswordEnabled) {
      if (!passwordForm.currentPassword) {
        setProfileError('Current password is required.');
        return;
      }

      if (passwordForm.newPassword.length < 8) {
        setProfileError('New password must be at least 8 characters.');
        return;
      }

      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        setProfileError('New passwords do not match.');
        return;
      }
    }

    const confirmation = await confirmAction({
      title: changePasswordEnabled ? 'Update profile and password?' : 'Update profile?',
      text: changePasswordEnabled
        ? 'Save your profile details and change your password?'
        : 'Save your updated profile details?',
      confirmButtonText: 'Yes, update',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSavingProfile(true);
    setProfileError('');
    setProfileMessage('');

    try {
      const response = await dashboardApi.updateProfile(token, {
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        phone: normalizePhone(profileForm.phone),
        age: Number(profileForm.age),
        region: profileForm.region,
        town: profileForm.town,
      });

      if (changePasswordEnabled) {
        await dashboardApi.changePassword(token, {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
          confirmPassword: passwordForm.confirmPassword,
        });
      }

      const currentAuth = getAuth();
      saveAuth(currentAuth.token, response.data, currentAuth.refreshToken);
      setDisplayName(getDisplayName(response.data));
      setProfileForm((current) => ({
        ...current,
        phone: response.data.phone || '',
      }));
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setChangePasswordEnabled(false);
      await showSuccess(
        'Profile updated',
        changePasswordEnabled
          ? 'Your details and password have been updated.'
          : 'Your details have been updated.'
      );
    } catch (error) {
      await showError(
        'Could not update profile',
        getApiErrorMessage(error, 'Unable to update your profile.')
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSuggestionSubmit = async (event) => {
    event.preventDefault();

    if (suggestionText.trim().length < 10) {
      setSuggestionMessage('Please enter a suggestion with at least 10 characters.');
      return;
    }

    const confirmation = await confirmAction({
      title: 'Send suggestion?',
      text: 'Submit this suggestion to the admin team?',
      confirmButtonText: 'Yes, send',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsSubmittingSuggestion(true);
    setSuggestionMessage('');

    try {
      const response = await dashboardApi.submitSuggestion(token, {
        suggestion: suggestionText.trim(),
      });

      setSuggestions((current) => [response.data, ...current]);
      setSuggestionText('');
      await showSuccess(
        'Suggestion sent',
        'Thanks! Your suggestion was sent to the admin team for review.'
      );
    } catch (error) {
      await showError(
        'Could not send suggestion',
        getApiErrorMessage(error, 'Unable to submit your suggestion.')
      );
    } finally {
      setIsSubmittingSuggestion(false);
    }
  };

  const handleLogout = async () => {
    const confirmation = await confirmAction({
      title: 'Log out?',
      text: 'You will need to sign in again to access your dashboard.',
      confirmButtonText: 'Yes, log out',
      icon: 'warning',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    clearAuth();
    navigate('/login', { replace: true });
  };

  const welcomeStatus = dashboardData?.currentStatus || 'No Active Loan';
  const creditUsed = dashboardData?.creditUsedPercent ?? 0;
  const lastApprovalText = dashboardData?.lastApprovalMinutes
    ? `Your last application was approved in ${dashboardData.lastApprovalMinutes} minutes.`
    : 'Submit your first loan application to get started.';

  const standardDocFields = APPLY_DOCUMENT_FIELDS;
  const reviewDocFields = APPLY_DOCUMENT_FIELDS;
  const uploadedApplyDocs = reviewDocFields.filter((field) => applyDocuments[field.key]);

  const renderApplyDocCard = (field) => {
    const uploadedDoc = applyDocuments[field.key];

    return (
      <article key={field.key} className="doc-card-wrap">
        <label className={`doc-card${uploadedDoc ? ' is-uploaded' : ''}`}>
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={applyFormBusy}
            onChange={(event) => handleApplyDocChange(field.key, event)}
          />
          <span className="doc-icon" aria-hidden="true">{field.icon}</span>
          {uploadedDoc ? (
            <>
              <strong className="doc-file-name">{uploadedDoc.name}</strong>
              <span>{formatFileSize(uploadedDoc.size)}</span>
            </>
          ) : (
            <>
              <strong>{field.label}</strong>
              <span>{field.description}</span>
            </>
          )}
        </label>

        {uploadedDoc && (
          <div className="doc-selected">
            <a
              href={uploadedDoc.previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="doc-selected-link"
            >
              View PDF
            </a>
            <button
              type="button"
              className="doc-remove"
              disabled={applyFormBusy}
              onClick={(event) => removeApplyDoc(field.key, event)}
            >
              Remove
            </button>
          </div>
        )}
      </article>
    );
  };

  const renderApplyDocPreview = (field) => {
    const uploadedDoc = applyDocuments[field.key];

    if (!uploadedDoc) {
      return null;
    }

    return (
      <article key={field.key} className="apply-doc-preview">
        <div className="apply-doc-preview-head">
          <div>
            <strong>{field.label}</strong>
            <span>{uploadedDoc.name}</span>
          </div>
          <a
            href={uploadedDoc.previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="doc-selected-link"
          >
            Open
          </a>
        </div>
        <iframe
          src={uploadedDoc.previewUrl}
          title={uploadedDoc.name}
          className="apply-doc-preview-frame"
        />
      </article>
    );
  };

  return (
    <div className="dashboard">
      <header className="dashboard-nav">
        <Link to="/dashboard" className="dashboard-brand">
          <img src={logo} alt="Instant Path" />
          <span>Instant Path</span>
        </Link>

        <nav className="dashboard-links" aria-label="Dashboard">
          <button
            type="button"
            className={activeTab === 'dashboard' ? 'is-active' : ''}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={activeTab === 'apply' ? 'is-active' : ''}
            onClick={() => setActiveTab('apply')}
          >
            Apply
          </button>
          <button
            type="button"
            className={activeTab === 'community' ? 'is-active' : ''}
            onClick={() => setActiveTab('community')}
          >
            Community
          </button>
          <button
            type="button"
            className={activeTab === 'report' ? 'is-active' : ''}
            onClick={() => setActiveTab('report')}
          >
            Report Issue
          </button>
          <button
            type="button"
            className={activeTab === 'profile' ? 'is-active' : ''}
            onClick={() => setActiveTab('profile')}
          >
            Profile
          </button>
        </nav>

        <div className="dashboard-user">
          <strong>{displayName}</strong>
        </div>
      </header>

      <main className="dashboard-main">
        {isLoadingDashboard && activeTab === 'dashboard' && (
          <p className="community-message">Loading your dashboard...</p>
        )}

        {activeTab === 'dashboard' && !isLoadingDashboard && (
          <>
            <section className="welcome-card welcome-card--full">
              <div className="welcome-copy">
                <h1>Welcome back, {firstName}.</h1>
                <p>
                  {lastApprovalText} You currently have a pre-approved limit of{' '}
                  <strong>{formatCurrency(preApprovedLimit, 0)}</strong>.
                </p>

                <div className="status-row">
                  <div
                    className={`status-pill${
                      welcomeStatus === 'Active Loan'
                        ? ' status-pill--success'
                        : welcomeStatus === 'Submitted (pending review)'
                          ? ' status-pill--pending'
                          : ''
                    }`}
                  >
                    <span>Current Status</span>
                    <strong>{welcomeStatus}</strong>
                  </div>
                  <div className="status-pill">
                    <span>Credit Used</span>
                    <strong>{creditUsed}% of limit</strong>
                  </div>
                  <div className="status-pill">
                    <span>Next Payment</span>
                    <strong>
                      {dashboardData?.nextPayment
                        ? `${formatCurrency(dashboardData.nextPayment)} due soon`
                        : 'None due'}
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            {currentApplication && (
              <section className="loan-details-card">
                <div className="section-head">
                  <h2>Loan Details</h2>
                  <p>Your latest application and repayment schedule.</p>
                </div>

                <div className="loan-details-grid">
                  <div className="loan-details-item">
                    <span>Status</span>
                    <strong>
                      <span className={getApplicationStatusClass(currentApplication.displayStatus)}>
                        {currentApplication.displayStatus}
                      </span>
                    </strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Loan Amount</span>
                    <strong>{currentApplication.loanAmountFormatted}</strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Purpose</span>
                    <strong>{currentApplication.loanPurpose}</strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Repayment Term</span>
                    <strong>
                      {currentApplication.repaymentTermMonths} month
                      {currentApplication.repaymentTermMonths === 1 ? '' : 's'}
                    </strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Total Repayable</span>
                    <strong>{currentApplication.totalRepayableFormatted}</strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Monthly Payment</span>
                    <strong>{currentApplication.monthlyPaymentFormatted}</strong>
                  </div>
                  <div className="loan-details-item">
                    <span>Submitted</span>
                    <strong>{formatNominationDate(currentApplication.createdAt)}</strong>
                  </div>
                </div>

                <div className="loan-details-schedule">
                  <h3>Repayment Schedule</h3>
                  {renderLoanSchedule(currentApplication)}
                </div>
              </section>
            )}

            <section className="stats-section">
              <div className="section-head">
                <h2>Your Statistics</h2>
                <p>A quick overview of your account activity and loan performance.</p>
              </div>

              <div className="stats-grid">
                {stats.map((item) => (
                  <article key={item.label} className="stat-card">
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <p>{item.note}</p>
                  </article>
                ))}
              </div>
            </section>

            <DashboardCharts token={token} />
          </>
        )}

        {activeTab === 'apply' && (
          <section className="applications-section">
            <div className="section-head applications-head">
              <div>
                <h2>Loan Applications</h2>
                <p>
                  View your submitted applications. Your current limit is{' '}
                  <strong>{formatCurrency(preApprovedLimit, 0)}</strong> ({limitNote.toLowerCase()}).
                  {isPoolLimited && (
                    <>
                      {' '}
                      Available to apply today: <strong>{formatCurrency(tierOrPoolMax, 0)}</strong>.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={openApplyModal}
                disabled={!canApplyForLoan}
                title={!canApplyForLoan ? applyBlockMessage : undefined}
              >
                Apply
              </button>
            </div>

            {!canApplyForLoan && applyBlockMessage && (
              <p className="auth-error">{applyBlockMessage}</p>
            )}

            {dashboardError && <p className="auth-error">{dashboardError}</p>}

            {applyError && activeTab === 'apply' && !showApplyModal && (
              <p className="auth-error">{applyError}</p>
            )}

            {applyMessage && <p className="community-message">{applyMessage}</p>}

            {isLoadingDashboard ? (
              <p className="community-message">Loading your applications...</p>
            ) : applications.length === 0 ? (
              <article className="nominee-empty">
                <p>You have not submitted any loan applications yet.</p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openApplyModal}
                  disabled={!canApplyForLoan}
                >
                  Start New Application
                </button>
              </article>
            ) : (
              <div className="applications-table-wrap">
                <table className="applications-table">
                  <thead>
                    <tr>
                      <th>Amount</th>
                      <th>Purpose</th>
                      <th>Term</th>
                      <th>Total Repayable</th>
                      <th>Monthly Payment</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Deduction & Collection</th>
                      <th>Reason</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((application) => (
                      <tr key={application.id}>
                        <td data-label="Amount">
                          <strong>{application.loanAmountFormatted}</strong>
                        </td>
                        <td data-label="Purpose">{application.loanPurpose}</td>
                        <td data-label="Term">
                          {application.repaymentTermMonths} month{application.repaymentTermMonths === 1 ? '' : 's'}
                        </td>
                        <td data-label="Total Repayable">{application.totalRepayableFormatted}</td>
                        <td data-label="Monthly Payment">{application.monthlyPaymentFormatted}</td>
                        <td data-label="Submitted">{formatNominationDate(application.createdAt)}</td>
                        <td data-label="Status">
                          <span className={getApplicationStatusClass(application.displayStatus)}>
                            {application.displayStatus}
                          </span>
                        </td>
                        <td data-label="Deduction & Collection" className="applications-table-cell--stack">
                          {renderLoanSchedule(application)}
                        </td>
                        <td data-label="Reason" className="applications-table-cell--stack">
                          {application.displayStatus === 'Rejected' && application.decisionReason ? (
                            <span className="application-decision-reason">{application.decisionReason}</span>
                          ) : application.displayStatus === 'Submitted (pending review)' ? (
                            <span className="loan-details-note">Awaiting review</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td data-label="Actions">
                          {application.canUpdate || application.canDelete ? (
                            <div className="application-actions-inline">
                              {application.canUpdate ? (
                                <button
                                  type="button"
                                  className="btn-nominee-edit"
                                  onClick={() => openEditApplicationModal(application)}
                                  disabled={isDeletingApplicationId === application.id}
                                >
                                  Update
                                </button>
                              ) : null}
                              {application.canDelete ? (
                                <button
                                  type="button"
                                  className="btn-application-delete"
                                  onClick={() => handleDeleteApplication(application)}
                                  disabled={isDeletingApplicationId === application.id}
                                >
                                  {isDeletingApplicationId === application.id
                                    ? 'Deleting...'
                                    : 'Delete'}
                                </button>
                              ) : null}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'community' && (
          <section className="community-section">
            <div className="section-head">
              <h2>Community</h2>
              <p>Nominate people in your community who need assistance through Instant Path Helping Hand.</p>
            </div>

            {communityMessage && (
              <p className="community-message">{communityMessage}</p>
            )}

            <article className="profit-card profit-card--full">
              <p className="profit-label">Instant Path Helping Hand</p>
              <h2>Nominate someone who needs assistance.</h2>
              <p className="profit-copy">
                At the end of each year, Instant Path donates 5% of profits to people in our
                users&apos; communities who need assistance. Each user can submit up to{' '}
                {nominationQuota.yearLimit} nominations per year and can update them anytime
                during the year.
              </p>
              <p className="profit-quota">
                {nominationQuota.year}: {nominationQuota.yearCount} of {nominationQuota.yearLimit}{' '}
                nominations used
                {nominationQuota.remaining > 0
                  ? ` · ${nominationQuota.remaining} remaining`
                  : ' · limit reached'}
              </p>

              <button
                className="btn-nominate"
                type="button"
                onClick={() => {
                  if (showNominateForm) {
                    resetNominationForm();
                    setCommunityMessage('');
                    return;
                  }

                  openNewNominationForm();
                }}
                disabled={!showNominateForm && nominationQuota.remaining <= 0}
              >
                {showNominateForm
                  ? 'Close Nomination Form'
                  : nominationQuota.remaining <= 0
                    ? 'Nomination Limit Reached'
                    : 'Nominate Now'}
              </button>
            </article>

            {showNominateForm && (
              <article className="nominate-card">
                <h3>{editingNominationId ? 'Update Nomination' : 'Submit a Nomination'}</h3>
                <p>
                  {editingNominationId
                    ? 'Update the details for this Helping Hand nomination.'
                    : 'Tell us who needs assistance and how we can reach them.'}
                </p>

                <form className="nominate-form" onSubmit={handleNominate}>
                  <label>
                    Name
                    <input
                      type="text"
                      placeholder="e.g. Maria N."
                      value={nomineeName}
                      onChange={(event) => setNomineeName(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <label>
                    Region
                    <select
                      value={nomineeRegion}
                      onChange={(event) => {
                        setNomineeRegion(event.target.value);
                        setNomineeTown('');
                      }}
                      required
                      disabled={isSubmittingNomination}
                    >
                      <option value="">Select region</option>
                      {NAMIBIAN_REGIONS.map((region) => (
                        <option key={region} value={region}>
                          {region}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Town
                    <select
                      value={nomineeTown}
                      onChange={(event) => setNomineeTown(event.target.value)}
                      required
                      disabled={isSubmittingNomination || !nomineeRegion}
                    >
                      <option value="">
                        {nomineeRegion ? 'Select town' : 'Select a region first'}
                      </option>
                      {nomineeTowns.map((town) => (
                        <option key={town} value={town}>
                          {town}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Contact Person
                    <input
                      type="text"
                      placeholder="Name of someone we can reach"
                      value={nomineeContactPerson}
                      onChange={(event) => setNomineeContactPerson(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <label>
                    Contact Number
                    <input
                      type="tel"
                      placeholder={PHONE_PLACEHOLDER}
                      value={nomineeContactPhone}
                      onChange={(event) => setNomineeContactPhone(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <label>
                    Reason for Nomination
                    <textarea
                      rows="4"
                      placeholder="Explain why this person needs assistance..."
                      value={nomineeReason}
                      onChange={(event) => setNomineeReason(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <button className="btn-primary" type="submit" disabled={isSubmittingNomination}>
                    {isSubmittingNomination
                      ? editingNominationId
                        ? 'Updating...'
                        : 'Submitting...'
                      : editingNominationId
                        ? 'Update Nomination'
                        : 'Submit Nomination'}
                  </button>
                </form>
              </article>
            )}

            <section className="nominees-list">
              <div className="section-head">
                <h3>Your Nominations</h3>
                <p>
                  {nominees.length === 0
                    ? 'You have not nominated anyone yet.'
                    : `${nominees.length} nomination${nominees.length === 1 ? '' : 's'} submitted by you.`}
                </p>
              </div>

              {nominees.length === 0 ? (
                <article className="nominee-empty">
                  <p>Use the nomination form above to recommend someone for Helping Hand.</p>
                </article>
              ) : (
                <div className="nominees-grid">
                  {nominees.map((nominee) => {
                    const canEdit =
                      new Date(nominee.nominatedAt).getFullYear() === nominationQuota.year;

                    return (
                      <article key={nominee.id} className="nominee-card">
                        <div className="nominee-card-head">
                          <span className="nominee-avatar nominee-avatar--light" aria-hidden="true">
                            {nominee.name.charAt(0)}
                          </span>
                          <div>
                            <strong>{nominee.name}</strong>
                            <span className="nominee-town">
                              {[nominee.region, nominee.town].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                        </div>

                        {nominee.contactPerson || nominee.contactPersonPhone ? (
                          <p className="nominee-contact">
                            Contact:{' '}
                            {[nominee.contactPerson, nominee.contactPersonPhone]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        ) : null}

                        <p className="nominee-reason">{nominee.reason}</p>

                        <div className="nominee-card-foot">
                          <small>
                            Nominated on {formatNominationDate(nominee.nominatedAt)}
                          </small>
                          <div className="nominee-card-actions">
                            {canEdit ? (
                              <button
                                type="button"
                                className="btn-nominee-edit"
                                onClick={() => openEditNominationForm(nominee)}
                              >
                                Update
                              </button>
                            ) : null}
                            <span className="nominee-status">{nominee.status}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </section>
        )}

        {activeTab === 'report' && (
          <section className="report-section">
            <div className="section-head">
              <h2>Report an Issue</h2>
              <p>Tell us what went wrong and optionally attach a screenshot.</p>
            </div>

            <div className="report-layout">
              <aside className="suggestion-box" aria-label="System suggestions">
                <h3>Suggestion Box</h3>
                <p>Share ideas to improve Instant Path. Suggestions go to the admin team for review.</p>

                {suggestionMessage && (
                  <p
                    className={
                      suggestionMessage.startsWith('Thanks')
                        ? 'community-message'
                        : 'auth-error'
                    }
                  >
                    {suggestionMessage}
                  </p>
                )}

                <form className="suggestion-form" onSubmit={handleSuggestionSubmit}>
                  <label htmlFor="system-suggestion">
                    Your suggestion
                    <textarea
                      id="system-suggestion"
                      rows="5"
                      placeholder="What would make this system better for you?"
                      value={suggestionText}
                      onChange={(event) => setSuggestionText(event.target.value)}
                      required
                      minLength={10}
                      maxLength={2000}
                      disabled={isSubmittingSuggestion}
                    />
                  </label>
                  <button
                    className="btn-primary"
                    type="submit"
                    disabled={isSubmittingSuggestion}
                  >
                    {isSubmittingSuggestion ? 'Sending...' : 'Send Suggestion'}
                  </button>
                </form>

                {suggestions.length > 0 && (
                  <div className="suggestion-history">
                    <h4>Your recent suggestions</h4>
                    <ul>
                      {suggestions.slice(0, 3).map((item) => (
                        <li key={item.id}>
                          <p>{item.suggestion}</p>
                          <small>
                            {item.displayStatus} · {formatNominationDate(item.submittedAt)}
                          </small>
                          {item.adminComment ? (
                            <small className="suggestion-admin-note">
                              Admin: {item.adminComment}
                            </small>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>

              <div className="report-main">
                {issueMessage && <p className="community-message">{issueMessage}</p>}

                <article className="report-card">
                  <form className="report-form" onSubmit={handleIssueSubmit}>
                    <label htmlFor="issue-type">
                      Issue
                      <select
                        id="issue-type"
                        value={issueType}
                        onChange={(event) => setIssueType(event.target.value)}
                        required
                        disabled={isSubmittingIssue}
                      >
                        <option value="">Select an issue</option>
                        {ISSUE_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label htmlFor="issue-description">
                      Description
                      <textarea
                        id="issue-description"
                        rows="5"
                        placeholder="Describe what happened, when it occurred, and any steps to reproduce the issue..."
                        value={issueDescription}
                        onChange={(event) => setIssueDescription(event.target.value)}
                        required
                        disabled={isSubmittingIssue}
                      />
                    </label>

                    <label className="upload-box" htmlFor="issue-image">
                      <input
                        id="issue-image"
                        type="file"
                        accept="image/*"
                        onChange={handleIssueImageChange}
                        disabled={isSubmittingIssue}
                      />
                      <span>Optional Image</span>
                      <small>
                        {issueImageName || 'Attach a screenshot or photo (optional)'}
                      </small>
                    </label>

                    {issueImagePreview && (
                      <div className="issue-image-preview">
                        <img src={issueImagePreview} alt="Issue attachment preview" />
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={clearIssueImage}
                          disabled={isSubmittingIssue}
                        >
                          Remove Image
                        </button>
                      </div>
                    )}

                    <button className="btn-primary" type="submit" disabled={isSubmittingIssue}>
                      {isSubmittingIssue ? 'Submitting...' : 'Submit Issue'}
                    </button>
                  </form>
                </article>

                <section className="issues-list">
                  <div className="section-head">
                    <h3>Your Reported Issues</h3>
                    <p>
                      {issues.length === 0
                        ? 'You have not reported any issues yet.'
                        : `${issues.length} issue${issues.length === 1 ? '' : 's'} submitted by you.`}
                    </p>
                  </div>

                  {issues.length === 0 ? (
                    <article className="nominee-empty">
                      <p>Submitted issues will appear here for your reference.</p>
                    </article>
                  ) : (
                    <div className="issues-grid">
                      {issues.map((issue) => (
                        <article key={issue.id} className="issue-card">
                          <div className="issue-card-head">
                            <strong>{issue.issueType}</strong>
                            <span className={issue.statusClass || 'issue-status issue-status--pending'}>
                              {issue.displayStatus || issue.status}
                            </span>
                          </div>
                          <p className="nominee-reason">{issue.description}</p>
                          {issue.adminComment && (
                            <p className="issue-admin-comment">
                              <strong>Support response:</strong> {issue.adminComment}
                            </p>
                          )}
                          {issue.imageUrl && (
                            <SecureMedia
                              className="issue-card-image"
                              path={issue.imageUrl}
                              alt="Issue attachment"
                            />
                          )}
                          <small>Reported on {formatNominationDate(issue.reportedAt)}</small>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="profile-section">
            <div className="section-head">
              <h2>Your Profile</h2>
              <p>Update your personal details and optionally change your password.</p>
            </div>

            {profileMessage && <p className="community-message">{profileMessage}</p>}
            {profileError && <p className="auth-error">{profileError}</p>}

            {isLoadingProfile ? (
              <p className="community-message">Loading your profile...</p>
            ) : (
              <article className="profile-card">
                <form className="profile-form" onSubmit={handleProfileSubmit}>
                  <div className="profile-form-grid">
                    <label htmlFor="profile-first-name">
                      First Name
                      <input
                        id="profile-first-name"
                        type="text"
                        value={profileForm.firstName}
                        onChange={(event) =>
                          handleProfileFieldChange('firstName', event.target.value)
                        }
                        required
                        disabled={isSavingProfile}
                      />
                    </label>

                    <label htmlFor="profile-last-name">
                      Last Name
                      <input
                        id="profile-last-name"
                        type="text"
                        value={profileForm.lastName}
                        onChange={(event) =>
                          handleProfileFieldChange('lastName', event.target.value)
                        }
                        required
                        disabled={isSavingProfile}
                      />
                    </label>

                    <label htmlFor="profile-phone">
                      Phone Number
                      <input
                        id="profile-phone"
                        type="tel"
                        placeholder={PHONE_PLACEHOLDER}
                        value={profileForm.phone}
                        onChange={(event) =>
                          handleProfileFieldChange('phone', event.target.value)
                        }
                        required
                        disabled={isSavingProfile}
                      />
                    </label>

                    <label htmlFor="profile-age">
                      Age
                      <input
                        id="profile-age"
                        type="number"
                        min="18"
                        max="120"
                        value={profileForm.age}
                        onChange={(event) =>
                          handleProfileFieldChange('age', event.target.value)
                        }
                        required
                        disabled={isSavingProfile}
                      />
                    </label>

                    <label htmlFor="profile-region">
                      Region
                      <select
                        id="profile-region"
                        value={profileForm.region}
                        onChange={(event) =>
                          handleProfileFieldChange('region', event.target.value)
                        }
                        required
                        disabled={isSavingProfile}
                      >
                        <option value="">Select your region</option>
                        {NAMIBIAN_REGIONS.map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label htmlFor="profile-town">
                      Town
                      <select
                        id="profile-town"
                        value={profileForm.town}
                        onChange={(event) =>
                          handleProfileFieldChange('town', event.target.value)
                        }
                        required
                        disabled={!profileForm.region || isSavingProfile}
                      >
                        <option value="">
                          {profileForm.region ? 'Select your town' : 'Select a region first'}
                        </option>
                        {profileTowns.map((town) => (
                          <option key={town} value={town}>
                            {town}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="profile-password-toggle">
                    <div>
                      <strong>Change password</strong>
                      <p>Update your password without SMS verification.</p>
                    </div>
                    <label className="profile-switch" htmlFor="profile-change-password">
                      <input
                        id="profile-change-password"
                        type="checkbox"
                        checked={changePasswordEnabled}
                        onChange={(event) =>
                          handleChangePasswordToggle(event.target.checked)
                        }
                        disabled={isSavingProfile}
                      />
                      <span className="profile-switch-slider" aria-hidden="true" />
                      <span className="visually-hidden">
                        {changePasswordEnabled ? 'Disable' : 'Enable'} password change
                      </span>
                    </label>
                  </div>

                  {changePasswordEnabled && (
                    <div className="profile-form-grid profile-password-fields">
                      <label htmlFor="profile-current-password">
                        Current Password
                        <input
                          id="profile-current-password"
                          type="password"
                          value={passwordForm.currentPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange('currentPassword', event.target.value)
                          }
                          autoComplete="current-password"
                          required={changePasswordEnabled}
                          disabled={isSavingProfile}
                        />
                      </label>

                      <label htmlFor="profile-new-password">
                        New Password
                        <input
                          id="profile-new-password"
                          type="password"
                          value={passwordForm.newPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange('newPassword', event.target.value)
                          }
                          autoComplete="new-password"
                          minLength={8}
                          required={changePasswordEnabled}
                          disabled={isSavingProfile}
                        />
                      </label>

                      <label htmlFor="profile-confirm-password">
                        Confirm New Password
                        <input
                          id="profile-confirm-password"
                          type="password"
                          value={passwordForm.confirmPassword}
                          onChange={(event) =>
                            handlePasswordFieldChange('confirmPassword', event.target.value)
                          }
                          autoComplete="new-password"
                          minLength={8}
                          required={changePasswordEnabled}
                          disabled={isSavingProfile}
                        />
                      </label>
                    </div>
                  )}

                  <button className="btn-primary" type="submit" disabled={isSavingProfile}>
                    {isSavingProfile ? 'Saving...' : 'Update Details'}
                  </button>
                </form>
              </article>
            )}
          </section>
        )}
      </main>

      {showApplyModal && (
        <div
          className="apply-modal-overlay"
          onClick={closeApplyModal}
          role="presentation"
        >
          <div
            className="apply-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
          >
            <div className="apply-modal-header">
              <div>
                <h2 id="apply-modal-title">
                  {editingApplicationId ? 'Update Loan Application' : 'New Loan Application'}
                </h2>
                <p>
                  Complete your details to receive an instant decision. Max loan:{' '}
                  <strong>{formatCurrency(maxLoanAmount, 0)}</strong>
                  {isSalaryLimited
                    ? ` (limited by ${salaryLoanPercent}% of salary)`
                    : isPoolLimited
                      ? ' (limited by lending pool)'
                      : ` (${applicantTierLabel})`}
                  .
                </p>
              </div>
              <button
                type="button"
                className="apply-modal-close"
                onClick={closeApplyModal}
                disabled={applyFormBusy}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="apply-modal-stepper stepper">
              {APPLY_STEPS.map((label, index) => {
                const stepNumber = index + 1;
                const isLast = stepNumber === APPLY_STEPS.length;

                return (
                  <div key={label} className="apply-modal-stepper-item">
                    <div
                      className={[
                        'step',
                        applyStep === stepNumber ? 'is-active' : '',
                        applyStep > stepNumber ? 'is-complete' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span>{stepNumber}</span>
                      {label}
                    </div>
                    {!isLast && (
                      <div className={`step-line${applyStep > stepNumber ? ' is-complete' : ''}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {applyError && <p className="auth-error">{applyError}</p>}
            {isLoadingEditDocuments && (
              <p className="community-message">Loading your uploaded documents...</p>
            )}

            <div className="application-form">
              {applyStep === 1 && (
                <div className="apply-step apply-step--details">
                  <div className="form-grid">
                    <label>
                      Monthly Salary (N$)
                      <input
                        type="number"
                        min={1}
                        step="any"
                        placeholder="e.g. 10000"
                        value={monthlySalary}
                        onChange={(event) => {
                          setMonthlySalary(event.target.value);
                          setApplyError('');
                        }}
                        disabled={applyFormBusy}
                      />
                    </label>

                    <label>
                      Loan Amount Requested (N$)
                      <input
                        type="number"
                        min={500}
                        max={maxLoanAmount}
                        placeholder={`e.g. ${Math.min(maxLoanAmount, 5000)}`}
                        value={loanAmount}
                        onChange={(event) => {
                          setLoanAmount(event.target.value);
                          setApplyError('');
                        }}
                        disabled={applyFormBusy}
                      />
                    </label>

                    <label>
                      Repayment Term (Automatic)
                      <input
                        type="text"
                        value={`${months} Month${months === 1 ? '' : 's'}`}
                        readOnly
                        disabled
                      />
                    </label>

                    <label>
                      Receive Funds By
                      <select
                        value={payoutMethod}
                        onChange={(event) => {
                          setPayoutMethod(event.target.value);
                          setApplyError('');
                        }}
                        disabled={applyFormBusy}
                        required
                      >
                        <option value="" disabled>
                          Select an option
                        </option>
                        {PAYOUT_METHODS.map((method) => (
                          <option key={method.value} value={method.value}>
                            {method.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <p className="apply-summary-note">
                    Current {applicantTierLabel} ({paidRepaymentCount} repayment{paidRepaymentCount === 1 ? '' : 's'}):
                    tier max {formatCurrency(preApprovedLimit, 0)}.
                    {maxLoanFromSalary != null && (
                      <> Salary max ({salaryLoanPercent}%): {formatCurrency(maxLoanFromSalary)}.</>
                    )}
                    {' '}Eligible max: <strong>{formatCurrency(maxLoanAmount)}</strong>.
                    Terms by amount: N$500–N$9,999 (1 month) · N$10,000–N$19,999 (2 months) · N$20,000–N$100,000 (3 months).
                  </p>

                  {exceedsEligibleMax && (
                    <p className="auth-error">
                      Application declined: your max loan is {formatCurrency(maxLoanAmount)} (lower of your tier limit and {salaryLoanPercent}% of salary).
                    </p>
                  )}

                  <div className="apply-summary">
                    <h3>Repayment Summary</h3>
                    <p className="apply-summary-note">
                      {interestPercent}% interest and a {namfisaFeePercent}% NAMFISA fee.
                    </p>

                    <div className="summary-rows">
                      <div className="summary-row">
                        <span>Principal</span>
                        <strong>{formatCurrency(principal)}</strong>
                      </div>
                      <div className="summary-row">
                        <span>Total Interest ({interestPercent}%)</span>
                        <strong>{formatCurrency(summary.interest)}</strong>
                      </div>
                      <div className="summary-row">
                        <span>NAMFISA Fee ({namfisaFeePercent}%)</span>
                        <strong>{formatCurrency(summary.namfisaFee)}</strong>
                      </div>
                    </div>

                    <div className="summary-total">
                      <span>Total Repayable</span>
                      <strong>{formatCurrency(summary.totalRepayable)}</strong>
                    </div>

                    <div className="summary-monthly">
                      <span>Monthly</span>
                      <strong>{formatCurrency(summary.monthly, 3)}</strong>
                    </div>
                  </div>
                </div>
              )}

              {applyStep === 2 && (
                <div className="apply-step apply-step--docs">
                  <div className="docs-section">
                    <p className="docs-label">Required Documentation</p>
                    <div className="docs-grid">
                      {standardDocFields.map(renderApplyDocCard)}
                    </div>
                  </div>

                  {uploadedApplyDocs.length > 0 && (
                    <div className="apply-docs-display">
                      <p className="docs-label">Uploaded Documents</p>
                      <div className="apply-docs-preview-list">
                        {uploadedApplyDocs.map(renderApplyDocPreview)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {applyStep === 3 && (
                <div className="apply-step apply-step--review">
                  <div className="apply-review">
                    <h3>Review Your Application</h3>
                    <p className="apply-review-note">
                      Please confirm your loan details before submitting.
                    </p>

                    <div className="apply-review-grid">
                      <div className="apply-review-item">
                        <span>Loan Amount</span>
                        <strong>{formatCurrency(principal)}</strong>
                      </div>
                      <div className="apply-review-item">
                        <span>Repayment Term</span>
                        <strong>{months} month{months === 1 ? '' : 's'}</strong>
                      </div>
                      <div className="apply-review-item">
                        <span>Receive Funds By</span>
                        <strong>
                          {PAYOUT_METHODS.find((method) => method.value === payoutMethod)?.label}
                        </strong>
                      </div>
                      <div className="apply-review-item">
                        <span>Total Interest ({interestPercent}%)</span>
                        <strong>{formatCurrency(summary.interest)}</strong>
                      </div>
                      <div className="apply-review-item">
                        <span>NAMFISA Fee ({namfisaFeePercent}%)</span>
                        <strong>{formatCurrency(summary.namfisaFee)}</strong>
                      </div>
                      <div className="apply-review-item apply-review-item--highlight">
                        <span>Total Repayable</span>
                        <strong>{formatCurrency(summary.totalRepayable)}</strong>
                      </div>
                      <div className="apply-review-item apply-review-item--highlight">
                        <span>Monthly Payment</span>
                        <strong>{formatCurrency(summary.monthly, 3)}</strong>
                      </div>
                    </div>

                    <div className="apply-review-section">
                      <h4>Documentation</h4>
                      <ul className="apply-review-docs">
                        {reviewDocFields.map((field) => {
                          const uploadedDoc = applyDocuments[field.key];

                          return (
                            <li
                              key={field.key}
                              className={uploadedDoc ? 'is-uploaded' : 'is-missing'}
                            >
                              <span>{field.label}</span>
                              {uploadedDoc ? (
                                <div className="apply-review-doc-meta">
                                  <strong>{uploadedDoc.name}</strong>
                                  <small>{formatFileSize(uploadedDoc.size)}</small>
                                  <a
                                    href={uploadedDoc.previewUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="doc-selected-link"
                                  >
                                    View PDF
                                  </a>
                                </div>
                              ) : (
                                <em>Not uploaded</em>
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      {uploadedApplyDocs.length > 0 && (
                        <div className="apply-docs-preview-list apply-docs-preview-list--review">
                          {uploadedApplyDocs.map(renderApplyDocPreview)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="application-actions">
                {applyStep === 1 ? (
                  <button
                    className="btn-secondary"
                    type="button"
                    disabled={applyFormBusy}
                    onClick={closeApplyModal}
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    className="btn-secondary"
                    type="button"
                    disabled={applyFormBusy}
                    onClick={handleApplyBack}
                  >
                    Back
                  </button>
                )}

                {applyStep < APPLY_STEPS.length ? (
                  <button
                    className="btn-primary"
                    type="button"
                    disabled={applyFormBusy}
                    onClick={handleApplyNext}
                  >
                    Next
                  </button>
                ) : (
                  <>
                    {!editingApplicationId ? (
                      <button
                        className="btn-secondary"
                        type="button"
                        disabled={applyFormBusy}
                        onClick={(event) => handleApply(event, 'draft')}
                      >
                        Save Draft
                      </button>
                    ) : null}
                    <button
                      className="btn-primary"
                      type="button"
                      disabled={applyFormBusy}
                      onClick={(event) => handleApply(event, 'submitted')}
                    >
                      {isSubmittingApply
                        ? editingApplicationId
                          ? 'Updating...'
                          : 'Submitting...'
                        : isLoadingEditDocuments
                          ? 'Loading...'
                          : editingApplicationId
                            ? 'Update Application'
                            : 'Submit Application'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <button type="button" className="dashboard-logout" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
}

export default DashboardPage;
