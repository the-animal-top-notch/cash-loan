import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { FORGOT_PASSWORD_INFO } from '../../components/AuthShell';
import * as adminApi from '../../api/admin';
import { getApiErrorMessage } from '../../services/authStorage';
import '../../Admin.css';

const OTP_LENGTH = 6;

function AdminForgotPasswordPage() {
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleRequestReset = async (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setFormError('Please enter your admin email.');
      return;
    }

    setFormError('');
    setFormMessage('');
    setIsLoading(true);

    try {
      await adminApi.adminForgotPassword(email.trim());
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
      await adminApi.adminVerifyResetOtp(email.trim(), code);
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
      await adminApi.adminResetPassword(email.trim(), otp.join(''), password);
      setFormMessage('Your admin password has been updated. You can now sign in.');
      setTimeout(() => {
        navigate('/admin/login');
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
      await adminApi.adminForgotPassword(email.trim());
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
      infoTitle="Admin Password Reset"
      infoSubtitle="Loan Verification Division"
      features={FORGOT_PASSWORD_INFO.features}
    >
      <div className="auth-card">
        <div className="auth-tabs">
          <span className="auth-tab is-active">Forgot Password</span>
        </div>

        {formError && <p className="auth-error">{formError}</p>}
        {formMessage && <p className="auth-success">{formMessage}</p>}

        {step === 'request' && (
          <>
            <h2>Reset admin password</h2>
            <p className="auth-card-sub">
              Enter your admin email and we&apos;ll send a 6-digit code to your registered phone.
            </p>

            <form className="auth-form" onSubmit={handleRequestReset}>
              <label htmlFor="admin-reset-email">Admin Email</label>
              <div className="auth-input-wrap">
                <input
                  id="admin-reset-email"
                  type="email"
                  placeholder="admin@gmail.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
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

        {step === 'otp' && (
          <>
            <h2>Enter verification code</h2>
            <p className="auth-card-sub">
              We sent a 6-digit code to the phone registered for <strong>{email}</strong>.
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
                Change email
              </button>
            </form>
          </>
        )}

        {step === 'reset' && (
          <>
            <h2>Create a new password</h2>
            <p className="auth-card-sub">Choose a new password for your admin account.</p>

            <form className="auth-form" onSubmit={handleResetPassword}>
              <label htmlFor="admin-new-password">New Password</label>
              <div className="auth-input-wrap">
                <input
                  id="admin-new-password"
                  type="password"
                  placeholder="Create a new password (min. 8 characters)"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="admin-confirm-password">Confirm Password</label>
              <div className="auth-input-wrap">
                <input
                  id="admin-confirm-password"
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
          <Link to="/admin/login">Back to admin login</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default AdminForgotPasswordPage;
