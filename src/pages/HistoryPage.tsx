import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Clock,
  Eye,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { AttendanceDetailModal } from '../components/history/AttendanceDetailModal';
import { EmptyState } from '../components/ui/EmptyState';
import {
  filterAndSortHistory,
  loadAttendanceHistory,
} from '../services/historyService';
import type {
  AttendanceHistoryFilters,
  AttendanceHistoryRow,
  AttendanceSortDirection,
  AttendanceSortField,
  Group,
} from '../types';
import { formatShortIndonesianDate } from '../utils/date';

interface HistoryPageProps {
  onGoToReports: () => void;
}

export function HistoryPage({ onGoToReports }: HistoryPageProps) {
  const [rows, setRows] = useState<AttendanceHistoryRow[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<AttendanceHistoryFilters>({
    search: '',
    date: '',
    groupId: 'all',
    status: 'all',
  });

  const [sortField, setSortField] = useState<AttendanceSortField>('date');
  const [sortDirection, setSortDirection] =
    useState<AttendanceSortDirection>('desc');

  const [selectedRow, setSelectedRow] = useState<AttendanceHistoryRow | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadAttendanceHistory();
      setRows(result.rows);
      setGroups(result.groups);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat riwayat absensi dari IndexedDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredRows = useMemo(
    () => filterAndSortHistory(rows, filters, sortField, sortDirection),
    [rows, filters, sortField, sortDirection]
  );

  const handleSort = (field: AttendanceSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'date' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: AttendanceSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#166534] shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#166534] shrink-0" />
    );
  };

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.date !== '' ||
    filters.groupId !== 'all' ||
    filters.status !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Riwayat Absensi
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Menampilkan{' '}
            <span className="font-mono tabular-nums font-medium text-[#1E293B]">
              {filteredRows.length}
            </span>{' '}
            dari <span className="font-mono tabular-nums">{rows.length}</span> catatan
            absensi lokal
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToReports}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Ekspor Excel</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#DC2626]">
                Gagal memuat riwayat absensi
              </p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
          >
            Coba lagi
          </button>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Filter bar */}
        <div className="px-5 py-4 border-b border-slate-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filters.search}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, search: event.target.value }))
                }
                placeholder="Cari nama atau kode..."
                aria-label="Cari anggota di riwayat"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={filters.date}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, date: event.target.value }))
                }
                aria-label="Filter tanggal"
                className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
              {filters.date && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, date: '' }))}
                  className="px-2.5 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  Semua
                </button>
              )}
            </div>

            <select
              value={filters.groupId}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, groupId: event.target.value }))
              }
              aria-label="Filter kelompok"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            >
              <option value="all">Semua Kelompok</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg justify-between">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'Hadir', label: 'Hadir' },
                  { id: 'Lengkap', label: 'Lengkap' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, status: opt.id }))
                  }
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filters.status === opt.id
                      ? 'bg-white text-[#1E293B] shadow-sm'
                      : 'text-slate-600 hover:text-[#1E293B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    search: '',
                    date: '',
                    groupId: 'all',
                    status: 'all',
                  })
                }
                className="text-xs font-medium text-[#166534] hover:underline"
              >
                Reset semua filter
              </button>
            </div>
          )}
        </div>

        {/* Tabel riwayat */}
        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-5 h-5" />}
            title={
              hasActiveFilters
                ? 'Tidak ada catatan sesuai filter'
                : 'Belum ada riwayat absensi'
            }
            description={
              hasActiveFilters
                ? 'Coba ubah tanggal, kelompok, status, atau kata kunci pencarian.'
                : 'Catatan masuk dan pulang yang direkam melalui Pemindai QR akan muncul di sini.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() =>
                    setFilters({
                      search: '',
                      date: '',
                      groupId: 'all',
                      status: 'all',
                    })
                  }
                  className="px-4 py-2 text-sm font-medium text-[#166534] border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors whitespace-nowrap"
                >
                  Reset Filter
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap text-right w-12">
                    No
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('memberName')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Nama Anggota</span>
                      {renderSortIcon('memberName')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('groupName')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Kelompok</span>
                      {renderSortIcon('groupName')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Tanggal</span>
                      {renderSortIcon('date')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('checkInTime')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Waktu Masuk</span>
                      {renderSortIcon('checkInTime')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('checkOutTime')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Waktu Pulang</span>
                      {renderSortIcon('checkOutTime')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1.5 hover:text-[#1E293B]"
                    >
                      <span>Status</span>
                      {renderSortIcon('status')}
                    </button>
                  </th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row, index) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRow(row)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                      {index + 1}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#1E293B] whitespace-nowrap">
                        {row.memberName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {row.identityNumber}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {row.groupName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="text-xs text-[#1E293B] font-mono tabular-nums">
                        {row.date}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatShortIndonesianDate(row.date)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-medium text-[#166534] whitespace-nowrap">
                      {row.checkInTime}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {row.checkOutTime ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={
                          row.status === 'Lengkap'
                            ? 'text-xs font-semibold text-[#16A34A]'
                            : 'text-xs font-semibold text-[#166534]'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedRow(row);
                        }}
                        aria-label={`Lihat detail absensi ${row.memberName}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#166534] hover:bg-slate-100 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AttendanceDetailModal
        row={selectedRow}
        onClose={() => setSelectedRow(null)}
      />
    </div>
  );
}
