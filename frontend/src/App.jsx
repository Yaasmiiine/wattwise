import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useI18n } from './i18n/index.jsx';
import Layout from './components/Layout.jsx';
import { Loader } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Register } from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Devices from './pages/Devices.jsx';
import Consumption from './pages/Consumption.jsx';
import Insights from './pages/Insights.jsx';
import Recommendations from './pages/Recommendations.jsx';
import Budget from './pages/Budget.jsx';
import NotFound from './pages/NotFound.jsx';

function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  const { t } = useI18n();
  if (!ready) return <Loader label={t('state.connecting')} />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  return children;
}

function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  const { t } = useI18n();
  if (!ready) return <Loader label={t('state.connecting')} />;
  if (user) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/connexion" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/inscription" element={<GuestOnly><Register /></GuestOnly>} />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="appareils" element={<Devices />} />
        <Route path="consommation" element={<Consumption />} />
        <Route path="insights" element={<Insights />} />
        <Route path="recommandations" element={<Recommendations />} />
        <Route path="budget" element={<Budget />} />
        <Route path="*" element={<NotFound inApp />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
