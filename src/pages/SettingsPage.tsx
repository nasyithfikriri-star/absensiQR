import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, LogOut } from 'lucide-react';
import { getDatabaseMetadata } from '../database/db';
import {
  changeAdminPin,
  updateGeneralSettings,
} from '../services/authService';
import { loadSettings } from '../services/storageService';
import type { ToastVariant } from '../types';

interface SettingsPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
  onSettingsUpdated: () => void;
  onLogout: () => void;
}

export function SettingsPage({
  onNotify,
  onSettingsUpdated,
  onLogout,
}: SettingsPageProps) {
  const initial = loadSettings();

  const [adminUsername, setAdminUsername] = useState(initial.adminUsername);
  const [organizationName, setOrganizationName] = useState(
    initial.organizationName ?? 'HADIRIN'
  );
  const [scanCooldownSeconds, setScanCooldownSeconds] = useState(
    initial.scanCooldownSeconds
  );
  const [generalError, setGeneralError] = useState<string | null>(null);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);

  const [dbMeta, setDbMeta] = useState<{
    name: string;
    version: number;
    stores: string[];
  } | null>(null);

  useEffect(() => {
    getDatabaseMetadata()
      .then((meta) => setDbMeta(meta))
      .catch(() => setDbMeta(null));
  }, []);

  const handleSaveGeneral = (event: FormEvent) => {
    event.preventDefault();
    setGeneralError(null);
    try {
      updateGeneralSettings({
        adminUsername,
        organizationName,
        scanCooldownSeconds,
      });
      onSettingsUpdated();
      onNotify(
        'success',
        'Pengaturan disimpan',
        'Username admin, nama organisasi, dan jeda pemindaian berhasil diperbarui.'
      );
    } catch (err) {
      setGeneralError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.'
      );
    }
  };

  const handleChangePin = async (event: FormEvent) => {
    event.preventDefault();
    setPinError(null);
    if (newPin.trim() !== confirmNewPin.trim()) {
      setPinError('Konfirmasi PIN baru tidak cocok.');
      return;
    }

    setSavingPin(true);
    try {
      await changeAdminPin(currentPin, newPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmNewPin('');
      onNotify(
        'success',
        'PIN admin diperbarui',
        'Hash PIN baru telah disimpan menggunakan Web Crypto API.'
      );
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Gagal mengubah PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Pengaturan & Akses Lokal
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Kelola username admin, PIN lokal ter-hash, dan preferensi pemindaian.
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#DC2626] bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Pengaturan umum */}
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <h3 className="text-base font-semibold text-[#1E293B]">
            Profil & Preferensi
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Tersimpan di LocalStorage browser pada perangkat ini.
          </p>

          <form onSubmit={handleSaveGeneral} className="mt-5 space-y-4">
            {generalError && (
              <div
                role="alert"
                className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
              >
                {generalError}
              </div>
            )}

            <div>
              <label
                htmlFor="set-username"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                Username Admin
              </label>
              <input
                id="set-username"
                type="text"
                value={adminUsername}
                onChange={(event) => setAdminUsername(event.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="set-org"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                Nama Organisasi / Unit
              </label>
              <input
                id="set-org"
                type="text"
                value={organizationName}
                onChange={(event) => setOrganizationName(event.target.value)}
                maxLength={60}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="set-cooldown"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                Jeda Pencegahan Scan Ulang (detik)
              </label>
              <input
                id="set-cooldown"
                type="number"
                min={1}
                max={15}
                value={scanCooldownSeconds}
                onChange={(event) => setScanCooldownSeconds(Number(event.target.value))}
                className="w-32 px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
              <p className="mt-1 text-xs text-slate-500">
                Rentang 1–15 detik untuk mencegah QR yang sama terbaca berulang.
              </p>
            </div>

            <button
              type="submit"
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap"
            >
              Simpan Pengaturan
            </button>
          </form>
        </section>

        {/* Ubah PIN Admin */}
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#1E293B]">
                Ubah PIN Admin
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Verifikasi PIN saat ini sebelum menetapkan PIN 4–8 digit baru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPins((prev) => !prev)}
              aria-label={showPins ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#1E293B] transition-colors shrink-0"
            >
              {showPins ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <form onSubmit={handleChangePin} className="mt-5 space-y-4">
            {pinError && (
              <div
                role="alert"
                className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
              >
                {pinError}
              </div>
            )}

            <div>
              <label
                htmlFor="pin-current"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                PIN Saat Ini
              </label>
              <input
                id="pin-current"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                value={currentPin}
                onChange={(event) => setCurrentPin(event.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="pin-new"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                PIN Baru (4–8 digit angka)
              </label>
              <input
                id="pin-new"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={(event) => setNewPin(event.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="pin-confirm"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                Konfirmasi PIN Baru
              </label>
              <input
                id="pin-confirm"
                type={showPins ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                value={confirmNewPin}
                onChange={(event) => setConfirmNewPin(event.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <button
              type="submit"
              disabled={savingPin}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {savingPin ? 'Menyimpan...' : 'Perbarui PIN'}
            </button>
          </form>
        </section>
      </div>

      {/* Informasi database & batasan keamanan lokal */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
          <div className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-[#1E293B]">
              Batasan Keamanan Akses Lokal
            </p>
            <p>
              HADIRIN tidak menggunakan backend, database server, Firebase, maupun
              Supabase. Verifikasi PIN memakai hash SHA-256 bersalt melalui Web Crypto
              API di browser. Fitur ini hanya berfungsi sebagai pembatas akses lokal
              pada perangkat dan bukan keamanan tingkat server.
            </p>
            {dbMeta && (
              <p className="font-mono text-[11px] text-slate-500 pt-1">
                Database: {dbMeta.name} · v{dbMeta.version} · Stores:{' '}
                {dbMeta.stores.join(', ')}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
