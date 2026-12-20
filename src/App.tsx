import { useCallback, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { useDashboardData } from './hooks/useDashboardData';
import { useToast } from './hooks/useToast';
import { BackupPage } from './pages/BackupPage';
import { CardsPage } from './pages/CardsPage';
import { DashboardPage } from './pages/DashboardPage';
import { GroupsPage } from './pages/GroupsPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { MembersPage } from './pages/MembersPage';
import { ReportsPage } from './pages/ReportsPage';
import { ScanPage } from './pages/ScanPage';
import { SettingsPage } from './pages/SettingsPage';
import { isAdminConfigured, isSessionActive, logoutAdmin } from './services/authService';
import { loadSettings } from './services/storageService';
import type { NavRoute } from './types';

export default function App() {
  const [authenticated, setAuthenticated] = useState<boolean>(
    () => isAdminConfigured() && isSessionActive()
  );
  const [adminUsername, setAdminUsername] = useState<string>(
    () => loadSettings().adminUsername
  );
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const { data, loading, error, refresh } = useDashboardData();
  const { toasts, show, dismiss } = useToast();

  const handleAuthenticated = useCallback(() => {
    setAdminUsername(loadSettings().adminUsername);
    setAuthenticated(true);
    setActiveRoute('dashboard');
    void refresh();
    show('success', 'Berhasil masuk', 'Selamat datang di aplikasi absensi HADIRIN.');
  }, [refresh, show]);

  const handleLogout = useCallback(() => {
    logoutAdmin();
    setAuthenticated(false);
    setActiveRoute('dashboard');
    show('info', 'Berhasil logout', 'Sesi administrator lokal telah diakhiri.');
  }, [show]);

  const handleSettingsUpdated = useCallback(() => {
    setAdminUsername(loadSettings().adminUsername);
  }, []);

  const handleNavigate = useCallback(
    (route: NavRoute) => {
      setActiveRoute(route);
      if (route === 'dashboard') {
        void refresh();
      }
    },
    [refresh]
  );

  const handleRefreshDashboard = useCallback(async () => {
    await refresh();
    show('info', 'Data diperbarui', 'Statistik dibaca ulang dari database IndexedDB.');
  }, [refresh, show]);

  const handleDataChanged = useCallback(() => {
    void refresh();
  }, [refresh]);

  if (!authenticated) {
    return (
      <>
        <LoginPage onAuthenticated={handleAuthenticated} />
        <ToastContainer toasts={toasts} onDismiss={dismiss} />
      </>
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return (
          <DashboardPage
            data={data}
            loading={loading}
            error={error}
            onNavigate={handleNavigate}
            onRetry={() => void refresh()}
          />
        );
      case 'scan':
        return (
          <ScanPage
            onNotify={show}
            onDataChanged={handleDataChanged}
          />
        );
      case 'groups':
        return (
          <GroupsPage
            onNotify={show}
            onDataChanged={handleDataChanged}
          />
        );
      case 'members':
        return (
          <MembersPage
            onNotify={show}
            onDataChanged={handleDataChanged}
            onGoToGroups={() => handleNavigate('groups')}
          />
        );
      case 'history':
        return <HistoryPage onGoToReports={() => handleNavigate('reports')} />;
      case 'reports':
        return <ReportsPage onNotify={show} />;
      case 'cards':
        return <CardsPage onNotify={show} />;
      case 'backup':
        return (
          <BackupPage
            onNotify={show}
            onDataChanged={handleDataChanged}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            onNotify={show}
            onSettingsUpdated={handleSettingsUpdated}
            onLogout={handleLogout}
          />
        );
    }
  };

  return (
    <>
      <AppShell
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onRefreshDashboard={() => void handleRefreshDashboard()}
        refreshingDashboard={loading}
        adminUsername={adminUsername}
        onLogout={handleLogout}
      >
        {renderPage()}
      </AppShell>

      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
