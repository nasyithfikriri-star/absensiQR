/**
 * Utilitas pembuatan ID unik dan token QR Code acak.
 * QR Code hanya berisi token acak tanpa informasi pribadi anggota.
 */

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  const random = Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export function generateQrToken(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const length = 12;
  let token = '';

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      token += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      token += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return `HDR-${token.slice(0, 4)}-${token.slice(4, 8)}-${token.slice(8, 12)}`;
}
