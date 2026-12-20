import {
  Archive,
  Clock,
  FileSpreadsheet,
  FolderKanban,
  IdCard,
  LayoutDashboard,
  LogOut,
  QrCode,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { NAV_ITEMS } from '../../constants/navigation';
import type { NavRoute } from '../../types';
import { cn } from '../../utils/cn';

const ROUTE_ICONS: Record<NavRoute, ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  scan: QrCode,
  members: Users,
  groups: FolderKanban,
  history: Clock,
  reports: FileSpreadsheet,
  cards: IdCard,
  backup: Archive,
  settings: Settings,
};

interface SidebarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  adminUsername: string;
  onLogout: () => void;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  adminUsername,
  onLogout,
}: SidebarProps) {
  const handleSelect = (route: NavRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-[#166534] text-white flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" />
          </span>
          <span className="text-lg font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0">
            HADIRIN
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#1E293B] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {NAV_ITEMS.filter((item) => item.id !== 'settings').map((item) => {
            const Icon = ROUTE_ICONS[item.id];
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left min-h-[40px]',
                  isActive
                    ? 'bg-[#166534]/10 text-[#166534]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]'
                )}
              >
                <Icon
                  className={cn(
                    'w-[18px] h-[18px] shrink-0',
                    isActive ? 'text-[#166534]' : 'text-slate-400'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="px-3 py-3 border-t border-slate-200 shrink-0">
        {NAV_ITEMS.filter((item) => item.id === 'settings').map((item) => {
          const Icon = ROUTE_ICONS[item.id];
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left min-h-[40px]',
                isActive
                  ? 'bg-[#166534]/10 text-[#166534]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]'
              )}
            >
              <Icon
                className={cn(
                  'w-[18px] h-[18px] shrink-0',
                  isActive ? 'text-[#166534]' : 'text-slate-400'
                )}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLogout();
          }}
          className="mt-1 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#DC2626] hover:bg-red-50 transition-colors whitespace-nowrap text-left min-h-[40px]"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate">Logout</span>
        </button>

        <p className="mt-3 px-3 text-[11px] text-slate-400 leading-relaxed truncate">
          Admin: <span className="text-slate-600 font-medium">{adminUsername}</span>
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
