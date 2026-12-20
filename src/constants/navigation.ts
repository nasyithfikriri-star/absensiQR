import type { NavItemConfig } from '../types';

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Beranda',
    description: 'Ringkasan kehadiran harian dan aktivitas terbaru dari IndexedDB.',
    stage: 1,
  },
  {
    id: 'scan',
    label: 'Pindai QR',
    shortLabel: 'Pindai',
    description: 'Pemindaian QR Code kamera atau input manual untuk absensi masuk dan pulang.',
    stage: 3,
  },
  {
    id: 'members',
    label: 'Anggota',
    shortLabel: 'Anggota',
    description: 'Kelola data anggota, foto profil wajib, status aktif, dan token QR unik.',
    stage: 2,
  },
  {
    id: 'groups',
    label: 'Kelompok',
    shortLabel: 'Kelompok',
    description: 'Atur kelompok anggota, jumlah peserta, serta pemindahan sebelum penghapusan.',
    stage: 2,
  },
  {
    id: 'history',
    label: 'Riwayat Absensi',
    shortLabel: 'Riwayat',
    description: 'Telusuri catatan masuk dan pulang berdasarkan tanggal, kelompok, dan status.',
    stage: 4,
  },
  {
    id: 'reports',
    label: 'Laporan Excel',
    shortLabel: 'Laporan',
    description: 'Ekspor laporan harian, rentang tanggal, atau per kelompok menggunakan SheetJS.',
    stage: 4,
  },
  {
    id: 'cards',
    label: 'Kartu QR',
    shortLabel: 'Kartu',
    description: 'Cetak kartu identitas QR anggota satuan atau massal pada layout kertas A4.',
    stage: 5,
  },
  {
    id: 'backup',
    label: 'Backup & Restore',
    shortLabel: 'Backup',
    description: 'Cadangkan dan pulihkan seluruh data termasuk foto anggota dalam satu berkas.',
    stage: 5,
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    shortLabel: 'Setelan',
    description: 'Konfigurasi username, PIN admin ter-hash lokal, dan preferensi aplikasi.',
    stage: 6,
  },
];

export const PRIMARY_MOBILE_ROUTES = ['dashboard', 'scan', 'members', 'history'] as const;
