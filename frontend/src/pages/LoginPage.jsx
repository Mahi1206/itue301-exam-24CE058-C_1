import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{10}$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const validateForm = () => {
    const errors = {};
    if (mode === 'register') {
      if (!name.trim() || name.trim().length < 2) {
        errors.name = 'Please enter your full name (at least 2 characters).';
      }
      if (!PHONE_REGEX.test(phone.trim())) {
        errors.phone = 'Phone number must be exactly 10 digits.';
      }
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password || (mode === 'register' && password.length < 6)) {
      errors.password =
        mode === 'register'
          ? 'Password must be at least 6 characters.'
          : 'Password is required.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setMode('login');
    setError('');
    setFieldErrors({});
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!validateForm()) return;

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            phone: phone.trim(),
          }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || 'Registration failed');
        }

        setSuccessMsg('Patient account created! Please log in below.');
        setMode('login');
        setPassword('');
        setFieldErrors({});
      } else {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || 'Login failed');
        }

        login(data.user, data.token);
        if (data.user?.role === 'doctor') {
          navigate('/doctor');
        } else {
          navigate('/my-appointments');
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card form-card">
        <div className="tabs">
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setMode('login');
              setError('');
              setFieldErrors({});
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
              setFieldErrors({});
            }}
          >
            Patient Register
          </button>
        </div>

        <h2 style={{ marginBottom: '0.25rem' }}>
          {mode === 'login'
            ? 'Welcome to MediSlot Clinic'
            : 'Create Patient Account'}
        </h2>
        <p className="page-subtitle" style={{ marginBottom: '1.1rem' }}>
          {mode === 'login'
            ? 'Sign in as a Patient to book & track visits, or as a Doctor to manage clinic status.'
            : 'New registrations are created as Patient accounts.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  className={fieldErrors.name ? 'input-error' : ''}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Enter your full name"
                />
                {fieldErrors.name && (
                  <div className="field-error">{fieldErrors.name}</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  maxLength={10}
                  className={fieldErrors.phone ? 'input-error' : ''}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((p) => ({ ...p, phone: '' }));
                  }}
                  placeholder="9876543210"
                />
                {fieldErrors.phone && (
                  <div className="field-error">{fieldErrors.phone}</div>
                )}
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className={fieldErrors.email ? 'input-error' : ''}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((p) => ({ ...p, email: '' }));
              }}
              placeholder="you@example.com"
            />
            {fieldErrors.email && (
              <div className="field-error">{fieldErrors.email}</div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className={fieldErrors.password ? 'input-error' : ''}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              placeholder="Enter password"
            />
            {fieldErrors.password && (
              <div className="field-error">{fieldErrors.password}</div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login'
                : 'Register'}
          </button>
        </form>

        <div className="demo-box">
          <strong>Quick Fill Demo Accounts:</strong>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('patient@medislot.com', 'Patient@123')}
            >
              Patient Demo
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('doctor@medislot.com', 'Doctor@123')}
            >
              Doctor Demo
            </button>
          </div>
          <div style={{ marginTop: '0.5rem' }}>
            Patient: <code>patient@medislot.com</code> / <code>Patient@123</code>
            <br />
            Doctor: <code>doctor@medislot.com</code> / <code>Doctor@123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
