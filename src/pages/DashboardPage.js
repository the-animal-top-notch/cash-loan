import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as dashboardApi from '../api/dashboard';
import { API_BASE } from '../api/client';
import { clearAuth, getApiErrorMessage, getAuth } from '../services/authStorage';
import logo from '../assets/instant path.png';
import DashboardCharts from '../components/DashboardCharts';
import '../Dashboard.css';

const INTEREST_RATE = 0.3;
const NAMFISA_FEE_RATE = 0.01;

const DEFAULT_STATS = [
  { label: 'Pre-approved Limit', value: 'N$ 5,000', note: 'Available to borrow today' },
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
  {
    key: 'emergencyDoc',
    label: 'Emergency Support Doc',
    description: 'Supporting document (PDF)',
    icon: '📎',
    emergencyOnly: true,
  },
];

const EMPTY_APPLY_DOCUMENTS = {
  certifiedId: null,
  bankStatement: null,
  payslip: null,
  emergencyDoc: null,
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
  const [dashboardData, setDashboardData] = useState(null);
  const [loanAmount, setLoanAmount] = useState('');
  const [repaymentTerm, setRepaymentTerm] = useState('3');
  const [emergencyNote, setEmergencyNote] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [nominees, setNominees] = useState([]);
  const [showNominateForm, setShowNominateForm] = useState(false);
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeTown, setNomineeTown] = useState('');
  const [nomineeReason, setNomineeReason] = useState('');
  const [communityMessage, setCommunityMessage] = useState('');
  const [issues, setIssues] = useState([]);
  const [issueType, setIssueType] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueImageFile, setIssueImageFile] = useState(null);
  const [issueImagePreview, setIssueImagePreview] = useState('');
  const [issueImageName, setIssueImageName] = useState('');
  const [issueMessage, setIssueMessage] = useState('');
  const [applyMessage, setApplyMessage] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applications, setApplications] = useState([]);
  const [dashboardError, setDashboardError] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyStep, setApplyStep] = useState(1);
  const [applyDocuments, setApplyDocuments] = useState(EMPTY_APPLY_DOCUMENTS);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isSubmittingApply, setIsSubmittingApply] = useState(false);
  const [isSubmittingNomination, setIsSubmittingNomination] = useState(false);
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);

  const firstName = userName.split(' ')[0];
  const months = Number(repaymentTerm);
  const principal = Number(loanAmount) || 0;

  const summary = useMemo(() => {
    const interest = principal * INTEREST_RATE;
    const namfisaFee = principal * NAMFISA_FEE_RATE;
    const totalRepayable = principal + interest + namfisaFee;
    const monthly = months > 0 ? totalRepayable / months : 0;

    return { interest, namfisaFee, totalRepayable, monthly };
  }, [principal, months]);

  const stats = dashboardData?.stats || DEFAULT_STATS;
  const preApprovedLimit = dashboardData?.preApprovedLimit || 5000;
  const maxLoanAmount = dashboardData?.effectiveMaxLoanAmount ?? preApprovedLimit;
  const isPoolLimited = Boolean(dashboardData?.isPoolLimited);
  const limitNote = dashboardData?.limitNote || 'Available to borrow today';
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
      const [dashboardRes, nominationsRes, issuesRes, applicationsRes] = await Promise.all([
        dashboardApi.getDashboard(token),
        dashboardApi.getNominations(token),
        dashboardApi.getIssues(token),
        dashboardApi.getApplications(token),
      ]);

      setDashboardData(dashboardRes.data);
      setNominees(nominationsRes.data);
      setIssues(issuesRes.data);
      setApplications(applicationsRes.data || []);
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
        if (doc?.previewUrl) {
          URL.revokeObjectURL(doc.previewUrl);
        }
      });

      return { ...EMPTY_APPLY_DOCUMENTS };
    });
  }, []);

  const resetApplyForm = useCallback(() => {
    setLoanAmount('');
    setRepaymentTerm('3');
    setEmergencyNote('');
    setIsEmergency(false);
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

  const closeApplyModal = useCallback(() => {
    if (isSubmittingApply) {
      return;
    }

    setShowApplyModal(false);
    resetApplyForm();
  }, [isSubmittingApply, resetApplyForm]);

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
    if (!principal || principal < 500 || principal > maxLoanAmount) {
      setApplyError(
        isPoolLimited
          ? `Loan amount must be between N$500 and ${formatCurrency(maxLoanAmount, 0)} based on the current lending pool.`
          : `Loan amount must be between N$500 and ${formatCurrency(maxLoanAmount, 0)}.`
      );
      return false;
    }

    if (isEmergency && !emergencyNote.trim()) {
      setApplyError('Please describe your emergency.');
      return false;
    }

    setApplyError('');
    return true;
  };

  const validateApplyStep2 = () => {
    const requiredKeys = ['certifiedId', 'bankStatement', 'payslip'];

    if (isEmergency) {
      requiredKeys.push('emergencyDoc');
    }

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
      if (current[docKey]?.previewUrl) {
        URL.revokeObjectURL(current[docKey].previewUrl);
      }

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
      if (current[docKey]?.previewUrl) {
        URL.revokeObjectURL(current[docKey].previewUrl);
      }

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
    formData.append('repaymentTermMonths', String(months));
    formData.append('isEmergency', String(isEmergency));
    formData.append('status', status);

    if (emergencyNote.trim()) {
      formData.append('emergencyNote', emergencyNote.trim());
    }

    APPLY_DOCUMENT_FIELDS.forEach((field) => {
      const doc = applyDocuments[field.key];

      if (doc?.file) {
        formData.append(field.key, doc.file, doc.name);
      }
    });

    return formData;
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

    setIsSubmittingApply(true);

    try {
      await dashboardApi.applyForLoan(token, buildApplyFormData(status));

      setApplyMessage(
        status === 'draft'
          ? 'Application draft saved.'
          : 'Your loan application has been submitted successfully.'
      );
      resetApplyForm();
      setShowApplyModal(false);
      await loadDashboardData();
    } catch (error) {
      setApplyError(getApiErrorMessage(error, 'Unable to submit your application.'));
    } finally {
      setIsSubmittingApply(false);
    }
  };

  const handleNominate = async (event) => {
    event.preventDefault();

    if (!nomineeName.trim() || !nomineeTown.trim() || !nomineeReason.trim()) {
      setCommunityMessage('Please complete all nomination fields.');
      return;
    }

    setIsSubmittingNomination(true);
    setCommunityMessage('');

    try {
      const response = await dashboardApi.submitNomination(token, {
        nomineeName: nomineeName.trim(),
        nomineeTown: nomineeTown.trim(),
        reason: nomineeReason.trim(),
      });

      setNominees((current) => [response.data, ...current]);
      setNomineeName('');
      setNomineeTown('');
      setNomineeReason('');
      setShowNominateForm(false);
      setCommunityMessage(`${response.data.name} has been added to your nominations.`);
    } catch (error) {
      setCommunityMessage(getApiErrorMessage(error, 'Unable to submit nomination.'));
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
      setIssueMessage('Your issue has been submitted. Our support team will review it shortly.');
    } catch (error) {
      setIssueMessage(getApiErrorMessage(error, 'Unable to submit your issue.'));
    } finally {
      setIsSubmittingIssue(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  const welcomeStatus = dashboardData?.currentStatus || 'No Active Loan';
  const creditUsed = dashboardData?.creditUsedPercent ?? 0;
  const lastApprovalText = dashboardData?.lastApprovalMinutes
    ? `Your last application was approved in ${dashboardData.lastApprovalMinutes} minutes.`
    : 'Submit your first loan application to get started.';

  const standardDocFields = APPLY_DOCUMENT_FIELDS.filter((field) => !field.emergencyOnly);
  const emergencyDocField = APPLY_DOCUMENT_FIELDS.find((field) => field.key === 'emergencyDoc');
  const reviewDocFields = APPLY_DOCUMENT_FIELDS.filter(
    (field) => !field.emergencyOnly || isEmergency
  );
  const uploadedApplyDocs = reviewDocFields.filter((field) => applyDocuments[field.key]);

  const renderApplyDocCard = (field) => {
    const uploadedDoc = applyDocuments[field.key];

    return (
      <article key={field.key} className="doc-card-wrap">
        <label className={`doc-card${uploadedDoc ? ' is-uploaded' : ''}`}>
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={isSubmittingApply}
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
              disabled={isSubmittingApply}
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
        </nav>

        <div className="dashboard-user">
          <strong>{userName}</strong>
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
                  <strong>{formatCurrency(preApprovedLimit, 0)}</strong>
                  {isPoolLimited && (
                    <>
                      , with up to <strong>{formatCurrency(maxLoanAmount, 0)}</strong> available in the
                      lending pool today
                    </>
                  )}
                  .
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

            <DashboardCharts />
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
                      Available to apply today: <strong>{formatCurrency(maxLoanAmount, 0)}</strong>.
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
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((application) => (
                      <tr key={application.id}>
                        <td>
                          <strong>{application.loanAmountFormatted}</strong>
                        </td>
                        <td>{application.loanPurpose}</td>
                        <td>{application.repaymentTermMonths} month{application.repaymentTermMonths === 1 ? '' : 's'}</td>
                        <td>{application.totalRepayableFormatted}</td>
                        <td>{application.monthlyPaymentFormatted}</td>
                        <td>{formatNominationDate(application.createdAt)}</td>
                        <td>
                          <span className={getApplicationStatusClass(application.displayStatus)}>
                            {application.displayStatus}
                          </span>
                        </td>
                        <td>
                          {renderLoanSchedule(application)}
                        </td>
                        <td>
                          {application.displayStatus === 'Rejected' && application.decisionReason ? (
                            <span className="application-decision-reason">{application.decisionReason}</span>
                          ) : application.displayStatus === 'Submitted (pending review)' ? (
                            <span className="loan-details-note">Awaiting review</span>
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
              <p>Support fellow Pathfinders and participate in profit-sharing initiatives.</p>
            </div>

            {communityMessage && (
              <p className="community-message">{communityMessage}</p>
            )}

            <article className="profit-card profit-card--full">
              <p className="profit-label">Community Profit Share</p>
              <h2>Nominate a member for our 5% profit-sharing grant.</h2>
              <p className="profit-copy">
                Each month, Instant Path allocates 5% of profits to a nominated community
                member. Submit nominations for people who represent responsible borrowing and
                community impact.
              </p>

              <button
                className="btn-nominate"
                type="button"
                onClick={() => {
                  setShowNominateForm((current) => !current);
                  setCommunityMessage('');
                }}
              >
                {showNominateForm ? 'Close Nomination Form' : 'Nominate Now'}
              </button>
            </article>

            {showNominateForm && (
              <article className="nominate-card">
                <h3>Submit a Nomination</h3>
                <p>Add a community member you believe deserves the profit-sharing grant.</p>

                <form className="nominate-form" onSubmit={handleNominate}>
                  <label>
                    Nominee Name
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
                    Town
                    <input
                      type="text"
                      placeholder="e.g. Windhoek"
                      value={nomineeTown}
                      onChange={(event) => setNomineeTown(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <label>
                    Reason for Nomination
                    <textarea
                      rows="4"
                      placeholder="Explain why this member should receive the grant..."
                      value={nomineeReason}
                      onChange={(event) => setNomineeReason(event.target.value)}
                      required
                      disabled={isSubmittingNomination}
                    />
                  </label>

                  <button className="btn-primary" type="submit" disabled={isSubmittingNomination}>
                    {isSubmittingNomination ? 'Submitting...' : 'Submit Nomination'}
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
                  <p>Use the nomination form above to recommend a community member.</p>
                </article>
              ) : (
                <div className="nominees-grid">
                  {nominees.map((nominee) => (
                    <article key={nominee.id} className="nominee-card">
                      <div className="nominee-card-head">
                        <span className="nominee-avatar nominee-avatar--light" aria-hidden="true">
                          {nominee.name.charAt(0)}
                        </span>
                        <div>
                          <strong>{nominee.name}</strong>
                          <span className="nominee-town">{nominee.town}</span>
                        </div>
                      </div>

                      <p className="nominee-reason">{nominee.reason}</p>

                      <div className="nominee-card-foot">
                        <small>
                          Nominated on {formatNominationDate(nominee.nominatedAt)}
                        </small>
                        <span className="nominee-status">{nominee.status}</span>
                      </div>
                    </article>
                  ))}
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
                        <img
                          className="issue-card-image"
                          src={`${API_BASE}${issue.imageUrl}`}
                          alt="Issue attachment"
                        />
                      )}
                      <small>Reported on {formatNominationDate(issue.reportedAt)}</small>
                    </article>
                  ))}
                </div>
              )}
            </section>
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
                <h2 id="apply-modal-title">New Loan Application</h2>
                <p>
                  Complete your details to receive an instant decision. You can apply for up to{' '}
                  <strong>{formatCurrency(maxLoanAmount, 0)}</strong>
                  {isPoolLimited ? ' based on the current lending pool' : ''}.
                </p>
              </div>
              <button
                type="button"
                className="apply-modal-close"
                onClick={closeApplyModal}
                disabled={isSubmittingApply}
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

            <div className="application-form">
              {applyStep === 1 && (
                <div className="apply-step apply-step--details">
                  <div className="form-grid">
                    <label>
                      Loan Amount Requested (N$)
                      <input
                        type="number"
                        min={500}
                        max={maxLoanAmount}
                        placeholder={`e.g. ${Math.min(maxLoanAmount, 5000)}`}
                        value={loanAmount}
                        onChange={(event) => setLoanAmount(event.target.value)}
                        disabled={isSubmittingApply}
                      />
                    </label>

                    <label>
                      Repayment Term
                      <select
                        value={repaymentTerm}
                        onChange={(event) => setRepaymentTerm(event.target.value)}
                        disabled={isSubmittingApply}
                      >
                        <option value="1">1 Month</option>
                        <option value="2">2 Months</option>
                        <option value="3">3 Months</option>
                      </select>
                    </label>
                  </div>

                  <div className="apply-summary">
                    <h3>Repayment Summary</h3>
                    <p className="apply-summary-note">
                      Fixed 30% interest rate and a 1% NAMFISA fee.
                    </p>

                    <div className="summary-rows">
                      <div className="summary-row">
                        <span>Principal</span>
                        <strong>{formatCurrency(principal)}</strong>
                      </div>
                      <div className="summary-row">
                        <span>Total Interest (30%)</span>
                        <strong>{formatCurrency(summary.interest)}</strong>
                      </div>
                      <div className="summary-row">
                        <span>NAMFISA Fee (1%)</span>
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

                  <div className={`emergency-box${isEmergency ? ' is-open' : ''}`}>
                    <div className="emergency-head">
                      <div>
                        <strong>Emergency (70%) Request</strong>
                        <p>
                          This path provides 70% immediate liquidity but requires emergency
                          justification such as medical, natural disaster, or urgent family needs.
                        </p>
                      </div>
                      <label className="toggle">
                        <input
                          type="checkbox"
                          checked={isEmergency}
                          onChange={(event) => setIsEmergency(event.target.checked)}
                          disabled={isSubmittingApply}
                        />
                        <span />
                      </label>
                    </div>

                    {isEmergency && (
                      <div className="emergency-fields">
                        <label>
                          Emergency Description
                          <textarea
                            rows="4"
                            placeholder="Please describe the nature of your emergency..."
                            value={emergencyNote}
                            onChange={(event) => setEmergencyNote(event.target.value)}
                            disabled={isSubmittingApply}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {applyStep === 2 && (
                <div className="apply-step apply-step--docs">
                  <div className="docs-section">
                    <p className="docs-label">Standard Documentation</p>
                    <div className="docs-grid">
                      {standardDocFields.map(renderApplyDocCard)}
                    </div>
                  </div>

                  {isEmergency && emergencyDocField && (
                    <div className="docs-section">
                      <p className="docs-label">Emergency Documentation</p>
                      <div className="docs-grid docs-grid--single">
                        {renderApplyDocCard(emergencyDocField)}
                      </div>
                    </div>
                  )}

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
                        <span>Total Interest (30%)</span>
                        <strong>{formatCurrency(summary.interest)}</strong>
                      </div>
                      <div className="apply-review-item">
                        <span>NAMFISA Fee (1%)</span>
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

                    {isEmergency && (
                      <div className="apply-review-section">
                        <h4>Emergency Request</h4>
                        <p>{emergencyNote.trim()}</p>
                      </div>
                    )}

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
                    disabled={isSubmittingApply}
                    onClick={closeApplyModal}
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    className="btn-secondary"
                    type="button"
                    disabled={isSubmittingApply}
                    onClick={handleApplyBack}
                  >
                    Back
                  </button>
                )}

                {applyStep < APPLY_STEPS.length ? (
                  <button
                    className="btn-primary"
                    type="button"
                    disabled={isSubmittingApply}
                    onClick={handleApplyNext}
                  >
                    Next
                  </button>
                ) : (
                  <>
                    <button
                      className="btn-secondary"
                      type="button"
                      disabled={isSubmittingApply}
                      onClick={(event) => handleApply(event, 'draft')}
                    >
                      Save Draft
                    </button>
                    <button
                      className="btn-primary"
                      type="button"
                      disabled={isSubmittingApply}
                      onClick={(event) => handleApply(event, 'submitted')}
                    >
                      {isSubmittingApply ? 'Submitting...' : 'Submit Application'}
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
