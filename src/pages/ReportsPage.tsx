import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarRange,
  Database,
  Download,
  FileSpreadsheet,
  FolderKanban,
} from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { loadAttendanceHistory } from '../services/historyService';
import {
  describeReportScope,
  exportReportToExcel,
  filterRowsForReport,
  validateReportOptions,
} from '../services/reportService';
import type {
  AttendanceHistoryRow,
  Group,
  ReportExportMode,
  ReportFilterOptions,
  ToastVariant,
} from '../types';
import { getLocalDateString } from '../utils/date';

interface ReportsPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
}

const REPORT_MODES: Array<{
  id: ReportExportMode;
  title: string;
  description: string;
  icon: typeof Calendar;
}> = [
  {
    id: 'daily',
    title: 'Laporan Harian',
    description: 'Semua catatan absensi pada satu tanggal tertentu.',
    icon: Calendar,
  },
  {
    id: 'range',
    title: 'Rentang Tanggal',
    description: 'Rekap kehadiran antara tanggal mulai dan tanggal akhir.',
    icon: CalendarRange,
  },
  {
    id: 'group',
    title: 'Berdasarkan Kelompok',
    description: 'Laporan khusus satu kelompok (semua atau rentang tanggal).',
    icon: FolderKanban,
  },
  {
    id: 'all',
    title: 'Seluruh Data',
    description: 'Ekspor seluruh riwayat absensi yang tersimpan di perangkat.',
    icon: Database,
  },
];

export function ReportsPage({ onNotify }: ReportsPageProps) {
  const today = getLocalDateString();
  const [rows, setRows] = useState<AttendanceHistoryRow[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [options, setOptions] = useState<ReportFilterOptions>({
    mode: 'daily',
    dailyDate: today,
    startDate: today,
    endDate: today,
    groupId: '',
    useDateRangeInGroup: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await loadAttendanceHistory();
      setRows(result.rows);
      setGroups(result.groups);
      setOptions((prev) => ({
        ...prev,
        groupId: prev.groupId || result.groups[0]?.id || '',
      }));
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data absensi untuk laporan.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const validationError = useMemo(
    () => validateReportOptions(options),
    [options]
  );

  const matchedRows = useMemo(() => {
    if (validationError) return [];
    return filterRowsForReport(rows, options);
  }, [rows, options, validationError]);

  const scopeInfo = useMemo(
    () => describeReportScope(options, groups),
    [options, groups]
  );

  const completeCount = useMemo(
    () => matchedRows.filter((r) => Boolean(r.checkOutTime)).length,
    [matchedRows]
  );

  const handleExport = () => {
    try {
      const { filename, rowCount } = exportReportToExcel(rows, options, groups);
      onNotify(
        'success',
        'Laporan Excel diunduh',
        `${rowCount} baris diekspor ke ${filename}.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Ekspor Excel gagal',
        err instanceof Error ? err.message : 'Gagal membuat berkas Excel.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
          Laporan & Ekspor Excel
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Hasil ekspor dibuat langsung dari data aktual IndexedDB menggunakan
          SheetJS (.xlsx) beserta sheet ringkasan.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#DC2626]">
                Gagal memuat sumber data laporan
              </p>
              <p className="text-xs text-red-700 mt-0.5">{loadError}</p>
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

      {/* Pilihan jenis laporan */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORT_MODES.map((item) => {
          const Icon = item.icon;
          const active = options.mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setOptions((prev) => ({ ...prev, mode: item.id }))}
              className={`text-left p-4 rounded-lg border transition-colors ${
                active
                  ? 'bg-[#166534]/5 border-[#166534]'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active ? 'text-[#166534]' : 'text-slate-400'
                }`}
              />
              <p
                className={`mt-2.5 text-sm font-semibold ${
                  active ? 'text-[#166534]' : 'text-[#1E293B]'
                }`}
              >
                {item.title}
              </p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {item.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Parameter filter */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex-1 space-y-4">
            {options.mode === 'daily' && (
              <div className="max-w-xs">
                <label
                  htmlFor="report-daily-date"
                  className="block text-sm font-medium text-[#1E293B] mb-1.5"
                >
                  Tanggal Laporan
                </label>
                <input
                  id="report-daily-date"
                  type="date"
                  value={options.dailyDate}
                  onChange={(event) =>
                    setOptions((prev) => ({
                      ...prev,
                      dailyDate: event.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                />
              </div>
            )}

            {options.mode === 'range' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                <div>
                  <label
                    htmlFor="report-start-date"
                    className="block text-sm font-medium text-[#1E293B] mb-1.5"
                  >
                    Tanggal Mulai
                  </label>
                  <input
                    id="report-start-date"
                    type="date"
                    value={options.startDate}
                    onChange={(event) =>
                      setOptions((prev) => ({
                        ...prev,
                        startDate: event.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-end-date"
                    className="block text-sm font-medium text-[#1E293B] mb-1.5"
                  >
                    Tanggal Akhir
                  </label>
                  <input
                    id="report-end-date"
                    type="date"
                    value={options.endDate}
                    onChange={(event) =>
                      setOptions((prev) => ({
                        ...prev,
                        endDate: event.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                  />
                </div>
              </div>
            )}

            {options.mode === 'group' && (
              <div className="space-y-4 max-w-lg">
                <div>
                  <label
                    htmlFor="report-group"
                    className="block text-sm font-medium text-[#1E293B] mb-1.5"
                  >
                    Pilih Kelompok
                  </label>
                  <select
                    id="report-group"
                    value={options.groupId}
                    onChange={(event) =>
                      setOptions((prev) => ({
                        ...prev,
                        groupId: event.target.value,
                      }))
                    }
                    disabled={groups.length === 0}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534] disabled:bg-slate-100"
                  >
                    {groups.length === 0 ? (
                      <option value="">Belum ada kelompok</option>
                    ) : (
                      groups.map((group) => (
                        <option key={group.id} value={group.id}>
                          {group.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={options.useDateRangeInGroup}
                    onChange={(event) =>
                      setOptions((prev) => ({
                        ...prev,
                        useDateRangeInGroup: event.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#166534] rounded"
                  />
                  <span>Batasi dengan rentang tanggal</span>
                </label>

                {options.useDateRangeInGroup && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="report-group-start"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Tanggal Mulai
                      </label>
                      <input
                        id="report-group-start"
                        type="date"
                        value={options.startDate}
                        onChange={(event) =>
                          setOptions((prev) => ({
                            ...prev,
                            startDate: event.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="report-group-end"
                        className="block text-xs font-medium text-slate-600 mb-1"
                      >
                        Tanggal Akhir
                      </label>
                      <input
                        id="report-group-end"
                        type="date"
                        value={options.endDate}
                        onChange={(event) =>
                          setOptions((prev) => ({
                            ...prev,
                            endDate: event.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {options.mode === 'all' && (
              <p className="text-sm text-slate-600">
                Seluruh <span className="font-mono tabular-nums font-semibold">{rows.length}</span>{' '}
                catatan absensi dari semua kelompok dan tanggal akan diekspor.
              </p>
            )}

            {validationError && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {validationError}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={loading || Boolean(validationError) || matchedRows.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Excel (.xlsx)</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Cakupan</p>
            <p className="mt-0.5 font-medium text-[#1E293B] truncate">
              {scopeInfo.label}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Catatan Cocok</p>
            <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#166534]">
              {matchedRows.length} baris
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Lengkap / Belum Pulang</p>
            <p className="mt-0.5 font-mono tabular-nums text-[#1E293B]">
              {completeCount} lengkap · {matchedRows.length - completeCount} hadir
            </p>
          </div>
        </div>
      </section>

      {/* Pratinjau data yang akan diekspor */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#1E293B]">
              Pratinjau Data Laporan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {matchedRows.length > 10
                ? `Menampilkan 10 baris pertama dari ${matchedRows.length} total baris yang akan diekspor`
                : 'Data persis yang akan ditulis ke berkas Excel'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : matchedRows.length === 0 ? (
          <EmptyState
            icon={<FileSpreadsheet className="w-5 h-5" />}
            title="Tidak ada data untuk diekspor"
            description="Sesuaikan filter tanggal atau kelompok, atau catat absensi terlebih dahulu melalui Pemindai QR."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4 text-right w-12">No</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Nama Anggota</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Nomor Identitas</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Kelompok</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Waktu Masuk
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">
                    Waktu Pulang
                  </th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchedRows.slice(0, 10).map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#1E293B] whitespace-nowrap">
                      {row.memberName}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {row.identityNumber}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {row.groupName}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-[#166534] whitespace-nowrap">
                      {row.checkInTime}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {row.checkOutTime ?? '-'}
                    </td>
                    <td className="py-2.5 px-4 text-right text-xs font-medium text-[#166534] whitespace-nowrap">
                      {row.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
