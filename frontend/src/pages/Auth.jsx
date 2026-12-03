import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, AlertCircle, Cross } from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';

export default function Auth({ register = false }) {
  const { login, lang } = useApp();
  const t = copy[lang] || copy.en;
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const endpoint = register ? '/auth/register' : '/auth/login';
      const payload = register
        ? form
        : { email: form.email, password: form.password };

      const { data } = await api.post(endpoint, payload);
      login(data.user, data.token);
      navigate('/scan');
    } catch (err) {
      const msg = err.response?.data?.message || t.authError;
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <div className="brand-icon" style={{ margin: '0 auto 12px', width: '44px', height: '44px' }}>
            <Cross size={26} />
          </div>
          <p style={{ fontWeight: 700, fontSize: '13px', color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            MedScan AI
          </p>
        </div>

        <h2>{register ? t.register : t.signIn}</h2>

        <form onSubmit={handleSubmit}>
          {register && (
            <div className="form-group">
              <label>{t.fullName}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aayush Varshney"
              />
            </div>
          )}

          <div className="form-group">
            <label>{t.email}</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
            />
          </div>

          <div className="form-group">
            <label>{t.password}</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="alert-error">
              <AlertCircle size={16} style={{ display: 'inline', marginRight: '6px' }} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={busy}>
            {busy ? (
              <>
                <div className="spinner" />
                <span>Please wait...</span>
              </>
            ) : register ? (
              <>
                <UserPlus size={16} />
                <span>{t.register}</span>
              </>
            ) : (
              <>
                <LogIn size={16} />
                <span>{t.signIn}</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            {register ? t.hasAccount : t.noAccount}{' '}
            <Link to={register ? '/login' : '/register'}>
              {register ? t.signIn : t.register}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
