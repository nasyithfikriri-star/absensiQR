import { FolderKanban } from 'lucide-react';
import type { GroupSummaryItem } from '../../types';
import { EmptyState } from '../ui/EmptyState';

interface GroupSummaryListProps {
  groups: GroupSummaryItem[];
  loading: boolean;
  onGoToGroups: () => void;
}

export function GroupSummaryList({
  groups,
  loading,
  onGoToGroups,
}: GroupSummaryListProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden h-full flex flex-col">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1E293B]">Ringkasan Kelompok</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jumlah anggota aktif dan kehadiran hari ini
          </p>
        </div>
        {groups.length > 0 && (
          <button
            type="button"
            onClick={onGoToGroups}
            className="text-xs font-medium text-[#166534] hover:underline whitespace-nowrap shrink-0"
          >
            Kelola
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-9 bg-slate-100 rounded animate-pulse" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState
            icon={<FolderKanban className="w-5 h-5" />}
            title="Belum ada kelompok"
            description="Tambahkan kelompok terlebih dahulu sebelum mendaftarkan anggota."
            action={
              <button
                type="button"
                onClick={onGoToGroups}
                className="px-4 py-2 text-sm font-medium text-[#166534] border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors whitespace-nowrap"
              >
                Kelola Kelompok
              </button>
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {groups.map((group) => {
            const pct =
              group.activeCount > 0
                ? Math.round((group.checkedInToday / group.activeCount) * 100)
                : 0;
            return (
              <li
                key={group.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1E293B] truncate">
                    {group.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    {group.activeCount} aktif · {group.memberCount} total
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-[#166534] font-mono tabular-nums">
                    {group.checkedInToday}/{group.activeCount}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">{pct}%</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
