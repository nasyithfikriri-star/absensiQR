export interface CameraOption {
  id: string;
  label: string;
}

const REAR_CAMERA_KEYWORDS = [
  'back',
  'rear',
  'environment',
  'belakang',
  'main',
  'wide',
  'world',
];

const FRONT_CAMERA_KEYWORDS = ['front', 'user', 'depan', 'selfie', 'facetime'];

/**
 * Memilih ID kamera dengan memprioritaskan kamera belakang pada HP.
 */
export function selectPreferredCameraId(cameras: CameraOption[]): string | null {
  if (cameras.length === 0) return null;
  if (cameras.length === 1) return cameras[0].id;

  const rearMatch = cameras.find((cam) => {
    const label = cam.label.toLowerCase();
    return REAR_CAMERA_KEYWORDS.some((kw) => label.includes(kw));
  });
  if (rearMatch) return rearMatch.id;

  const nonFrontMatch = cameras.find((cam) => {
    const label = cam.label.toLowerCase();
    return !FRONT_CAMERA_KEYWORDS.some((kw) => label.includes(kw));
  });
  if (nonFrontMatch) return nonFrontMatch.id;

  // Pada banyak perangkat mobile, kamera belakang biasanya muncul terakhir
  return cameras[cameras.length - 1].id;
}

export function formatCameraLabel(camera: CameraOption, index: number): string {
  const trimmed = camera.label.trim();
  if (trimmed) return trimmed;
  return `Kamera ${index + 1}`;
}

export function mapCameraErrorMessage(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : 'Tidak dapat mengakses kamera perangkat.';
  const lower = raw.toLowerCase();

  if (
    lower.includes('notallowederror') ||
    lower.includes('permission denied') ||
    lower.includes('permission dismissed')
  ) {
    return 'Izin akses kamera ditolak. Aktifkan izin kamera pada pengaturan browser lalu coba lagi.';
  }
  if (lower.includes('notfounderror') || lower.includes('no camera')) {
    return 'Kamera tidak ditemukan pada perangkat ini. Gunakan input manual sebagai alternatif.';
  }
  if (
    lower.includes('notreadableerror') ||
    lower.includes('could not start video source')
  ) {
    return 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi lain lalu coba mulai ulang.';
  }
  if (lower.includes('secure context') || lower.includes('https')) {
    return 'Akses kamera memerlukan koneksi HTTPS (atau localhost). Gunakan input manual sementara.';
  }
  return raw;
}
