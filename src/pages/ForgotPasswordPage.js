import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { FORGOT_PASSWORD_INFO } from '../components/AuthShell';
import * as authApi from '../api/auth';
import { getApiErrorMessage } from '../services/authStorage';
import { getSiteStatus } from '../api/public';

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
  const [isLoading, setIsLoading] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  useEffect(() => {
    let cancelled = false;

    getSiteStatus()
      .then((response) => {
        if (!cancelled && response.data?.maintenanceMode) {
          setMaintenanceMessage(
            response.data.message || "The site is under maintenance. Please contact us on What's App."
          );
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRequestReset = async (event) => {
    event.preventDefault();

    if (!phone.trim()) {
      setFormError('Please enter your phone number.');
      return;
    }

    if (!authApi.isValidPhone(phone)) {
      setFormError(authApi.PHONE_FORMAT_MESSAGE);
      return;
    }

    setFormError('');
    setFormMessage('');
    setIsLoading(true);

    try {
      await authApi.forgotPassword(phone);
      setOtp(Array(OTP_LENGTH).fill(''));
      setStep('otp');
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to send reset code.'));
    } finally {
      setIsLoading(false);
    }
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

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    const code = otp.join('');

    if (code.length !== OTP_LENGTH) {
      setFormError('Please enter the full 6-digit code.');
      return;
    }

    setFormError('');
    setIsLoading(true);

    try {
      await authApi.verifyOtp(phone, code, 'password_reset');
      setStep('reset');
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Invalid or expired verification code.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setFormError('');
    setFormMessage('');
    setIsLoading(true);

    try {
      await authApi.resetPassword(phone, otp.join(''), password);
      setFormMessage('Your password has been updated. You can now sign in.');
      setTimeout(() => {
        navigate('/login');
      }, 1200);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to reset your password.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setFormError('');
    setIsLoading(true);

    try {
      await authApi.forgotPassword(phone);
      setOtp(Array(OTP_LENGTH).fill(''));
      otpRefs.current[0]?.focus();
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to resend reset code.'));
    } finally {
      setIsLoading(false);
    }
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

        {(maintenanceMessage || formError) && (
          <p className="auth-error">{maintenanceMessage || formError}</p>
        )}
        {formMessage && !maintenanceMessage && <p className="auth-success">{formMessage}</p>}

        {step === 'request' && !maintenanceMessage && (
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
                  placeholder="Enter your cellphone number"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  required
                  disabled={isLoading}
                />
              </div>

              <button className="auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Sending Code...' : 'Send Reset Code'}
                {!isLoading && <span aria-hidden="true">→</span>}
              </button>
            </form>
          </>
        )}

        {step === 'otp' && !maintenanceMessage && (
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
                    disabled={isLoading}
                  />
                ))}
              </div>

              <button className="auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Verifying...' : 'Verify Code'}
                {!isLoading && <span aria-hidden="true">→</span>}
              </button>

              <button
                className="auth-link-btn"
                type="button"
                onClick={handleResendCode}
                disabled={isLoading}
              >
                Resend code
              </button>

              <button
                className="auth-link-btn"
                type="button"
                onClick={() => {
                  setFormError('');
                  setStep('request');
                }}
                disabled={isLoading}
              >
                Change phone number
              </button>
            </form>
          </>
        )}

        {step === 'reset' && !maintenanceMessage && (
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
                  placeholder="Create a new password (min. 8 characters)"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  disabled={isLoading}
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
                  disabled={isLoading}
                />
              </div>

              <button className="auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Updating Password...' : 'Update Password'}
                {!isLoading && <span aria-hidden="true">→</span>}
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
