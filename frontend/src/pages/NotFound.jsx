import { Link } from 'react-router-dom';
import { Logo } from '../components/ui.jsx';
import { useI18n } from '../i18n/index.jsx';

export default function NotFound({ inApp = false }) {
  const { t } = useI18n();
  return (
    <div className={inApp ? 'state' : 'auth-page'}>
      <div className="auth-card" style={{ textAlign: 'center' }}>
        {!inApp && <Logo />}
        <h1 style={{ marginTop: 16 }}>{t('nf.title')}</h1>
        <p className="muted">{t('nf.text')}</p>
        <Link className="btn btn-primary" to={inApp ? '/app' : '/'}>
          {inApp ? t('nf.backApp') : t('nf.back')}
        </Link>
      </div>
    </div>
  );
}
