import { Link } from 'react-router-dom';
import logo from '../assets/instant path.png';
import '../Auth.css';

const FEATURE_ICONS = {
  processing: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  privacy: (
    <svg viewBox="0 0 24 24">
      <path
        d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  approval: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 12l2.5 2.5L16 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  repayment: (
    <svg viewBox="0 0 24 24">
      <rect x="4" y="5" width="16" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 9h8M8 13h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  dashboard: (
    <svg viewBox="0 0 24 24">
      <rect x="3" y="3" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="13" y="3" width="8" height="5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="13" y="10" width="8" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="3" y="13" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24">
      <rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="17" r="1" fill="currentColor" />
    </svg>
  ),
  profile: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 24 24">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
};

export const SIGNUP_INFO = {
  title: 'Register in Minutes.',
  subtitle:
    'Create your account in three simple steps — phone verification, OTP confirmation, and basic profile setup.',
  features: [
    {
      icon: 'phone',
      title: 'Phone Verification',
      description: 'Enter your Namibian number and confirm ownership with a 6-digit code sent to your phone.',
      active: true,
    },
    {
      icon: 'profile',
      title: 'Guided Profile Setup',
      description: 'Add your name, region, town, and login details in one guided registration step.',
    },
    {
      icon: 'privacy',
      title: 'Secure Registration',
      description: 'Your personal information is encrypted with 256-bit security protocols from sign-up.',
    },
  ],
};

export const LOGIN_INFO = {
  title: 'Welcome Back to Instant Path.',
  subtitle:
    'Sign in to track your loans, review repayments, and apply for new funds from one secure dashboard.',
  features: [
    {
      icon: 'approval',
      title: '24-Hour Approval',
      description: 'Most applications are reviewed within 24 hours, so funds reach you when you need them.',
      active: true,
    },
    {
      icon: 'repayment',
      title: 'Transparent Repayment',
      description: 'Choose 1, 2, or 3 month terms with upfront fees and a live repayment calculator.',
    },
    {
      icon: 'dashboard',
      title: 'Your Dashboard',
      description: 'Monitor balances, view repayment trends, and manage applications in one place.',
    },
  ],
};

export const FORGOT_PASSWORD_INFO = {
  title: 'Reset Your Password Securely.',
  subtitle:
    'Recover your account in three steps — verify your phone, confirm the reset code, and set a new password.',
  features: [
    {
      icon: 'phone',
      title: 'Phone Verification',
      description: 'Enter your registered phone number and we will send a 6-digit reset code by SMS.',
      active: true,
    },
    {
      icon: 'processing',
      title: 'OTP Confirmation',
      description: 'Enter the code sent to your phone to confirm you own the account before resetting.',
    },
    {
      icon: 'lock',
      title: 'New Password',
      description: 'Choose a new password and sign in again with your updated credentials.',
    },
  ],
};

function AuthShell({
  children,
  showInfo = true,
  infoTitle = SIGNUP_INFO.title,
  infoSubtitle = SIGNUP_INFO.subtitle,
  features = SIGNUP_INFO.features,
}) {
  return (
    <div className="auth-page">
      <div
        className="auth-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${logo})` }}
      />

      <header className="auth-header">
        <Link to="/" className="auth-brand">
          <img src={logo} alt="Instant Path" className="auth-logo" />
          <span>Instant Path</span>
        </Link>
      </header>

      <main className={`auth-main${showInfo ? '' : ' auth-main--centered'}`}>
        {showInfo && (
          <section className="auth-info">
            <h1>{infoTitle}</h1>
            <p>{infoSubtitle}</p>

            {features.map((feature) => (
              <div
                key={feature.title}
                className={`auth-feature${feature.active ? ' auth-feature--active' : ''}`}
              >
                <span className="auth-feature-icon" aria-hidden="true">
                  {FEATURE_ICONS[feature.icon]}
                </span>
                <div>
                  <strong>{feature.title}</strong>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="auth-card-wrap">{children}</section>
      </main>
    </div>
  );
}

export default AuthShell;
