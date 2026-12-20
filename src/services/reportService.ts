import * as XLSX from 'xlsx';
import type {
  AttendanceHistoryRow,
  Group,
  ReportFilterOptions,
} from '../types';
import { getLocalDateString, getLocalTimeString } from '../utils/date';

export interface ExcelAttendanceRow {
  No: number;
  'ID Absensi': string;
  'Nama Anggota': string;
  'Nomor Identitas': string;
  Kelompok: string;
  Tanggal: string;
  'Waktu Masuk': string;
  'Waktu Pulang': string;
  Status: string;
}

export function validateReportOptions(options: ReportFilterOptions): string | null {
  if (options.mode === 'daily' && !options.dailyDate) {
    return 'Pilih tanggal laporan harian terlebih dahulu.';
  }
  if (options.mode === 'range') {
    if (!options.startDate || !options.endDate) {
      return 'Pilih tanggal mulai dan tanggal akhir.';
    }
    if (options.startDate > options.endDate) {
      return 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.';
    }
  }
  if (options.mode === 'group') {
    if (!options.groupId) {
      return 'Pilih kelompok terlebih dahulu.';
    }
    if (options.useDateRangeInGroup) {
      if (!options.startDate || !options.endDate) {
        return 'Lengkapi tanggal mulai dan tanggal akhir filter kelompok.';
      }
      if (options.startDate > options.endDate) {
        return 'Tanggal mulai tidak boleh lebih besar dari tanggal akhir.';
      }
    }
  }
  return null;
}

export function filterRowsForReport(
  rows: AttendanceHistoryRow[],
  options: ReportFilterOptions
): AttendanceHistoryRow[] {
  const filtered = rows.filter((row) => {
    switch (options.mode) {
      case 'daily':
        return row.date === options.dailyDate;
      case 'range':
        return row.date >= options.startDate && row.date <= options.endDate;
      case 'group': {
        if (row.groupId !== options.groupId) return false;
        if (options.useDateRangeInGroup) {
          return row.date >= options.startDate && row.date <= options.endDate;
        }
        return true;
      }
      case 'all':
        return true;
    }
  });

  // Urutkan konsisten berdasarkan tanggal naik lalu waktu masuk naik lalu nama
  return [...filtered].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    const byTime = a.checkInTime.localeCompare(b.checkInTime);
    if (byTime !== 0) return byTime;
    return a.memberName.localeCompare(b.memberName, 'id-ID');
  });
}

export function buildExcelRows(rows: AttendanceHistoryRow[]): ExcelAttendanceRow[] {
  return rows.map((row, index) => ({
    No: index + 1,
    'ID Absensi': row.id,
    'Nama Anggota': row.memberName,
    'Nomor Identitas': row.identityNumber,
    Kelompok: row.groupName,
    Tanggal: row.date,
    'Waktu Masuk': row.checkInTime,
    'Waktu Pulang': row.checkOutTime ?? '-',
    Status: row.status,
  }));
}

export function describeReportScope(
  options: ReportFilterOptions,
  groups: Group[]
): { label: string; filenameSlug: string } {
  switch (options.mode) {
    case 'daily':
      return {
        label: `Laporan Harian (${options.dailyDate})`,
        filenameSlug: `harian_${options.dailyDate}`,
      };
    case 'range':
      return {
        label: `Rentang Tanggal (${options.startDate} s.d. ${options.endDate})`,
        filenameSlug: `rentang_${options.startDate}_${options.endDate}`,
      };
    case 'group': {
      const groupName =
        groups.find((g) => g.id === options.groupId)?.name ?? 'kelompok';
      const safeName = groupName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const rangeText = options.useDateRangeInGroup
        ? ` (${options.startDate} s.d. ${options.endDate})`
        : ' (Semua tanggal)';
      return {
        label: `Kelompok ${groupName}${rangeText}`,
        filenameSlug: `kelompok_${safeName || 'data'}${
          options.useDateRangeInGroup ? `_${options.startDate}_${options.endDate}` : ''
        }`,
      };
    }
    case 'all':
      return {
        label: 'Seluruh Data Absensi',
        filenameSlug: `semua_data_${getLocalDateString()}`,
      };
  }
}

export function createReportWorkbook(
  rows: AttendanceHistoryRow[],
  scopeLabel: string
): XLSX.WorkBook {
  const excelRows = buildExcelRows(rows);
  const workbook = XLSX.utils.book_new();

  const dataSheet = XLSX.utils.json_to_sheet(excelRows);
  dataSheet['!cols'] = [
    { wch: 6 }, // No
    { wch: 24 }, // ID Absensi
    { wch: 28 }, // Nama Anggota
    { wch: 18 }, // Nomor Identitas
    { wch: 22 }, // Kelompok
    { wch: 14 }, // Tanggal
    { wch: 14 }, // Waktu Masuk
    { wch: 14 }, // Waktu Pulang
    { wch: 12 }, // Status
  ];
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Data Absensi');

  const completeCount = rows.filter((r) => Boolean(r.checkOutTime)).length;
  const checkInOnlyCount = rows.length - completeCount;
  const nowStamp = `${getLocalDateString()} ${getLocalTimeString()}`;

  const summaryRows = [
    { Keterangan: 'Aplikasi', Nilai: 'HADIRIN' },
    { Keterangan: 'Cakupan Laporan', Nilai: scopeLabel },
    { Keterangan: 'Waktu Ekspor', Nilai: nowStamp },
    { Keterangan: 'Total Catatan Absensi', Nilai: rows.length },
    { Keterangan: 'Status Lengkap (Masuk & Pulang)', Nilai: completeCount },
    { Keterangan: 'Status Hadir (Belum Pulang)', Nilai: checkInOnlyCount },
  ];
  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 32 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan');

  return workbook;
}

export function exportReportToExcel(
  rows: AttendanceHistoryRow[],
  options: ReportFilterOptions,
  groups: Group[]
): { filename: string; rowCount: number } {
  const validationError = validateReportOptions(options);
  if (validationError) {
    throw new Error(validationError);
  }

  const filtered = filterRowsForReport(rows, options);
  if (filtered.length === 0) {
    throw new Error('Tidak ada catatan absensi yang cocok dengan filter laporan.');
  }

  const { label, filenameSlug } = describeReportScope(options, groups);
  const workbook = createReportWorkbook(filtered, label);
  const filename = `HADIRIN_Absensi_${filenameSlug}.xlsx`;

  XLSX.writeFile(workbook, filename);
  return { filename, rowCount: filtered.length };
}
