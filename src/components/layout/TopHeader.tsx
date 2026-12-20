import { Menu, QrCode, RefreshCw } from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';
import type { NavRoute } from '../../types';

interface TopHeaderProps {
  activeRoute: NavRoute;
  onOpenMobileMenu: () => void;
  onNavigate: (route: NavRoute) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function TopHeader({
  activeRoute,
  onOpenMobileMenu,
  onNavigate,
  onRefresh,
  refreshing = false,
}: TopHeaderProps) {
  const currentItem = NAV_ITEMS.find((item) => item.id === activeRoute) ?? NAV_ITEMS[0];

  return (
    <header className="h-14 lg:h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#1E293B] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap shrink-0">
            HADIRIN
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="text-base font-semibold text-[#1E293B] truncate">
            {currentItem.label}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {activeRoute === 'dashboard' && onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Muat Ulang</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Pindai QR</span>
        </button>
      </div>
    </header>
  );
}
