import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { AttendanceConfirmModal } from '../components/scan/AttendanceConfirmModal';
import { ManualAttendanceInput } from '../components/scan/ManualAttendanceInput';
import { QrScannerView } from '../components/scan/QrScannerView';
import { EmptyState } from '../components/ui/EmptyState';
import {
  getTodayScanOverview,
  lookupMemberForAttendance,
  recordAttendance,
  shouldThrottleScan,
} from '../services/attendanceService';
import { loadSettings } from '../services/storageService';
import type {
  AttendanceMode,
  ScanLookupResult,
  ToastVariant,
  TodayScanLogItem,
} from '../types';
import {
  formatIndonesianDate,
  formatShortTime,
  getLocalDateString,
  getLocalTimeString,
} from '../utils/date';

interface ScanPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
  onDataChanged: () => void;
}

export function ScanPage({ onNotify, onDataChanged }: ScanPageProps) {
  const [mode, setMode] = useState<AttendanceMode>('check_in');
  const [nowClock, setNowClock] = useState(() => ({
    date: getLocalDateString(),
    time: getLocalTimeString(),
  }));

  const [pendingResult, setPendingResult] = useState<ScanLookupResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [cooldownNotice, setCooldownNotice] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    checkedInCount: number;
    checkedOutCount: number;
    activeMembers: number;
    recentLogs: TodayScanLogItem[];
  }>({
    checkedInCount: 0,
    checkedOutCount: 0,
    activeMembers: 0,
    recentLogs: [],
  });
  const [loadingOverview, setLoadingOverview] = useState(true);

  const lastScanRef = useRef<{ token: string | null; timestamp: number }>({
    token: null,
    timestamp: 0,
  });
  const lookupBusyRef = useRef(false);
  const cooldownTimerRef = useRef<number | null>(null);
  const cooldownSeconds = loadSettings().scanCooldownSeconds;

  const refreshOverview = useCallback(async () => {
    try {
      const next = await getTodayScanOverview(getLocalDateString());
      setOverview(next);
    } catch {
      // Errors surface when saving/scanning
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowClock({
        date: getLocalDateString(),
        time: getLocalTimeString(),
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  const showCooldownNotice = useCallback((message: string) => {
    setCooldownNotice(message);
    if (cooldownTimerRef.current !== null) {
      window.clearTimeout(cooldownTimerRef.current);
    }
    cooldownTimerRef.current = window.setTimeout(() => {
      setCooldownNotice(null);
    }, 2200);
  }, []);

  const handleQrScan = useCallback(
    async (decodedText: string) => {
      if (pendingResult || lookupBusyRef.current) return;

      const nowMs = Date.now();
      if (
        shouldThrottleScan({
          token: decodedText,
          lastToken: lastScanRef.current.token,
          lastTimestampMs: lastScanRef.current.timestamp,
          nowMs,
          cooldownSeconds,
        })
      ) {
        showCooldownNotice(
          `QR yang sama baru saja dipindai. Tunggu ${cooldownSeconds} detik untuk memindai ulang.`
        );
        return;
      }

      lastScanRef.current = { token: decodedText, timestamp: nowMs };
      lookupBusyRef.current = true;
      try {
        const result = await lookupMemberForAttendance(decodedText, mode, {
          date: getLocalDateString(),
          allowIdentityFallback: false,
        });
        setPendingResult(result);
      } catch (err) {
        onNotify(
          'error',
          'Gagal membaca data anggota',
          err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa QR Code.'
        );
      } finally {
        lookupBusyRef.current = false;
      }
    },
    [cooldownSeconds, mode, onNotify, pendingResult, showCooldownNotice]
  );

  const handleManualLookup = useCallback(
    async (tokenOrIdentity: string) => {
      const result = await lookupMemberForAttendance(tokenOrIdentity, mode, {
        date: getLocalDateString(),
        allowIdentityFallback: true,
      });
      setPendingResult(result);
    },
    [mode]
  );

  const handleConfirmSave = useCallback(async () => {
    if (!pendingResult || !pendingResult.allowed || !pendingResult.member) return;
    setSaving(true);
    try {
      const saved = await recordAttendance(
        pendingResult.member.id,
        pendingResult.mode,
        pendingResult.date
      );
      const actionText = pendingResult.mode === 'check_in' ? 'Absensi masuk' : 'Absensi pulang';
      const timeText =
        pendingResult.mode === 'check_in'
          ? formatShortTime(saved.checkInTime)
          : formatShortTime(saved.checkOutTime);

      onNotify(
        'success',
        `${actionText} tersimpan`,
        `${pendingResult.member.fullName} tercatat pukul ${timeText}.`
      );
      setPendingResult(null);
      await refreshOverview();
      onDataChanged();
    } catch (err) {
      onNotify(
        'error',
        'Gagal menyimpan absensi',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan catatan.'
      );
    } finally {
      setSaving(false);
    }
  }, [onDataChanged, onNotify, pendingResult, refreshOverview]);

  const handleCloseModal = useCallback(() => {
    setPendingResult(null);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header halaman & mode selector */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Pemindaian Absensi QR
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {formatIndonesianDate(nowClock.date)}
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#1E293B] font-medium">
              {nowClock.time}
            </span>
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode absensi"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'check_in'}
            onClick={() => setMode('check_in')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
              mode === 'check_in'
                ? 'bg-[#166534] text-white shadow-sm'
                : 'text-slate-700 hover:text-[#1E293B]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Absensi Masuk</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'check_out'}
            onClick={() => setMode('check_out')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
              mode === 'check_out'
                ? 'bg-[#166534] text-white shadow-sm'
                : 'text-slate-700 hover:text-[#1E293B]'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Absensi Pulang</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5">
          <QrScannerView
            paused={pendingResult !== null}
            onScanToken={(token) => void handleQrScan(token)}
            cooldownNotice={cooldownNotice}
          />

          <ManualAttendanceInput
            disabled={pendingResult !== null}
            onSubmitToken={handleManualLookup}
          />
        </div>

        <aside className="lg:col-span-1 space-y-5">
          {/* Ringkasan hari ini */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#1E293B]">
              Progres Hari Ini
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg">
                <p className="text-xs text-slate-500">Masuk</p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#16A34A]">
                  {overview.checkedInCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg">
                <p className="text-xs text-slate-500">Pulang</p>
                <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#166534]">
                  {overview.checkedOutCount}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Mode aktif saat ini:{' '}
              <span className="font-semibold text-[#1E293B]">
                {mode === 'check_in' ? 'Absensi Masuk' : 'Absensi Pulang'}
              </span>
              {' · '}
              <span className="font-mono tabular-nums">{overview.activeMembers}</span>{' '}
              anggota aktif.
            </p>
          </section>

          {/* Log terbaru sesi hari ini */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-[#1E293B]">
                Catatan Terbaru Hari Ini
              </h3>
            </div>

            {loadingOverview ? (
              <div className="p-4 space-y-2.5">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-11 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : overview.recentLogs.length === 0 ? (
              <EmptyState
                icon={<Clock className="w-5 h-5" />}
                title="Belum ada scan hari ini"
                description="Hasil absensi yang berhasil dikonfirmasi akan langsung muncul di sini."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {overview.recentLogs.map((log) => (
                  <li key={log.id} className="px-4 py-3 flex items-center gap-3">
                    {log.photoDataUrl ? (
                      <img
                        src={log.photoDataUrl}
                        alt={log.memberName}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#1E293B] truncate">
                        {log.memberName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {log.groupName}
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums text-[11px]">
                      <p className="text-[#166534]">{formatShortTime(log.checkInTime)}</p>
                      <p className="text-slate-500">{formatShortTime(log.checkOutTime)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <AttendanceConfirmModal
        result={pendingResult}
        saving={saving}
        onConfirm={() => void handleConfirmSave()}
        onClose={handleCloseModal}
      />
    </div>
  );
}
