import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { LOGIN_INFO } from '../components/AuthShell';

function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();

    const displayName = username.trim() || 'Alex Rivera';

    navigate('/dashboard', {
      state: {
        userName: displayName.includes(' ')
          ? displayName
          : `${displayName.charAt(0).toUpperCase()}${displayName.slice(1)} Rivera`,
      },
    });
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
        <p className="auth-card-sub">Sign in with your username and password to continue your application.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="username">Username</label>
          <div className="auth-input-wrap">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              required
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
            />
          </div>

          <div className="auth-forgot-row">
            <Link to="/forgot-password" className="auth-forgot-link">
              Forgot Password?
            </Link>
          </div>

          <button className="auth-submit" type="submit">
            Sign In
            <span aria-hidden="true">→</span>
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
