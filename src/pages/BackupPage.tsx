import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  exportBackupToFile,
  getCurrentDatabaseCounts,
  parseAndValidateBackupJson,
  restoreBackupToDatabase,
} from '../services/backupService';
import type { BackupCounts, BackupPayload, ToastVariant } from '../types';

interface BackupPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
  onDataChanged: () => void;
}

export function BackupPage({ onNotify, onDataChanged }: BackupPageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [counts, setCounts] = useState<BackupCounts>({
    groups: 0,
    members: 0,
    membersWithPhoto: 0,
    attendances: 0,
  });
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [selectedFileName, setSelectedFileName] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [pendingPayload, setPendingPayload] = useState<BackupPayload | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const refreshCounts = useCallback(async () => {
    setLoadingCounts(true);
    try {
      const latest = await getCurrentDatabaseCounts();
      setCounts(latest);
    } catch (err) {
      onNotify(
        'error',
        'Gagal membaca ringkasan database',
        err instanceof Error ? err.message : 'Tidak dapat mengakses IndexedDB.'
      );
    } finally {
      setLoadingCounts(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await exportBackupToFile();
      onNotify(
        'success',
        'Backup berhasil diunduh',
        `${result.filename} (${result.counts.members} anggota, ${result.counts.membersWithPhoto} foto, ${result.counts.attendances} absensi).`
      );
    } catch (err) {
      onNotify(
        'error',
        'Backup gagal',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengekspor data.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setValidationErrors([]);
    setPendingPayload(null);

    try {
      const text = await file.text();
      const validation = parseAndValidateBackupJson(text);

      if (!validation.valid || !validation.payload) {
        setValidationErrors(validation.errors);
        return;
      }

      setPendingPayload(validation.payload);
    } catch {
      setValidationErrors(['Gagal membaca berkas backup dari perangkat.']);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClearSelectedFile = () => {
    setSelectedFileName('');
    setValidationErrors([]);
    setPendingPayload(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingPayload) return;
    setRestoring(true);
    try {
      const restored = await restoreBackupToDatabase(pendingPayload);
      setConfirmOpen(false);
      handleClearSelectedFile();
      await refreshCounts();
      onDataChanged();
      onNotify(
        'success',
        'Restore database selesai',
        `Dipulihkan: ${restored.groups} kelompok, ${restored.members} anggota (${restored.membersWithPhoto} foto), dan ${restored.attendances} catatan absensi.`
      );
    } catch (err) {
      onNotify(
        'error',
        'Restore gagal',
        err instanceof Error
          ? err.message
          : 'Data sebelumnya tetap utuh karena transaksi dibatalkan.'
      );
    } finally {
      setRestoring(false);
    }
  };

  const formatExportedAt = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(d);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
          Backup & Restore Database Lokal
        </h2>
        <p className="mt-1 text-sm text-slate-500 max-w-2xl leading-relaxed">
          Seluruh data kelompok, anggota, foto profil (Base64), dan catatan absensi
          dicadangkan dalam satu berkas JSON agar mudah dipindahkan atau dipulihkan.
        </p>
      </div>

      {/* Ringkasan isi database saat ini */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Kelompok', value: counts.groups },
          { label: 'Anggota', value: counts.members },
          { label: 'Foto Anggota', value: counts.membersWithPhoto },
          { label: 'Catatan Absensi', value: counts.attendances },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-slate-200 rounded-lg p-4"
          >
            <p className="text-xs text-slate-500">{item.label}</p>
            {loadingCounts ? (
              <div className="h-7 w-14 bg-slate-100 rounded animate-pulse mt-1.5" />
            ) : (
              <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#1E293B]">
                {item.value}
              </p>
            )}
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bagian Backup */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-[#1E293B]">
              1. Ekspor File Backup
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mengunduh seluruh isi IndexedDB saat ini ke berkas{' '}
              <span className="font-mono text-xs text-[#1E293B]">.json</span> yang
              mencakup:
            </p>
            <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1 leading-relaxed">
              <li>Seluruh data kelompok beserta ID unik.</li>
              <li>Seluruh data anggota, token QR unik, dan foto profil penuh.</li>
              <li>Seluruh riwayat absensi masuk & pulang beserta relasi ID.</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || loadingCounts}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap self-start min-h-[42px]"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Menyiapkan Backup...' : 'Unduh File Backup (.json)'}</span>
          </button>
        </section>

        {/* Bagian Restore */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-[#1E293B]">
              2. Impor & Pulihkan Backup
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Berkas akan divalidasi secara ketat (format, foto anggota, token QR unik,
              dan relasi data) sebelum Anda diminta mengonfirmasi penimpaan database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              id="backup-file-input"
              type="file"
              accept=".json,application/json"
              onChange={(event) => void handleFileChange(event)}
              className="sr-only"
            />
            <label
              htmlFor="backup-file-input"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#166534] bg-white border border-[#166534] rounded-lg hover:bg-[#166534]/5 cursor-pointer transition-colors whitespace-nowrap min-h-[42px]"
            >
              <Upload className="w-4 h-4" />
              <span>Pilih File Backup</span>
            </label>
            {selectedFileName && (
              <button
                type="button"
                onClick={handleClearSelectedFile}
                className="text-xs font-medium text-slate-500 hover:text-[#1E293B]"
              >
                Batalkan file
              </button>
            )}
          </div>

          {selectedFileName && (
            <p className="text-xs text-slate-500">
              Berkas dipilih:{' '}
              <span className="font-mono text-[#1E293B]">{selectedFileName}</span>
            </p>
          )}

          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="p-3.5 bg-red-50 border border-red-200 rounded-lg space-y-1.5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#DC2626]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Validasi backup gagal</span>
              </div>
              <ul className="text-xs text-red-700 list-disc pl-5 space-y-1">
                {validationErrors.slice(0, 6).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
                {validationErrors.length > 6 && (
                  <li>Dan {validationErrors.length - 6} kesalahan lainnya.</li>
                )}
              </ul>
            </div>
          )}

          {pendingPayload && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#166534]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Berkas backup valid & siap dipulihkan</span>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs text-emerald-950">
                <div>
                  <dt className="text-emerald-800/80">Kelompok</dt>
                  <dd className="font-mono tabular-nums font-semibold">
                    {pendingPayload.counts.groups}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-800/80">Anggota (dengan foto)</dt>
                  <dd className="font-mono tabular-nums font-semibold">
                    {pendingPayload.counts.members} ({pendingPayload.counts.membersWithPhoto})
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-800/80">Catatan Absensi</dt>
                  <dd className="font-mono tabular-nums font-semibold">
                    {pendingPayload.counts.attendances}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-800/80">Waktu Backup</dt>
                  <dd className="font-medium truncate">
                    {formatExportedAt(pendingPayload.exportedAt)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md p-2.5">
                <AlertTriangle className="w-4 h-4 text-[#A16207] shrink-0 mt-0.5" />
                <span>
                  Restore akan menimpa seluruh data kelompok, anggota, foto, dan absensi
                  yang saat ini ada di browser.
                </span>
              </div>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
              >
                Pulihkan & Timpa Database
              </button>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Timpa Database"
        description={
          pendingPayload
            ? `Seluruh data saat ini (${counts.groups} kelompok, ${counts.members} anggota, ${counts.attendances} absensi) akan diganti dengan data backup (${pendingPayload.counts.groups} kelompok, ${pendingPayload.counts.members} anggota, ${pendingPayload.counts.membersWithPhoto} foto, ${pendingPayload.counts.attendances} absensi). Lanjutkan?`
            : ''
        }
        confirmLabel="Ya, Timpa & Pulihkan"
        variant="danger"
        loading={restoring}
        onConfirm={() => void handleConfirmRestore()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
