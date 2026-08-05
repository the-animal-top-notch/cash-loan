import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { LOGIN_INFO } from '../../components/AuthShell';
import * as adminApi from '../../api/admin';
import { getApiErrorMessage, saveAuth } from '../../services/authStorage';
import '../../Admin.css';

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setIsLoading(true);

    try {
      const response = await adminApi.adminLogin(email.trim(), password);
      saveAuth(response.data.token, response.data.user, response.data.refreshToken);
      navigate('/admin/dashboard', { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Invalid admin credentials.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      infoTitle="Admin Portal"
      infoSubtitle="Loan Verification Division"
      features={LOGIN_INFO.features}
    >
      <div className="auth-card">
        <h2>System Admin</h2>
        <p className="auth-card-sub">Sign in with your admin email and password.</p>

        {formError && <p className="auth-error">{formError}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="admin-email">Email</label>
          <div className="auth-input-wrap">
            <input
              id="admin-email"
              type="email"
              placeholder="admin@gmail.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
              disabled={isLoading}
            />
          </div>

          <label htmlFor="admin-password">Password</label>
          <div className="auth-input-wrap">
            <input
              id="admin-password"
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
            <Link to="/admin/forgot-password" className="auth-forgot-link">
              Forgot Password?
            </Link>
          </div>

          <button className="auth-submit" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing In...' : 'Sign In'}
            {!isLoading && <span aria-hidden="true">→</span>}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}

export default AdminLoginPage;
