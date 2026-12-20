import { useState, type ReactNode } from 'react';
import type { NavRoute } from '../../types';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

interface AppShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onRefreshDashboard?: () => void;
  refreshingDashboard?: boolean;
  adminUsername: string;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  onRefreshDashboard,
  refreshingDashboard,
  adminUsername,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="print-shell min-h-screen flex bg-[#F8FAFC] text-[#1E293B]">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        adminUsername={adminUsername}
        onLogout={onLogout}
      />

      <div className="print-shell-body flex-1 flex flex-col min-w-0">
        <TopHeader
          activeRoute={activeRoute}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={onNavigate}
          onRefresh={onRefreshDashboard}
          refreshing={refreshingDashboard}
        />

        <main className="print-main flex-1 w-full max-w-[1200px] mx-auto px-4 py-6 lg:px-8 lg:py-8 pb-20 lg:pb-10">
          {children}
        </main>
      </div>

      <MobileNav activeRoute={activeRoute} onNavigate={onNavigate} />
    </div>
  );
}
