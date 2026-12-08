import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', {
        replace: true,
      });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        login(data.user, data.token);
        navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments');
      } else {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: { name, email, phone, password },
        });
        setSuccessMsg('Registration successful! You can now log in.');
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-container auth-wrapper">
      <div className="card auth-card">
        <h1>{mode === 'login' ? 'Sign In to MediSlot' : 'Patient Registration'}</h1>
        <p className="subtitle">
          {mode === 'login'
            ? 'Book clinic slots, track visits, and manage appointments.'
            : 'Create a patient account to start booking appointments.'}
        </p>

        <div className="tab-row">
          <button
            type="button"
            className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Neha Mehta"
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  required
                  pattern="[0-9]{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading
              ? 'Please wait…'
              : mode === 'login'
                ? 'Login'
                : 'Create Patient Account'}
          </button>
        </form>
      </div>
    </section>
  );
}
