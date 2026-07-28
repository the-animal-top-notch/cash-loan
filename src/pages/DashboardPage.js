import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logo from '../assets/instant path.png';
import DashboardCharts from '../components/DashboardCharts';
import '../Dashboard.css';

const INTEREST_RATE = 0.3;
const NAMFISA_FEE_RATE = 0.01;

const formatCurrency = (value, digits = 2) =>
  `N$ ${Number(value || 0).toLocaleString('en-NA', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

const STATS = [
  { label: 'Pre-approved Limit', value: 'N$ 5,000', note: 'Available to borrow today' },
  { label: 'Active Loan Balance', value: 'N$ 3,200', note: 'Currently outstanding' },
  { label: 'Next Payment', value: 'N$ 240.00', note: 'Due Oct 12, 2024' },
  { label: 'Total Repaid', value: 'N$ 1,800', note: 'Lifetime repayments' },
  { label: 'Applications', value: '3', note: 'Submitted this year' },
  { label: 'Approval Rate', value: '100%', note: 'Last 12 months' },
];

const NOMINEES_STORAGE_KEY = 'instant-path-nominees';
const ISSUES_STORAGE_KEY = 'instant-path-issues';

const ISSUE_TYPES = [
  'Login Problem',
  'Payment Issue',
  'Application Error',
  'Account Access',
  'Document Upload',
  'Loan Calculator',
  'Other',
];

const loadNominees = () => {
  try {
    const saved = localStorage.getItem(NOMINEES_STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // ignore invalid storage
  }

  return [];
};

const loadIssues = () => {
  try {
    const saved = localStorage.getItem(ISSUES_STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // ignore invalid storage
  }

  return [];
};

const createNomineeId = (name) =>
  `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

function DashboardPage({ userName = 'Alex Rivera' }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loanAmount, setLoanAmount] = useState('');
  const [repaymentTerm, setRepaymentTerm] = useState('3');
  const [emergencyNote, setEmergencyNote] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [nominees, setNominees] = useState(loadNominees);
  const [showNominateForm, setShowNominateForm] = useState(false);
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeTown, setNomineeTown] = useState('');
  const [nomineeReason, setNomineeReason] = useState('');
  const [communityMessage, setCommunityMessage] = useState('');
  const [issues, setIssues] = useState(loadIssues);
  const [issueType, setIssueType] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueImage, setIssueImage] = useState('');
  const [issueImageName, setIssueImageName] = useState('');
  const [issueMessage, setIssueMessage] = useState('');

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

  const myNominees = useMemo(
    () =>
      nominees
        .filter((nominee) => nominee.nominatedBy === userName)
        .sort((a, b) => new Date(b.nominatedAt) - new Date(a.nominatedAt)),
    [nominees, userName]
  );

  const myIssues = useMemo(
    () =>
      issues
        .filter((issue) => issue.reportedBy === userName)
        .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt)),
    [issues, userName]
  );

  useEffect(() => {
    localStorage.setItem(NOMINEES_STORAGE_KEY, JSON.stringify(nominees));
  }, [nominees]);

  useEffect(() => {
    localStorage.setItem(ISSUES_STORAGE_KEY, JSON.stringify(issues));
  }, [issues]);

  const handleNominate = (event) => {
    event.preventDefault();

    if (!nomineeName.trim() || !nomineeTown.trim() || !nomineeReason.trim()) {
      setCommunityMessage('Please complete all nomination fields.');
      return;
    }

    const newNominee = {
      id: createNomineeId(nomineeName),
      name: nomineeName.trim(),
      town: nomineeTown.trim(),
      reason: nomineeReason.trim(),
      nominatedBy: userName,
      nominatedAt: new Date().toISOString(),
    };

    setNominees((current) => [...current, newNominee]);
    setNomineeName('');
    setNomineeTown('');
    setNomineeReason('');
    setShowNominateForm(false);
    setCommunityMessage(`${newNominee.name} has been added to your nominations.`);
  };

  const formatNominationDate = (value) =>
    new Date(value).toLocaleDateString('en-NA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  const handleIssueImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setIssueImage('');
      setIssueImageName('');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setIssueMessage('Please upload an image file only.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setIssueImage(String(reader.result));
      setIssueImageName(file.name);
      setIssueMessage('');
    };
    reader.readAsDataURL(file);
  };

  const handleIssueSubmit = (event) => {
    event.preventDefault();

    if (!issueType) {
      setIssueMessage('Please select an issue type.');
      return;
    }

    if (!issueDescription.trim()) {
      setIssueMessage('Please describe the issue.');
      return;
    }

    const newIssue = {
      id: `issue-${Date.now()}`,
      issueType,
      description: issueDescription.trim(),
      image: issueImage || null,
      imageName: issueImageName || null,
      reportedBy: userName,
      reportedAt: new Date().toISOString(),
      status: 'Submitted',
    };

    setIssues((current) => [...current, newIssue]);
    setIssueType('');
    setIssueDescription('');
    setIssueImage('');
    setIssueImageName('');
    setIssueMessage('Your issue has been submitted. Our support team will review it shortly.');
  };

  const handleLogout = () => {
    navigate('/login', { replace: true });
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
          <div>
            <strong>{userName}</strong>
            <span>Tier 2 Member</span>
          </div>
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80"
            alt=""
          />
        </div>
      </header>

      <main className="dashboard-main">
        {activeTab === 'dashboard' && (
          <>
            <section className="welcome-card welcome-card--full">
              <div className="welcome-copy">
                <h1>Welcome back, {firstName}.</h1>
                <p>
                  Your last application was approved in 4 minutes. You currently have a
                  pre-approved limit of <strong>N$ 5,000</strong>.
                </p>

                <div className="status-row">
                  <div className="status-pill status-pill--success">
                    <span>Current Status</span>
                    <strong>Active Loan</strong>
                  </div>
                  <div className="status-pill">
                    <span>Credit Used</span>
                    <strong>64% of limit</strong>
                  </div>
                  <div className="status-pill">
                    <span>Next Payment</span>
                    <strong>N$ 240.00 due Oct 12</strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="stats-section">
              <div className="section-head">
                <h2>Your Statistics</h2>
                <p>A quick overview of your account activity and loan performance.</p>
              </div>

              <div className="stats-grid">
                {STATS.map((item) => (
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
          <section className="application-card">
            <div className="application-head">
              <div>
                <h2>New Loan Application</h2>
                <p>Complete your details to receive an instant decision.</p>
              </div>

              <div className="stepper">
                <div className="step is-active">
                  <span>1</span>
                  Details
                </div>
                <div className="step-line" />
                <div className="step">
                  <span>2</span>
                  Docs
                </div>
                <div className="step-line" />
                <div className="step">
                  <span>3</span>
                  Review
                </div>
              </div>
            </div>

            <form className="application-form">
              <div className="form-grid">
                <label>
                  Loan Amount Requested (N$)
                  <input
                    type="number"
                    min="500"
                    max="50000"
                    placeholder="e.g. 5000"
                    value={loanAmount}
                    onChange={(event) => setLoanAmount(event.target.value)}
                  />
                </label>

                <label>
                  Repayment Term
                  <select
                    value={repaymentTerm}
                    onChange={(event) => setRepaymentTerm(event.target.value)}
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
                      />
                    </label>

                    <label className="upload-box">
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png" />
                      <span>Emergency Support Doc</span>
                      <small>Upload supporting document (PDF or image)</small>
                    </label>
                  </div>
                )}
              </div>

              <div className="docs-section">
                <p className="docs-label">Standard Documentation</p>
                <div className="docs-grid">
                  <label className="doc-card">
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" />
                    <span className="doc-icon" aria-hidden="true">🪪</span>
                    <strong>Identity Document</strong>
                    <span>Passport or Driver&apos;s License</span>
                  </label>

                  <label className="doc-card">
                    <input type="file" accept=".pdf" />
                    <span className="doc-icon" aria-hidden="true">🏦</span>
                    <strong>Bank Statement</strong>
                    <span>Last 3 months (PDF)</span>
                  </label>

                  <label className="doc-card">
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" />
                    <span className="doc-icon" aria-hidden="true">📄</span>
                    <strong>Latest Payslip</strong>
                    <span>Proof of income</span>
                  </label>
                </div>
              </div>

              <div className="application-actions">
                <button className="btn-secondary" type="button">
                  Save Draft
                </button>
                <button className="btn-primary" type="submit">
                  Calculate &amp; Submit
                </button>
              </div>
            </form>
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
                    />
                  </label>

                  <button className="btn-primary" type="submit">
                    Submit Nomination
                  </button>
                </form>
              </article>
            )}

            <section className="nominees-list">
              <div className="section-head">
                <h3>Your Nominations</h3>
                <p>
                  {myNominees.length === 0
                    ? 'You have not nominated anyone yet.'
                    : `${myNominees.length} nomination${myNominees.length === 1 ? '' : 's'} submitted by you.`}
                </p>
              </div>

              {myNominees.length === 0 ? (
                <article className="nominee-empty">
                  <p>Use the nomination form above to recommend a community member.</p>
                </article>
              ) : (
                <div className="nominees-grid">
                  {myNominees.map((nominee) => (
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
                        <span className="nominee-status">Submitted</span>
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
                  />
                </label>

                <label className="upload-box" htmlFor="issue-image">
                  <input
                    id="issue-image"
                    type="file"
                    accept="image/*"
                    onChange={handleIssueImageChange}
                  />
                  <span>Optional Image</span>
                  <small>
                    {issueImageName || 'Attach a screenshot or photo (optional)'}
                  </small>
                </label>

                {issueImage && (
                  <div className="issue-image-preview">
                    <img src={issueImage} alt="Issue attachment preview" />
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setIssueImage('');
                        setIssueImageName('');
                      }}
                    >
                      Remove Image
                    </button>
                  </div>
                )}

                <button className="btn-primary" type="submit">
                  Submit Issue
                </button>
              </form>
            </article>

            <section className="issues-list">
              <div className="section-head">
                <h3>Your Reported Issues</h3>
                <p>
                  {myIssues.length === 0
                    ? 'You have not reported any issues yet.'
                    : `${myIssues.length} issue${myIssues.length === 1 ? '' : 's'} submitted by you.`}
                </p>
              </div>

              {myIssues.length === 0 ? (
                <article className="nominee-empty">
                  <p>Submitted issues will appear here for your reference.</p>
                </article>
              ) : (
                <div className="issues-grid">
                  {myIssues.map((issue) => (
                    <article key={issue.id} className="issue-card">
                      <div className="issue-card-head">
                        <strong>{issue.issueType}</strong>
                        <span className="nominee-status">{issue.status}</span>
                      </div>
                      <p className="nominee-reason">{issue.description}</p>
                      {issue.image && (
                        <img
                          className="issue-card-image"
                          src={issue.image}
                          alt={issue.imageName || 'Issue attachment'}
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

      <button type="button" className="dashboard-logout" onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
}

export default DashboardPage;
