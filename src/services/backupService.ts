import {
  DB_VERSION,
  getAllAttendances,
  getAllGroups,
  getAllMembers,
  promisifyRequest,
  STORES,
  withTransaction,
} from '../database/db';
import type {
  AttendanceRecord,
  BackupCounts,
  BackupPayload,
  BackupValidationResult,
  Group,
  Member,
} from '../types';
import { getLocalDateString, getLocalTimeString } from '../utils/date';

export const BACKUP_FORMAT = 'HADIRIN_BACKUP' as const;
export const BACKUP_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function buildBackupPayload(
  groups: Group[],
  members: Member[],
  attendances: AttendanceRecord[]
): BackupPayload {
  const membersWithPhoto = members.filter(
    (m) => typeof m.photoDataUrl === 'string' && m.photoDataUrl.startsWith('data:image/')
  ).length;

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    counts: {
      groups: groups.length,
      members: members.length,
      membersWithPhoto,
      attendances: attendances.length,
    },
    data: {
      groups,
      members,
      attendances,
    },
  };
}

/**
 * Validasi ketat struktur, tipe, keunikan kunci, keberadaan foto,
 * serta integritas relasi (groupId -> groups, memberId -> members).
 */
export function validateBackupPayload(raw: unknown): BackupValidationResult {
  const errors: string[] = [];

  if (!isRecord(raw)) {
    return { valid: false, errors: ['Format berkas harus berupa objek JSON yang valid.'] };
  }

  if (raw.format !== BACKUP_FORMAT) {
    errors.push(`Penanda format tidak sesuai (harus "${BACKUP_FORMAT}").`);
  }

  if (typeof raw.version !== 'number' || raw.version < 1) {
    errors.push('Versi format backup tidak valid.');
  }

  if (!isRecord(raw.data)) {
    return {
      valid: false,
      errors: [...errors, 'Properti "data" tidak ditemukan atau tidak valid.'],
    };
  }

  const { groups: rawGroups, members: rawMembers, attendances: rawAttendances } = raw.data;
  if (!Array.isArray(rawGroups) || !Array.isArray(rawMembers) || !Array.isArray(rawAttendances)) {
    return {
      valid: false,
      errors: [
        ...errors,
        'Data backup wajib memiliki array "groups", "members", dan "attendances".',
      ],
    };
  }

  // Validasi Groups
  const groupIds = new Set<string>();
  const validGroups: Group[] = [];
  rawGroups.forEach((item, idx) => {
    if (!isRecord(item) || !isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
      errors.push(`Data kelompok indeks #${idx} tidak valid (id dan name wajib ada).`);
      return;
    }
    if (groupIds.has(item.id)) {
      errors.push(`ID kelompok ganda ditemukan: "${item.id}".`);
      return;
    }
    groupIds.add(item.id);
    const nowIso = new Date().toISOString();
    validGroups.push({
      id: item.id,
      name: item.name,
      description: typeof item.description === 'string' ? item.description : undefined,
      createdAt: isNonEmptyString(item.createdAt) ? item.createdAt : nowIso,
      updatedAt: isNonEmptyString(item.updatedAt) ? item.updatedAt : nowIso,
    });
  });

  // Validasi Members + Foto + Token QR unik + relasi groupId
  const memberIds = new Set<string>();
  const qrTokens = new Set<string>();
  const validMembers: Member[] = [];
  let membersWithPhoto = 0;

  rawMembers.forEach((item, idx) => {
    if (!isRecord(item)) {
      errors.push(`Data anggota indeks #${idx} bukan objek yang valid.`);
      return;
    }
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.fullName) ||
      !isNonEmptyString(item.identityNumber) ||
      !isNonEmptyString(item.groupId) ||
      !isNonEmptyString(item.qrToken)
    ) {
      errors.push(`Data anggota indeks #${idx} memiliki kolom wajib yang kosong.`);
      return;
    }
    if (memberIds.has(item.id)) {
      errors.push(`ID anggota ganda ditemukan: "${item.id}".`);
      return;
    }
    const normalizedToken = item.qrToken.trim().toUpperCase();
    if (qrTokens.has(normalizedToken)) {
      errors.push(`Token QR ganda ditemukan: "${item.qrToken}".`);
      return;
    }
    if (!groupIds.has(item.groupId)) {
      errors.push(
        `Relasi rusak: anggota "${item.fullName}" merujuk kelompok "${item.groupId}" yang tidak ada.`
      );
      return;
    }
    if (item.status !== 'active' && item.status !== 'inactive') {
      errors.push(`Status anggota "${item.fullName}" tidak valid (harus active/inactive).`);
      return;
    }
    if (typeof item.photoDataUrl !== 'string' || !item.photoDataUrl.startsWith('data:image/')) {
      errors.push(
        `Foto anggota "${item.fullName}" tidak tersedia atau bukan format Data URL gambar.`
      );
      return;
    }

    memberIds.add(item.id);
    qrTokens.add(normalizedToken);
    membersWithPhoto += 1;
    const nowIso = new Date().toISOString();
    validMembers.push({
      id: item.id,
      fullName: item.fullName,
      identityNumber: item.identityNumber,
      groupId: item.groupId,
      photoDataUrl: item.photoDataUrl,
      qrToken: item.qrToken,
      status: item.status,
      createdAt: isNonEmptyString(item.createdAt) ? item.createdAt : nowIso,
      updatedAt: isNonEmptyString(item.updatedAt) ? item.updatedAt : nowIso,
    });
  });

  // Validasi Attendances + relasi memberId + keunikan memberId+date
  const attendanceIds = new Set<string>();
  const memberDatePairs = new Set<string>();
  const validAttendances: AttendanceRecord[] = [];
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const timePattern = /^\d{2}:\d{2}:\d{2}$/;

  rawAttendances.forEach((item, idx) => {
    if (!isRecord(item)) {
      errors.push(`Catatan absensi indeks #${idx} bukan objek yang valid.`);
      return;
    }
    if (
      !isNonEmptyString(item.id) ||
      !isNonEmptyString(item.memberId) ||
      !isNonEmptyString(item.date) ||
      !isNonEmptyString(item.checkInTime)
    ) {
      errors.push(`Catatan absensi indeks #${idx} memiliki kolom wajib yang kosong.`);
      return;
    }
    if (!datePattern.test(item.date)) {
      errors.push(`Format tanggal absensi tidak valid pada ID "${item.id}": ${item.date}`);
      return;
    }
    if (!timePattern.test(item.checkInTime)) {
      errors.push(
        `Format waktu masuk tidak valid pada ID "${item.id}": ${item.checkInTime}`
      );
      return;
    }
    if (item.checkOutTime !== null && item.checkOutTime !== undefined) {
      if (typeof item.checkOutTime !== 'string' || !timePattern.test(item.checkOutTime)) {
        errors.push(`Format waktu pulang tidak valid pada ID "${item.id}".`);
        return;
      }
    }
    if (attendanceIds.has(item.id)) {
      errors.push(`ID absensi ganda ditemukan: "${item.id}".`);
      return;
    }
    if (!memberIds.has(item.memberId)) {
      errors.push(
        `Relasi rusak: absensi "${item.id}" merujuk anggota "${item.memberId}" yang tidak ada.`
      );
      return;
    }
    const pairKey = `${item.memberId}__${item.date}`;
    if (memberDatePairs.has(pairKey)) {
      errors.push(
        `Duplikasi absensi harian terdeteksi untuk anggota "${item.memberId}" pada ${item.date}.`
      );
      return;
    }
    if (item.status !== 'Hadir' && item.status !== 'Lengkap') {
      errors.push(`Status absensi tidak valid pada ID "${item.id}".`);
      return;
    }

    attendanceIds.add(item.id);
    memberDatePairs.add(pairKey);
    const nowIso = new Date().toISOString();
    validAttendances.push({
      id: item.id,
      memberId: item.memberId,
      date: item.date,
      checkInTime: item.checkInTime,
      checkOutTime: typeof item.checkOutTime === 'string' ? item.checkOutTime : null,
      status: item.status,
      createdAt: isNonEmptyString(item.createdAt) ? item.createdAt : nowIso,
      updatedAt: isNonEmptyString(item.updatedAt) ? item.updatedAt : nowIso,
    });
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    payload: {
      format: BACKUP_FORMAT,
      version: typeof raw.version === 'number' ? raw.version : BACKUP_VERSION,
      schemaVersion:
        typeof raw.schemaVersion === 'number' ? raw.schemaVersion : DB_VERSION,
      exportedAt: isNonEmptyString(raw.exportedAt)
        ? raw.exportedAt
        : new Date().toISOString(),
      counts: {
        groups: validGroups.length,
        members: validMembers.length,
        membersWithPhoto,
        attendances: validAttendances.length,
      },
      data: {
        groups: validGroups,
        members: validMembers,
        attendances: validAttendances,
      },
    },
  };
}

export function parseAndValidateBackupJson(jsonText: string): BackupValidationResult {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateBackupPayload(parsed);
  } catch {
    return {
      valid: false,
      errors: ['Berkas tidak dapat dibaca sebagai JSON yang valid.'],
    };
  }
}

export async function getCurrentDatabaseCounts(): Promise<BackupCounts> {
  const [groups, members, attendances] = await Promise.all([
    getAllGroups(),
    getAllMembers(),
    getAllAttendances(),
  ]);

  const membersWithPhoto = members.filter(
    (m) => typeof m.photoDataUrl === 'string' && m.photoDataUrl.startsWith('data:image/')
  ).length;

  return {
    groups: groups.length,
    members: members.length,
    membersWithPhoto,
    attendances: attendances.length,
  };
}

export async function exportBackupToFile(): Promise<{
  filename: string;
  counts: BackupCounts;
}> {
  const [groups, members, attendances] = await Promise.all([
    getAllGroups(),
    getAllMembers(),
    getAllAttendances(),
  ]);

  const payload = buildBackupPayload(groups, members, attendances);
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const stampDate = getLocalDateString();
  const stampTime = getLocalTimeString().replace(/:/g, '');
  const filename = `HADIRIN_Backup_${stampDate}_${stampTime}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);

  return { filename, counts: payload.counts };
}

/**
 * Memulihkan seluruh database lokal dalam satu transaksi atomik.
 * Jika terjadi kegagalan di tengah proses, seluruh perubahan otomatis di-rollback.
 */
export async function restoreBackupToDatabase(payload: BackupPayload): Promise<BackupCounts> {
  const recheck = validateBackupPayload(payload);
  if (!recheck.valid || !recheck.payload) {
    throw new Error(recheck.errors[0] ?? 'Data backup tidak valid.');
  }

  const verified = recheck.payload;

  await withTransaction(
    [STORES.GROUPS, STORES.MEMBERS, STORES.ATTENDANCES, STORES.META],
    'readwrite',
    async (tx) => {
      const groupStore = tx.objectStore(STORES.GROUPS);
      const memberStore = tx.objectStore(STORES.MEMBERS);
      const attendanceStore = tx.objectStore(STORES.ATTENDANCES);
      const metaStore = tx.objectStore(STORES.META);

      await promisifyRequest(attendanceStore.clear());
      await promisifyRequest(memberStore.clear());
      await promisifyRequest(groupStore.clear());

      for (const group of verified.data.groups) {
        await promisifyRequest(groupStore.add(group));
      }
      for (const member of verified.data.members) {
        await promisifyRequest(memberStore.add(member));
      }
      for (const record of verified.data.attendances) {
        await promisifyRequest(attendanceStore.add(record));
      }

      await promisifyRequest(
        metaStore.put({
          key: 'lastRestoreAt',
          value: new Date().toISOString(),
          sourceExportedAt: verified.exportedAt,
        })
      );
    }
  );

  return verified.counts;
}
