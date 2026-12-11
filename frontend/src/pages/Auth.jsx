import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, FlaskConical } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageSwitcher, useI18n } from '../i18n/index.jsx';
import { Logo } from '../components/ui.jsx';

export const DEMO = { email: 'demo@wattwise.ma', password: 'demo1234' };

function Field({ label, error, type = 'text', ...props }) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  const isPwd = type === 'password';
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-wrap">
        <input type={isPwd && show ? 'text' : type} aria-invalid={!!error} dir={type === 'email' || isPwd ? 'ltr' : 'auto'} {...props} />
        {isPwd && (
          <button type="button" className="input-icon" onClick={() => setShow((s) => !s)} aria-label={show ? t('auth.hidePwd') : t('auth.showPwd')}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

function AuthShell({ title, subtitle, children, footer }) {
  const { t } = useI18n();
  return (
    <div className="auth-page">
      <div className="hero-glow" aria-hidden="true" />
      <Link to="/" className="auth-back">
        <ArrowLeft size={16} /> {t('auth.home')}
      </Link>
      <LanguageSwitcher className="auth-lang" />
      <div className="auth-card">
        <Logo />
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
        <p className="auth-foot">{footer}</p>
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (creds) => {
    setBusy(true);
    setError('');
    try {
      await login(creds.email, creds.password);
      navigate(location.state?.from || '/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.login.title')}
      subtitle={t('auth.login.sub')}
      footer={
        <>
          {t('auth.login.noAccount')} <Link to="/inscription">{t('auth.login.create')}</Link>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(form);
        }}
        noValidate
      >
        <Field label={t('auth.email')} type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <Field label={t('auth.password')} type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy || !form.email || !form.password}>
          {busy ? t('auth.login.loading') : t('auth.login.submit')}
        </button>
      </form>
      <div className="divider">
        <span>{t('auth.or')}</span>
      </div>
      <button
        className="btn btn-ghost btn-block"
        onClick={() => {
          setForm(DEMO);
          submit(DEMO);
        }}
        disabled={busy}
      >
        <FlaskConical size={16} /> {t('auth.demo.button')}
      </button>
      <p className="hint">
        {t('auth.demo.hint')} <code dir="ltr">{DEMO.email}</code> / <code dir="ltr">{DEMO.password}</code>
      </p>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = t('auth.v.name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = t('auth.v.email');
    if (form.password.length < 6) errs.password = t('auth.v.password');
    if (form.confirm !== form.password) errs.confirm = t('auth.v.confirm');
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setError('');
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err.message);
      setErrors(err.details || {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.register.title')}
      subtitle={t('auth.register.sub')}
      footer={
        <>
          {t('auth.register.has')} <Link to="/connexion">{t('auth.register.login')}</Link>
        </>
      }
    >
      <form className="form" onSubmit={submit} noValidate>
        <Field label={t('auth.name')} autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label={t('auth.email')} type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label={t('auth.password')} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
        <Field label={t('auth.confirm')} type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? t('auth.register.loading') : t('auth.register.submit')}
        </button>
      </form>
    </AuthShell>
  );
}
