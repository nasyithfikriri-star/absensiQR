import { AlertCircle } from 'lucide-react';
import { AttendanceSummaryCards } from '../components/dashboard/AttendanceSummaryCards';
import { GroupSummaryList } from '../components/dashboard/GroupSummaryList';
import { RecentActivityTable } from '../components/dashboard/RecentActivityTable';
import type { DashboardSnapshot } from '../services/dashboardService';
import type { NavRoute } from '../types';
import { formatIndonesianDate } from '../utils/date';

interface DashboardPageProps {
  data: DashboardSnapshot | null;
  loading: boolean;
  error: string | null;
  onNavigate: (route: NavRoute) => void;
  onRetry: () => void;
}

export function DashboardPage({
  data,
  loading,
  error,
  onNavigate,
  onRetry,
}: DashboardPageProps) {
  const stats = data?.stats ?? {
    date: '',
    totalMembers: 0,
    totalGroups: 0,
    activeMembers: 0,
    checkedInCount: 0,
    checkedOutCount: 0,
    notCheckedInCount: 0,
    attendancePercentage: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-1">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Ringkasan Kehadiran
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {stats.date ? formatIndonesianDate(stats.date) : 'Memuat tanggal perangkat'}
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            Sumber data: IndexedDB lokal
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#DC2626]">Gagal membaca database lokal</p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
          >
            Coba lagi
          </button>
        </div>
      )}

      <AttendanceSummaryCards stats={stats} loading={loading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2">
          <RecentActivityTable
            activities={data?.recentActivities ?? []}
            loading={loading}
            onGoToScan={() => onNavigate('scan')}
            onGoToHistory={() => onNavigate('history')}
          />
        </div>
        <div className="lg:col-span-1">
          <GroupSummaryList
            groups={data?.groupSummaries ?? []}
            loading={loading}
            onGoToGroups={() => onNavigate('groups')}
          />
        </div>
      </div>
    </div>
  );
}
