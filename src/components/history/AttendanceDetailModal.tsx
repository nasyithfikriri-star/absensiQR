import type { AttendanceHistoryRow } from '../../types';
import { formatIndonesianDate } from '../../utils/date';
import { Modal } from '../ui/Modal';

interface AttendanceDetailModalProps {
  row: AttendanceHistoryRow | null;
  onClose: () => void;
}

export function AttendanceDetailModal({ row, onClose }: AttendanceDetailModalProps) {
  if (!row) return null;

  const formattedUpdatedAt = (() => {
    const parsed = new Date(row.updatedAt);
    if (Number.isNaN(parsed.getTime())) return row.updatedAt;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(parsed);
  })();

  return (
    <Modal
      open={true}
      title="Detail Catatan Absensi"
      description="Informasi lengkap catatan kehadiran yang tersimpan di IndexedDB."
      onClose={onClose}
      maxWidthClass="max-w-md"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          Tutup
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
          {row.photoDataUrl ? (
            <img
              src={row.photoDataUrl}
              alt={row.memberName}
              className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-lg border border-slate-200 bg-slate-200/70 flex items-center justify-center text-xs text-slate-500 shrink-0">
              —
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="text-base font-semibold text-[#1E293B] truncate">
              {row.memberName}
            </p>
            <p className="text-xs text-slate-600 truncate">{row.groupName}</p>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {row.identityNumber}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-slate-100 text-sm">
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Tanggal</dt>
            <dd className="text-right font-medium text-[#1E293B]">
              <span>{formatIndonesianDate(row.date)}</span>
              <span className="block text-xs text-slate-500 font-mono tabular-nums">
                {row.date}
              </span>
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Waktu Masuk</dt>
            <dd className="font-mono tabular-nums font-semibold text-[#166534]">
              {row.checkInTime}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Waktu Pulang</dt>
            <dd className="font-mono tabular-nums font-medium text-[#1E293B]">
              {row.checkOutTime ?? 'Belum absen pulang'}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Status</dt>
            <dd
              className={
                row.status === 'Lengkap'
                  ? 'font-semibold text-[#16A34A]'
                  : 'font-semibold text-[#166534]'
              }
            >
              {row.status}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">ID Absensi</dt>
            <dd className="font-mono text-xs text-slate-600 truncate max-w-[200px]">
              {row.id}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-slate-500">Diperbarui</dt>
            <dd className="font-mono tabular-nums text-xs text-slate-600">
              {formattedUpdatedAt}
            </dd>
          </div>
        </dl>
      </div>
    </Modal>
  );
}
