import { Clock, QrCode } from 'lucide-react';
import type { RecentActivityItem } from '../../types';
import { formatShortIndonesianDate, formatShortTime } from '../../utils/date';
import { EmptyState } from '../ui/EmptyState';

interface RecentActivityTableProps {
  activities: RecentActivityItem[];
  loading: boolean;
  onGoToScan: () => void;
  onGoToHistory: () => void;
}

export function RecentActivityTable({
  activities,
  loading,
  onGoToScan,
  onGoToHistory,
}: RecentActivityTableProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1E293B]">Aktivitas Absensi Terbaru</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Catatan masuk dan pulang terakhir yang tersimpan di IndexedDB
          </p>
        </div>
        {activities.length > 0 && (
          <button
            type="button"
            onClick={onGoToHistory}
            className="text-xs font-medium text-[#166534] hover:underline whitespace-nowrap shrink-0"
          >
            Lihat semua
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-10 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-5 h-5" />}
          title="Belum ada aktivitas absensi"
          description="Data kehadiran akan tampil otomatis setelah kelompok, anggota, dan pemindaian QR Code mulai dicatat pada perangkat ini."
          action={
            <button
              type="button"
              onClick={onGoToScan}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              <span>Buka Pemindai QR</span>
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-5 whitespace-nowrap">Anggota</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Kelompok</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Tanggal</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Masuk</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Pulang</th>
                <th className="py-2.5 px-5 whitespace-nowrap text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-5">
                    <p className="font-medium text-[#1E293B] whitespace-nowrap">
                      {item.memberName}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {item.identityNumber}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {item.groupName}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono tabular-nums text-xs whitespace-nowrap">
                    {formatShortIndonesianDate(item.date)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#1E293B] whitespace-nowrap">
                    {formatShortTime(item.checkInTime)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {formatShortTime(item.checkOutTime)}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <span
                      className={
                        item.status === 'Lengkap'
                          ? 'text-xs font-medium text-[#16A34A]'
                          : 'text-xs font-medium text-[#166534]'
                      }
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
