import {
  CheckCircle2,
  FolderKanban,
  LogOut,
  Percent,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import type { DashboardStats } from '../../types';
import { StatCard } from '../ui/StatCard';

interface AttendanceSummaryCardsProps {
  stats: DashboardStats;
  loading: boolean;
}

export function AttendanceSummaryCards({ stats, loading }: AttendanceSummaryCardsProps) {
  return (
    <section aria-label="Statistik kehadiran" className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Persentase Kehadiran"
          value={`${stats.attendancePercentage.toFixed(1)}%`}
          helperText={`${stats.checkedInCount} dari ${stats.activeMembers} anggota aktif`}
          tone="primary"
          loading={loading}
          icon={<Percent className="w-4 h-4" />}
        />
        <StatCard
          label="Sudah Absen Masuk"
          value={stats.checkedInCount}
          helperText="Tercatat hari ini"
          tone="success"
          loading={loading}
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <StatCard
          label="Sudah Absen Pulang"
          value={stats.checkedOutCount}
          helperText="Menyelesaikan sesi hari ini"
          tone="default"
          loading={loading}
          icon={<LogOut className="w-4 h-4" />}
        />
        <StatCard
          label="Belum Absen"
          value={stats.notCheckedInCount}
          helperText="Anggota aktif belum tercatat"
          tone={stats.notCheckedInCount > 0 ? 'warning' : 'default'}
          loading={loading}
          icon={<UserMinus className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Anggota"
          value={stats.totalMembers}
          helperText="Seluruh anggota tersimpan"
          loading={loading}
          icon={<Users className="w-4 h-4" />}
        />
        <StatCard
          label="Total Anggota Aktif"
          value={stats.activeMembers}
          helperText="Dapat melakukan absensi QR"
          tone="primary"
          loading={loading}
          icon={<UserCheck className="w-4 h-4" />}
        />
        <StatCard
          label="Total Kelompok"
          value={stats.totalGroups}
          helperText="Kelompok terdaftar lokal"
          loading={loading}
          icon={<FolderKanban className="w-4 h-4" />}
        />
      </div>
    </section>
  );
}
