import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { FORGOT_PASSWORD_INFO } from '../components/AuthShell';

const OTP_LENGTH = 6;

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  const [step, setStep] = useState('request');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleRequestReset = (event) => {
    event.preventDefault();

    if (!phone.trim()) {
      setFormError('Please enter your phone number.');
      return;
    }

    setFormError('');
    setFormMessage('');
    setOtp(Array(OTP_LENGTH).fill(''));
    setStep('otp');
  };

  const handleOtpChange = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const nextOtp = [...otp];
    nextOtp[index] = digit;
    setOtp(nextOtp);

    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = (event) => {
    event.preventDefault();
    const code = otp.join('');

    if (code.length !== OTP_LENGTH) {
      setFormError('Please enter the full 6-digit code.');
      return;
    }

    setFormError('');
    setStep('reset');
  };

  const handleResetPassword = (event) => {
    event.preventDefault();

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setFormError('');
    setFormMessage('Your password has been updated. You can now sign in.');
    setTimeout(() => {
      navigate('/login');
    }, 1200);
  };

  return (
    <AuthShell
      infoTitle={FORGOT_PASSWORD_INFO.title}
      infoSubtitle={FORGOT_PASSWORD_INFO.subtitle}
      features={FORGOT_PASSWORD_INFO.features}
    >
      <div className="auth-card">
        <div className="auth-tabs">
          <Link to="/login" className="auth-tab">
            Account Login
          </Link>
          <span className="auth-tab is-active">Forgot Password</span>
        </div>

        {formError && <p className="auth-error">{formError}</p>}
        {formMessage && <p className="auth-success">{formMessage}</p>}

        {step === 'request' && (
          <>
            <h2>Forgot your password?</h2>
            <p className="auth-card-sub">
              Enter your registered phone number and we&apos;ll send a 6-digit reset code.
            </p>

            <form className="auth-form" onSubmit={handleRequestReset}>
              <label htmlFor="reset-phone">Phone Number</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="17" r="1" fill="currentColor" />
                </svg>
                <input
                  id="reset-phone"
                  type="tel"
                  placeholder="+264 81 000 0000"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  required
                />
              </div>

              <button className="auth-submit" type="submit">
                Send Reset Code
                <span aria-hidden="true">→</span>
              </button>
            </form>
          </>
        )}

        {step === 'otp' && (
          <>
            <h2>Enter verification code</h2>
            <p className="auth-card-sub">
              We sent a 6-digit code to <strong>{phone.trim()}</strong>.
            </p>

            <form className="auth-form" onSubmit={handleVerifyOtp}>
              <label>One-Time Password</label>
              <div className="otp-grid" role="group" aria-label="6-digit verification code">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      otpRefs.current[index] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    className="otp-input"
                    value={digit}
                    onChange={(event) => handleOtpChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    aria-label={`Digit ${index + 1}`}
                    required
                  />
                ))}
              </div>

              <button className="auth-submit" type="submit">
                Verify Code
                <span aria-hidden="true">→</span>
              </button>

              <button
                className="auth-link-btn"
                type="button"
                onClick={() => {
                  setFormError('');
                  setStep('request');
                }}
              >
                Change phone number
              </button>
            </form>
          </>
        )}

        {step === 'reset' && (
          <>
            <h2>Create a new password</h2>
            <p className="auth-card-sub">
              Choose a new password for your Instant Path account.
            </p>

            <form className="auth-form" onSubmit={handleResetPassword}>
              <label htmlFor="new-password">New Password</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <input
                  id="new-password"
                  type="password"
                  placeholder="Create a new password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <label htmlFor="confirm-new-password">Confirm Password</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <input
                  id="confirm-new-password"
                  type="password"
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button className="auth-submit" type="submit">
                Update Password
                <span aria-hidden="true">→</span>
              </button>
            </form>
          </>
        )}

        <p className="auth-switch">
          Remember your password? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default ForgotPasswordPage;
