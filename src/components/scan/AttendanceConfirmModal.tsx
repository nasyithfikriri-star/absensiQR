import { AlertCircle, CheckCircle2, UserX } from 'lucide-react';
import type { ScanLookupResult } from '../../types';
import { formatIndonesianDate, formatShortTime } from '../../utils/date';
import { Modal } from '../ui/Modal';

interface AttendanceConfirmModalProps {
  result: ScanLookupResult | null;
  saving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function AttendanceConfirmModal({
  result,
  saving,
  onConfirm,
  onClose,
}: AttendanceConfirmModalProps) {
  if (!result) return null;

  const isCheckIn = result.mode === 'check_in';
  const modeLabel = isCheckIn ? 'Absensi Masuk' : 'Absensi Pulang';
  const isWarningReject =
    result.code === 'already_checked_in' ||
    result.code === 'already_checked_out' ||
    result.code === 'not_checked_in_yet';

  return (
    <Modal
      open={true}
      title={result.allowed ? `Konfirmasi ${modeLabel}` : `${modeLabel} Ditolak`}
      onClose={saving ? () => {} : onClose}
      maxWidthClass="max-w-md"
      footer={
        result.allowed ? (
          <>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? 'Menyimpan...' : `Simpan ${modeLabel}`}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E293B] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Tutup & Lanjutkan
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Identitas anggota jika berhasil ditemukan */}
        {result.member ? (
          <div className="flex items-center gap-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <img
              src={result.member.photoDataUrl}
              alt={result.member.fullName}
              className="w-20 h-20 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <p className="text-base font-semibold text-[#1E293B] leading-snug break-words">
                {result.member.fullName}
              </p>
              <p className="text-xs text-slate-600">
                {result.groupName ?? 'Tanpa kelompok'}
              </p>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {result.member.identityNumber}
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span
                  className={
                    result.member.status === 'active'
                      ? 'text-[#16A34A] font-sans font-medium'
                      : 'text-[#DC2626] font-sans font-medium'
                  }
                >
                  {result.member.status === 'active' ? 'Aktif' : 'Nonaktif'}
                </span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="w-11 h-11 rounded-lg bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1E293B]">
                Kode tidak ditemukan
              </p>
              <p className="text-xs text-slate-500 font-mono truncate">
                {result.rawInput}
              </p>
            </div>
          </div>
        )}

        {/* Pesan validasi atau ringkasan penyimpanan */}
        {result.allowed ? (
          <div className="flex items-start gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 leading-relaxed space-y-1">
              <p className="font-semibold">Anggota terverifikasi aktif</p>
              <p>
                Tanggal:{' '}
                <span className="font-medium">{formatIndonesianDate(result.date)}</span>
              </p>
              {result.existingRecord && (
                <p>
                  Waktu masuk tercatat:{' '}
                  <span className="font-mono tabular-nums font-medium">
                    {formatShortTime(result.existingRecord.checkInTime)}
                  </span>
                </p>
              )}
              <p>Waktu {isCheckIn ? 'masuk' : 'pulang'} akan disimpan otomatis dari jam perangkat.</p>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className={
              isWarningReject
                ? 'flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-950'
                : 'flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-red-950'
            }
          >
            <AlertCircle
              className={
                isWarningReject
                  ? 'w-5 h-5 text-[#A16207] shrink-0 mt-0.5'
                  : 'w-5 h-5 text-[#DC2626] shrink-0 mt-0.5'
              }
            />
            <div className="text-xs leading-relaxed space-y-1">
              <p className="font-semibold">Tidak dapat menyimpan absensi</p>
              <p>{result.message}</p>
              {result.existingRecord && (
                <p className="font-mono tabular-nums pt-0.5">
                  Masuk: {formatShortTime(result.existingRecord.checkInTime)} · Pulang:{' '}
                  {formatShortTime(result.existingRecord.checkOutTime)}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
