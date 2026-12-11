import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Bot,
  ChartColumn,
  CircleHelp,
  Cpu,
  EyeOff,
  Gauge,
  Lightbulb,
  Plug,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageSwitcher, useI18n } from '../i18n/index.jsx';
import { DemoBadge, Logo } from '../components/ui.jsx';
import { fmtDh, fmtKwh } from '../utils/format.js';
import { DEMO } from './Auth.jsx';

const PROBLEMS = [EyeOff, CircleHelp, TrendingUp, Lightbulb];
const FEATURES = [Gauge, Plug, Sparkles, Lightbulb, Wallet, BellRing];
const TODAY = [ChartColumn, Sparkles, Lightbulb, Receipt];
const TOMORROW = [Plug, Gauge, Cpu, Bot];

export default function Landing() {
  const { user, login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const tryDemo = async () => {
    if (user) return navigate('/app');
    setBusy(true);
    setErr('');
    try {
      await login(DEMO.email, DEMO.password);
      navigate('/app');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" aria-label={t('layout.home')}>
          <Logo />
        </Link>
        <nav className="landing-links hide-mobile">
          <a href="#probleme">{t('land.nav.problem')}</a>
          <a href="#solution">{t('land.nav.solution')}</a>
          <a href="#fonctionnement">{t('land.nav.how')}</a>
        </nav>
        <div className="landing-cta">
          <LanguageSwitcher />
          {user ? (
            <Link className="btn btn-primary" to="/app">
              {t('land.myDashboard')} <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost hide-mobile" to="/connexion">
                {t('land.login')}
              </Link>
              <Link className="btn btn-primary" to="/inscription">
                {t('land.signup')}
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-text">
          <DemoBadge />
          <h1>
            {t('land.hero.title1')}
            <br />
            <span className="grad">{t('land.hero.title2')}</span>
          </h1>
          <p className="hero-sub">{t('land.hero.sub')}</p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={tryDemo} disabled={busy}>
              {busy ? t('land.hero.opening') : user ? t('land.hero.open') : t('land.hero.try')} <ArrowRight size={18} />
            </button>
            <a className="btn btn-ghost btn-lg" href="#solution">
              {t('land.hero.discover')}
            </a>
          </div>
          {err && (
            <p className="form-error" role="alert">
              {err}
            </p>
          )}
          <p className="hero-note">
            <ShieldCheck size={16} aria-hidden="true" /> {t('land.hero.note')}
          </p>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="mock">
            <div className="mock-head">
              <span>{t('land.mock.month')}</span>
              <DemoBadge compact />
            </div>
            <div className="mock-kpis">
              <div>
                <small>{t('land.mock.consumption')}</small>
                <strong dir="ltr">{fmtKwh(248, 0)}</strong>
              </div>
              <div>
                <small>{t('land.mock.cost')}</small>
                <strong>{fmtDh(290)}</strong>
              </div>
              <div>
                <small>{t('land.mock.savings')}</small>
                <strong className="pos">−{fmtDh(42)}</strong>
              </div>
            </div>
            <div className="mock-bars" dir="ltr">
              {[42, 55, 48, 61, 52, 58, 50, 63, 57, 54, 88, 92, 95, 60].map((h, i) => (
                <span key={i} style={{ height: `${h}%` }} className={i >= 10 && i <= 12 ? 'hot' : ''} />
              ))}
            </div>
            <div className="mock-alert">
              <BellRing size={16} />
              <span>
                <strong>{t('land.mock.alertDevice')}</strong> {t('land.mock.alertText')}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="probleme">
        <p className="eyebrow">{t('land.problem.eyebrow')}</p>
        <h2 className="section-title">{t('land.problem.title')}</h2>
        <div className="grid-4">
          {PROBLEMS.map((Icon, i) => (
            <article key={i} className="feature">
              <span className="feature-icon warn">
                <Icon size={20} />
              </span>
              <h3>{t(`land.p${i + 1}.title`)}</h3>
              <p>{t(`land.p${i + 1}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="solution">
        <p className="eyebrow">{t('land.solution.eyebrow')}</p>
        <h2 className="section-title">{t('land.solution.title')}</h2>
        <p className="section-sub">{t('land.solution.sub')}</p>
        <div className="grid-3">
          {FEATURES.map((Icon, i) => (
            <article key={i} className="feature">
              <span className="feature-icon">
                <Icon size={20} />
              </span>
              <h3>{t(`land.f${i + 1}.title`)}</h3>
              <p>{t(`land.f${i + 1}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="fonctionnement">
        <p className="eyebrow">{t('land.how.eyebrow')}</p>
        <h2 className="section-title">{t('land.how.title')}</h2>
        <div className="steps">
          {[1, 2, 3].map((n) => (
            <article key={n} className="step">
              <span className="step-n">0{n}</span>
              <h3>{t(`land.s${n}.title`)}</h3>
              <p>{t(`land.s${n}.text`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="roadmap">
          <div>
            <p className="eyebrow">{t('land.today.eyebrow')}</p>
            <ul className="check-list">
              {TODAY.map((Icon, i) => (
                <li key={i}>
                  <Icon size={16} /> {t(`land.today.${i + 1}`)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow">{t('land.tomorrow.eyebrow')}</p>
            <ul className="check-list future">
              {TOMORROW.map((Icon, i) => (
                <li key={i}>
                  <Icon size={16} /> {t(`land.tomorrow.${i + 1}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section cta-band">
        <h2>{t('land.cta.title')}</h2>
        <p>{t('land.cta.text')}</p>
        <button className="btn btn-primary btn-lg" onClick={tryDemo} disabled={busy}>
          {busy ? t('land.hero.opening') : t('land.cta.button')} <ArrowRight size={18} />
        </button>
      </section>

      <footer className="landing-foot">
        <Logo size={24} />
        <p>{t('land.footer.tagline')}</p>
        <p className="muted">{t('land.footer.note')}</p>
      </footer>
    </div>
  );
}
