import { loadSettings, saveSettings } from './storageService';
import type { AppSettings } from '../types';

const SESSION_KEY = 'hadirin_session_active_v1';

function ensureWebCrypto(): SubtleCrypto {
  if (
    typeof globalThis === 'undefined' ||
    !globalThis.crypto ||
    !globalThis.crypto.subtle
  ) {
    throw new Error(
      'Web Crypto API tidak tersedia. Gunakan browser modern melalui HTTPS atau localhost.'
    );
  }
  return globalThis.crypto.subtle;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSaltHex(length = 16): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

/**
 * Menghasilkan hash SHA-256 salted untuk PIN admin menggunakan Web Crypto API.
 * Catatan: ini hanya pembatas akses lokal, bukan pengganti keamanan server-side.
 */
export async function hashPin(pin: string, saltHex: string): Promise<string> {
  const subtle = ensureWebCrypto();
  const encoder = new TextEncoder();
  const data = encoder.encode(`${saltHex}:${pin}`);
  const digest = await subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i += 1) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function validatePinFormat(pin: string): string | null {
  const clean = pin.trim();
  if (!clean) return 'PIN wajib diisi.';
  if (!/^\d+$/.test(clean)) return 'PIN hanya boleh berisi angka.';
  if (clean.length < 4 || clean.length > 8) {
    return 'PIN harus terdiri dari 4 hingga 8 digit angka.';
  }
  return null;
}

export function validateUsernameFormat(username: string): string | null {
  const clean = username.trim();
  if (!clean) return 'Username wajib diisi.';
  if (clean.length < 3 || clean.length > 32) {
    return 'Username harus terdiri dari 3 hingga 32 karakter.';
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(clean)) {
    return 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.';
  }
  return null;
}

export function isAdminConfigured(): boolean {
  const settings = loadSettings();
  return Boolean(settings.adminPinHash && settings.adminPinSalt);
}

export function isSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSessionActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Abaikan jika sessionStorage dibatasi browser
  }
}

export async function verifyPinAgainstSettings(
  pin: string,
  settings: AppSettings
): Promise<boolean> {
  if (!settings.adminPinHash || !settings.adminPinSalt) return false;
  const computed = await hashPin(pin.trim(), settings.adminPinSalt);
  return timingSafeEqualHex(computed, settings.adminPinHash);
}

export async function setupAdminAccount(
  username: string,
  pin: string
): Promise<AppSettings> {
  const userErr = validateUsernameFormat(username);
  if (userErr) throw new Error(userErr);

  const pinErr = validatePinFormat(pin);
  if (pinErr) throw new Error(pinErr);

  const salt = generateSaltHex();
  const hash = await hashPin(pin.trim(), salt);
  const current = loadSettings();

  const updated: AppSettings = {
    ...current,
    adminUsername: username.trim(),
    adminPinSalt: salt,
    adminPinHash: hash,
  };
  saveSettings(updated);
  setSessionActive(true);
  return updated;
}

export async function loginAdmin(
  username: string,
  pin: string
): Promise<{ ok: boolean; error?: string }> {
  const userErr = validateUsernameFormat(username);
  if (userErr) return { ok: false, error: userErr };

  const pinErr = validatePinFormat(pin);
  if (pinErr) return { ok: false, error: pinErr };

  const settings = loadSettings();
  if (!settings.adminPinHash || !settings.adminPinSalt) {
    return {
      ok: false,
      error: 'PIN admin belum dikonfigurasi. Lakukan pengaturan awal terlebih dahulu.',
    };
  }

  const usernameMatches =
    settings.adminUsername.trim().toLowerCase() === username.trim().toLowerCase();
  const pinMatches = await verifyPinAgainstSettings(pin, settings);

  if (!usernameMatches || !pinMatches) {
    return { ok: false, error: 'Username atau PIN tidak sesuai.' };
  }

  setSessionActive(true);
  return { ok: true };
}

export function logoutAdmin(): void {
  setSessionActive(false);
}

export async function changeAdminPin(
  currentPin: string,
  newPin: string
): Promise<void> {
  const pinErr = validatePinFormat(newPin);
  if (pinErr) throw new Error(pinErr);

  const settings = loadSettings();
  const validCurrent = await verifyPinAgainstSettings(currentPin, settings);
  if (!validCurrent) {
    throw new Error('PIN saat ini tidak sesuai.');
  }

  const newSalt = generateSaltHex();
  const newHash = await hashPin(newPin.trim(), newSalt);

  saveSettings({
    ...settings,
    adminPinSalt: newSalt,
    adminPinHash: newHash,
  });
}

export function updateGeneralSettings(params: {
  adminUsername: string;
  organizationName: string;
  scanCooldownSeconds: number;
}): AppSettings {
  const userErr = validateUsernameFormat(params.adminUsername);
  if (userErr) throw new Error(userErr);

  const cooldown = Math.round(params.scanCooldownSeconds);
  if (Number.isNaN(cooldown) || cooldown < 1 || cooldown > 15) {
    throw new Error('Jeda pemindaian ulang harus antara 1 hingga 15 detik.');
  }

  const current = loadSettings();
  const updated: AppSettings = {
    ...current,
    adminUsername: params.adminUsername.trim(),
    organizationName: params.organizationName.trim() || 'HADIRIN',
    scanCooldownSeconds: cooldown,
  };
  saveSettings(updated);
  return updated;
}
