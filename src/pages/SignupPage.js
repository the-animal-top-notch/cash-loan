import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell, { SIGNUP_INFO } from '../components/AuthShell';
import * as authApi from '../api/auth';
import { getApiErrorMessage, saveAuth } from '../services/authStorage';

const OTP_LENGTH = 6;

const REGION_TOWNS = {
  Erongo: ['Swakopmund', 'Walvis Bay', 'Omaruru', 'Karibib', 'Usakos', 'Henties Bay', 'Arandis'],
  Hardap: ['Mariental', 'Rehoboth', 'Aranos', 'Gibeon', 'Maltahöhe'],
  Karas: ['Keetmanshoop', 'Lüderitz', 'Oranjemund', 'Bethanie', 'Aus'],
  'Kavango East': ['Rundu', 'Divundu', 'Ndiyona'],
  'Kavango West': ['Nkurenkuru', 'Ruacana'],
  Khomas: ['Windhoek', 'Okahandja'],
  Kunene: ['Opuwo', 'Outjo', 'Khorixas', 'Kamanjab'],
  Ohangwena: ['Eenhana', 'Oshikango', 'Helao Nafidi'],
  Omaheke: ['Gobabis', 'Leonardville', 'Otjinene'],
  Omusati: ['Outapi', 'Oshikuku', 'Okahao'],
  Oshana: ['Oshakati', 'Ongwediva', 'Ondangwa'],
  Oshikoto: ['Tsumeb', 'Omuthiya', 'Oniipa'],
  Otjozondjupa: ['Otjiwarongo', 'Grootfontein', 'Okahandja', 'Otavi'],
  Zambezi: ['Katima Mulilo', 'Kongola', 'Bukalo'],
};

const NAMIBIAN_REGIONS = Object.keys(REGION_TOWNS);

function SignupPage() {
  const navigate = useNavigate();
  const otpRefs = useRef([]);

  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [age, setAge] = useState('');
  const [region, setRegion] = useState('');
  const [town, setTown] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const availableTowns = region ? REGION_TOWNS[region] : [];

  const handleRegionChange = (event) => {
    setRegion(event.target.value);
    setTown('');
    setFormError('');
  };

  const phoneTabActive = step === 'phone' || step === 'otp';
  const detailsTabActive = step === 'details';

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleSendCode = async (event) => {
    event.preventDefault();

    if (!phone.trim()) {
      setFormError('Please enter your phone number.');
      return;
    }

    setFormError('');
    setIsLoading(true);

    try {
      await authApi.sendOtp(phone, 'registration');
      setOtp(Array(OTP_LENGTH).fill(''));
      setStep('otp');
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to send verification code.'));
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
      await authApi.verifyOtp(phone, code, 'registration');
      setStep('details');
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Invalid or expired verification code.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    if (Number(age) < 18) {
      setFormError('You must be at least 18 years old.');
      return;
    }

    if (!region) {
      setFormError('Please select your region.');
      return;
    }

    if (!town) {
      setFormError('Please select your town.');
      return;
    }

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setFormError('');
    setIsLoading(true);

    try {
      const response = await authApi.register({
        phone,
        password,
        otp: otp.join(''),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        age: Number(age),
        region,
        town,
      });

      saveAuth(response.data.token, response.data.user, response.data.refreshToken);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to create your account.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setFormError('');
    setIsLoading(true);

    try {
      await authApi.sendOtp(phone, 'registration');
      setOtp(Array(OTP_LENGTH).fill(''));
      otpRefs.current[0]?.focus();
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to resend verification code.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      infoTitle={SIGNUP_INFO.title}
      infoSubtitle={SIGNUP_INFO.subtitle}
      features={SIGNUP_INFO.features}
    >
      <div className="auth-card">
        <div className="auth-tabs">
          <span className={`auth-tab${phoneTabActive ? ' is-active' : ''}`}>
            Phone Verification
          </span>
          <span className={`auth-tab${detailsTabActive ? ' is-active' : ''}${!detailsTabActive ? ' is-disabled' : ''}`}>
            Basic Information
          </span>
        </div>

        {formError && <p className="auth-error">{formError}</p>}

        {step === 'phone' && (
          <>
            <h2>Verify your cellphone</h2>
            <p className="auth-card-sub">
              We&apos;ll send a 6-digit code to verify your mobile device.
            </p>

            <form className="auth-form" onSubmit={handleSendCode}>
              <label htmlFor="phone">Phone Number</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="17" r="1" fill="currentColor" />
                </svg>
                <input
                  id="phone"
                  type="tel"
                  placeholder="0812081591 or 264812081591"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  required
                  disabled={isLoading}
                />
              </div>

              <button className="auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Sending Code...' : 'Send Code'}
                {!isLoading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <p className="auth-privacy">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
              Your number will never be used for marketing purposes.
            </p>
          </>
        )}

        {step === 'otp' && (
          <>
            <h2>Enter verification code</h2>
            <p className="auth-card-sub">
              We sent a 6-digit code to <strong>{phone}</strong>.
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
                  setStep('phone');
                }}
                disabled={isLoading}
              >
                Change phone number
              </button>
            </form>
          </>
        )}

        {step === 'details' && (
          <>
            <h2>Basic information</h2>
            <p className="auth-card-sub">
              Complete your profile to finish creating your account.
            </p>

            <form className="auth-form" onSubmit={handleRegister}>
              <label htmlFor="first-name">First Name</label>
              <div className="auth-input-wrap">
                <input
                  id="first-name"
                  type="text"
                  placeholder="Enter your first name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  autoComplete="given-name"
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="last-name">Last Name</label>
              <div className="auth-input-wrap">
                <input
                  id="last-name"
                  type="text"
                  placeholder="Enter your last name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  autoComplete="family-name"
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="verified-phone">Phone Number</label>
              <div className="auth-input-wrap auth-input-wrap--readonly">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="12" cy="17" r="1" fill="currentColor" />
                </svg>
                <input
                  id="verified-phone"
                  type="tel"
                  value={phone}
                  readOnly
                  aria-readonly="true"
                />
              </div>

              <label htmlFor="age">Age</label>
              <div className="auth-input-wrap">
                <input
                  id="age"
                  type="number"
                  min="18"
                  max="120"
                  placeholder="Enter your age"
                  value={age}
                  onChange={(event) => setAge(event.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="region">Region</label>
              <div className="auth-input-wrap">
                <select
                  id="region"
                  value={region}
                  onChange={handleRegionChange}
                  required
                  disabled={isLoading}
                >
                  <option value="">Select your region</option>
                  {NAMIBIAN_REGIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <label htmlFor="town">Town</label>
              <div className="auth-input-wrap">
                <select
                  id="town"
                  value={town}
                  onChange={(event) => setTown(event.target.value)}
                  required
                  disabled={!region || isLoading}
                >
                  <option value="">
                    {region ? 'Select your town' : 'Select a region first'}
                  </option>
                  {availableTowns.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <label htmlFor="signup-username">Username</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <input
                  id="signup-username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="signup-password">Password</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <input
                  id="signup-password"
                  type="password"
                  placeholder="Create a password (min. 8 characters)"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  disabled={isLoading}
                />
              </div>

              <label htmlFor="confirm-password">Confirm Password</label>
              <div className="auth-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
                <input
                  id="confirm-password"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                  disabled={isLoading}
                />
              </div>

              <button className="auth-submit" type="submit" disabled={isLoading}>
                {isLoading ? 'Creating Account...' : 'Create Account'}
                {!isLoading && <span aria-hidden="true">→</span>}
              </button>
            </form>
          </>
        )}

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default SignupPage;
