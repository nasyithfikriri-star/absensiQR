import { Clock, LayoutDashboard, QrCode, Users } from 'lucide-react';
import type { ComponentType } from 'react';
import { NAV_ITEMS, PRIMARY_MOBILE_ROUTES } from '../../constants/navigation';
import type { NavRoute } from '../../types';
import { cn } from '../../utils/cn';

const MOBILE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  scan: QrCode,
  members: Users,
  history: Clock,
};

interface MobileNavProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
}

export function MobileNav({ activeRoute, onNavigate }: MobileNavProps) {
  return (
    <nav
      aria-label="Navigasi cepat mobile"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-4 no-print"
    >
      {PRIMARY_MOBILE_ROUTES.map((routeId) => {
        const item = NAV_ITEMS.find((nav) => nav.id === routeId);
        if (!item) return null;
        const Icon = MOBILE_ICONS[routeId];
        const isActive = activeRoute === routeId;

        return (
          <button
            key={routeId}
            type="button"
            onClick={() => onNavigate(routeId)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap min-h-[44px]',
              isActive ? 'text-[#166534]' : 'text-slate-500 hover:text-[#1E293B]'
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}
