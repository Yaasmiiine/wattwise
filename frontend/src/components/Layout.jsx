import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChartColumn, ChevronDown, LayoutDashboard, Lightbulb, LogOut, Menu, Plug, RotateCcw, Sparkles, Wallet, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageSwitcher, useI18n } from '../i18n/index.jsx';
import { api } from '../api/client.js';
import { DemoBadge, Logo, SegmentedControl } from './ui.jsx';
import { periodLabel } from '../utils/format.js';

export const NAV = [
  { to: '/app', key: 'dashboard', icon: LayoutDashboard, end: true, period: true },
  { to: '/app/appareils', key: 'devices', icon: Plug },
  { to: '/app/consommation', key: 'consumption', icon: ChartColumn, period: true },
  { to: '/app/insights', key: 'insights', icon: Sparkles },
  { to: '/app/recommandations', key: 'recs', icon: Lightbulb },
  { to: '/app/budget', key: 'budget', icon: Wallet },
];

const PERIOD_KEY = 'wattwise_period';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t, lang } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [period, setPeriodState] = useState(() => localStorage.getItem(PERIOD_KEY) || '30d');
  const [refreshKey, setRefreshKey] = useState(0);

  const setPeriod = (p) => {
    localStorage.setItem(PERIOD_KEY, p);
    setPeriodState(p);
  };

  const current = NAV.slice().sort((a, b) => b.to.length - a.to.length).find((n) => location.pathname.startsWith(n.to)) || NAV[0];
  const title = t(`title.${current.key}`);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    document.title = `${title} · WattWise`;
  }, [title]);

  const resetDemo = async () => {
    setMenu(false);
    if (!window.confirm(t('layout.resetConfirm'))) return;
    try {
      await api.resetDemo();
      setRefreshKey((k) => k + 1);
    } catch (e) {
      window.alert(e.message);
    }
  };

  const initials = (user?.name || '?')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label={t('layout.mainNav')}>
        <div className="sidebar-top">
          <NavLink to="/" className="sidebar-logo" aria-label={t('layout.home')}>
            <Logo />
          </NavLink>
          <button className="icon-btn only-mobile" onClick={() => setOpen(false)} aria-label={t('layout.closeMenu')}>
            <X size={20} />
          </button>
        </div>
        <nav className="nav">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} aria-hidden="true" />
              {t(`nav.${key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <LanguageSwitcher className="only-mobile-flex" />
          <DemoBadge />
          <p>{t('layout.footer')}</p>
        </div>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setOpen(true)} aria-label={t('layout.openMenu')}>
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <h1>{title}</h1>
            {current.period && <span className="topbar-period">{periodLabel(period)}</span>}
          </div>
          <div className="topbar-right">
            {current.period && (
              <SegmentedControl
                label={t('period.label')}
                value={period}
                onChange={setPeriod}
                options={['7d', '30d', '12m'].map((p) => ({ value: p, label: t(`period.short.${p}`) }))}
              />
            )}
            <LanguageSwitcher className="hide-mobile" />
            <DemoBadge compact />
            <div className="user-menu">
              <button className="user-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
                <span className="avatar">{initials}</span>
                <span className="user-name hide-mobile">{user?.name}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {menu && (
                <>
                  <div className="menu-backdrop" onClick={() => setMenu(false)} />
                  <div className="menu" role="menu">
                    <div className="menu-head">
                      <strong>{user?.name}</strong>
                      <span>{user?.email}</span>
                    </div>
                    <button role="menuitem" onClick={resetDemo}>
                      <RotateCcw size={16} aria-hidden="true" /> {t('layout.reset')}
                    </button>
                    <button
                      role="menuitem"
                      onClick={() => {
                        logout();
                        navigate('/');
                      }}
                    >
                      <LogOut size={16} aria-hidden="true" /> {t('layout.logout')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        {/* La clé inclut la langue : changer de langue recharge les données traduites par le serveur. */}
        <main className="content" key={`${refreshKey}-${lang}`}>
          <Outlet context={{ period, setPeriod }} />
        </main>
      </div>
    </div>
  );
}
