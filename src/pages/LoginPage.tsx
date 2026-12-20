import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Info, QrCode } from 'lucide-react';
import {
  isAdminConfigured,
  loginAdmin,
  setupAdminAccount,
  validatePinFormat,
  validateUsernameFormat,
} from '../services/authService';
import { loadSettings } from '../services/storageService';

interface LoginPageProps {
  onAuthenticated: () => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const configured = isAdminConfigured();
  const initialSettings = loadSettings();

  const [username, setUsername] = useState(
    configured ? initialSettings.adminUsername : 'admin'
  );
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const userErr = validateUsernameFormat(username);
    if (userErr) {
      setError(userErr);
      return;
    }

    const pinErr = validatePinFormat(pin);
    if (pinErr) {
      setError(pinErr);
      return;
    }

    setSubmitting(true);
    try {
      if (!configured) {
        if (pin.trim() !== confirmPin.trim()) {
          setError('Konfirmasi PIN tidak sama dengan PIN baru.');
          setSubmitting(false);
          return;
        }
        await setupAdminAccount(username, pin);
        onAuthenticated();
        return;
      }

      const result = await loginAdmin(username, pin);
      if (!result.ok) {
        setError(result.error ?? 'Gagal masuk. Periksa username dan PIN.');
        return;
      }
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Terjadi kendala saat memproses akses.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#166534] text-white flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
            HADIRIN
          </h1>
          <p className="text-sm text-slate-500">
            {configured
              ? 'Masuk sebagai administrator untuk mengelola absensi.'
              : 'Atur username dan PIN administrator lokal sebelum memulai.'}
          </p>
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 leading-relaxed"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-username"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                Username Admin
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-pin"
                className="block text-sm font-medium text-[#1E293B] mb-1.5"
              >
                {configured ? 'PIN Admin' : 'PIN Baru (4–8 digit angka)'}
              </label>
              <div className="relative">
                <input
                  id="auth-pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  value={pin}
                  onChange={(event) => setPin(event.target.value)}
                  maxLength={8}
                  placeholder="Masukkan PIN angka"
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-[#1E293B] hover:bg-slate-100 transition-colors"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {!configured && (
              <div>
                <label
                  htmlFor="auth-confirm-pin"
                  className="block text-sm font-medium text-[#1E293B] mb-1.5"
                >
                  Konfirmasi PIN Baru
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-pin"
                    type={showConfirmPin ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="new-password"
                    value={confirmPin}
                    onChange={(event) => setConfirmPin(event.target.value)}
                    maxLength={8}
                    placeholder="Ulangi PIN angka"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm font-mono tracking-widest bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPin((prev) => !prev)}
                    aria-label={
                      showConfirmPin
                        ? 'Sembunyikan konfirmasi PIN'
                        : 'Tampilkan konfirmasi PIN'
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-[#1E293B] hover:bg-slate-100 transition-colors"
                  >
                    {showConfirmPin ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 min-h-[44px]"
            >
              {submitting
                ? 'Memverifikasi...'
                : configured
                ? 'Masuk'
                : 'Simpan PIN & Masuk'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p>
              PIN disimpan dalam bentuk hash SHA-256 bersalt menggunakan Web Crypto
              API di browser ini. Autentikasi ini hanya pembatas akses lokal pada
              perangkat dan bukan keamanan server-side.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
