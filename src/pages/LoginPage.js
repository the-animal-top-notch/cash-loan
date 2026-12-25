import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { LOGIN_INFO } from '../components/AuthShell';
import * as authApi from '../api/auth';
import { getApiErrorMessage, saveAuth } from '../services/authStorage';

function LoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!authApi.isValidPhone(phone)) {
      setFormError(authApi.PHONE_FORMAT_MESSAGE);
      return;
    }

    setFormError('');
    setIsLoading(true);

    try {
      const response = await authApi.login(phone, password);
      saveAuth(response.data.token, response.data.user, response.data.refreshToken);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to sign in. Check your phone number and password.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      infoTitle={LOGIN_INFO.title}
      infoSubtitle={LOGIN_INFO.subtitle}
      features={LOGIN_INFO.features}
    >
      <div className="auth-card">
        <div className="auth-tabs">
          <span className="auth-tab is-active">Account Login</span>
          <Link to="/signup" className="auth-tab">New Registration</Link>
        </div>

        <h2>Welcome back</h2>
        <p className="auth-card-sub">Sign in with your phone number and password to continue your application.</p>

        {formError && <p className="auth-error">{formError}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="phone">Phone Number</label>
          <div className="auth-input-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="17" r="1" fill="currentColor" />
            </svg>
            <input
              id="phone"
              type="tel"
              placeholder="Enter your cellphone number"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              required
              disabled={isLoading}
            />
          </div>

          <label htmlFor="password">Password</label>
          <div className="auth-input-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              disabled={isLoading}
            />
          </div>

          <div className="auth-forgot-row">
            <Link to="/forgot-password" className="auth-forgot-link">
              Forgot Password?
            </Link>
          </div>

          <button className="auth-submit" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing In...' : 'Sign In'}
            {!isLoading && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <p className="auth-switch">
          Don&apos;t have an account?{' '}
          <Link to="/signup">Create one with phone verification</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default LoginPage;
