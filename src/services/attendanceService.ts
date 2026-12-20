import {
  getAllGroups,
  getAllMembers,
  getAttendancesByDate,
  promisifyRequest,
  STORES,
  withTransaction,
} from '../database/db';
import type {
  AttendanceMode,
  AttendanceRecord,
  Group,
  Member,
  ScanLookupResult,
  TodayScanLogItem,
} from '../types';
import { getLocalDateString, getLocalTimeString } from '../utils/date';
import { generateId } from '../utils/id';

/**
 * Evaluasi murni apakah anggota diizinkan melakukan absensi masuk/pulang.
 * Dipisahkan agar aturan bisnis dapat diuji secara deterministik.
 */
export function evaluateAttendanceEligibility(params: {
  rawInput: string;
  mode: AttendanceMode;
  date: string;
  member?: Member;
  groupName?: string;
  existingRecord?: AttendanceRecord;
}): ScanLookupResult {
  const cleanInput = params.rawInput.trim();
  if (!cleanInput) {
    return {
      allowed: false,
      code: 'empty_token',
      message: 'Kode QR atau nomor identitas tidak boleh kosong.',
      mode: params.mode,
      date: params.date,
      rawInput: params.rawInput,
    };
  }

  if (!params.member) {
    return {
      allowed: false,
      code: 'unknown_qr',
      message: 'QR Code atau kode anggota tidak dikenal dalam database lokal.',
      mode: params.mode,
      date: params.date,
      rawInput: cleanInput,
    };
  }

  if (params.member.status !== 'active') {
    return {
      allowed: false,
      code: 'inactive_member',
      message: `Anggota "${params.member.fullName}" berstatus nonaktif dan tidak diizinkan melakukan absensi.`,
      mode: params.mode,
      date: params.date,
      rawInput: cleanInput,
      member: params.member,
      groupName: params.groupName ?? 'Tanpa kelompok',
      existingRecord: params.existingRecord,
    };
  }

  if (params.mode === 'check_in') {
    if (params.existingRecord) {
      return {
        allowed: false,
        code: 'already_checked_in',
        message: `Anggota sudah melakukan absensi masuk pada ${params.existingRecord.checkInTime.slice(0, 5)} hari ini.`,
        mode: params.mode,
        date: params.date,
        rawInput: cleanInput,
        member: params.member,
        groupName: params.groupName ?? 'Tanpa kelompok',
        existingRecord: params.existingRecord,
      };
    }

    return {
      allowed: true,
      mode: params.mode,
      date: params.date,
      rawInput: cleanInput,
      member: params.member,
      groupName: params.groupName ?? 'Tanpa kelompok',
    };
  }

  // Mode: check_out
  if (!params.existingRecord) {
    return {
      allowed: false,
      code: 'not_checked_in_yet',
      message:
        'Absensi pulang ditolak karena anggota belum melakukan absensi masuk hari ini.',
      mode: params.mode,
      date: params.date,
      rawInput: cleanInput,
      member: params.member,
      groupName: params.groupName ?? 'Tanpa kelompok',
    };
  }

  if (params.existingRecord.checkOutTime) {
    return {
      allowed: false,
      code: 'already_checked_out',
      message: `Anggota sudah melakukan absensi pulang pada ${params.existingRecord.checkOutTime.slice(0, 5)} hari ini.`,
      mode: params.mode,
      date: params.date,
      rawInput: cleanInput,
      member: params.member,
      groupName: params.groupName ?? 'Tanpa kelompok',
      existingRecord: params.existingRecord,
    };
  }

  return {
    allowed: true,
    mode: params.mode,
    date: params.date,
    rawInput: cleanInput,
    member: params.member,
    groupName: params.groupName ?? 'Tanpa kelompok',
    existingRecord: params.existingRecord,
  };
}

/**
 * Mencegah pemindaian token yang sama berulang kali dalam rentang cooldown.
 */
export function shouldThrottleScan(params: {
  token: string;
  lastToken: string | null;
  lastTimestampMs: number;
  nowMs: number;
  cooldownSeconds: number;
}): boolean {
  const normalized = params.token.trim().toUpperCase();
  if (!normalized || !params.lastToken) return false;
  if (normalized !== params.lastToken.trim().toUpperCase()) return false;
  const elapsedMs = params.nowMs - params.lastTimestampMs;
  return elapsedMs >= 0 && elapsedMs < params.cooldownSeconds * 1000;
}

/**
 * Mencari anggota dari hasil pemindaian QR (hanya mencocokkan qrToken)
 * atau dari input manual (mencocokkan qrToken, atau nomor identitas jika allowIdentityFallback=true).
 */
export async function lookupMemberForAttendance(
  rawInput: string,
  mode: AttendanceMode,
  options?: {
    date?: string;
    allowIdentityFallback?: boolean;
  }
): Promise<ScanLookupResult> {
  const date = options?.date ?? getLocalDateString();
  const clean = rawInput.trim();
  if (!clean) {
    return evaluateAttendanceEligibility({ rawInput, mode, date });
  }

  const normalizedUpper = clean.toUpperCase();
  const [members, groups] = await Promise.all([getAllMembers(), getAllGroups()]);

  let matchedMember = members.find(
    (m) => m.qrToken.trim().toUpperCase() === normalizedUpper
  );

  if (!matchedMember && options?.allowIdentityFallback) {
    const normalizedLower = clean.toLowerCase();
    matchedMember = members.find(
      (m) => m.identityNumber.trim().toLowerCase() === normalizedLower
    );
  }

  if (!matchedMember) {
    return evaluateAttendanceEligibility({ rawInput: clean, mode, date });
  }

  const groupName =
    groups.find((g) => g.id === matchedMember.groupId)?.name ?? 'Tanpa kelompok';

  const existingRecord = await getAttendanceByMemberAndDate(matchedMember.id, date);

  return evaluateAttendanceEligibility({
    rawInput: clean,
    mode,
    date,
    member: matchedMember,
    groupName,
    existingRecord,
  });
}

export async function getAttendanceByMemberAndDate(
  memberId: string,
  date: string
): Promise<AttendanceRecord | undefined> {
  return withTransaction(STORES.ATTENDANCES, 'readonly', async (tx) => {
    const index = tx.objectStore(STORES.ATTENDANCES).index('member_date');
    const result = await promisifyRequest(index.get([memberId, date]));
    return result as AttendanceRecord | undefined;
  });
}

/**
 * Menyimpan absensi masuk atau pulang dalam satu transaksi IndexedDB atomik.
 * Selalu memvalidasi ulang status aktif dan mencegah duplikasi catatan per tanggal.
 */
export async function recordAttendance(
  memberId: string,
  mode: AttendanceMode,
  targetDate?: string
): Promise<AttendanceRecord> {
  const now = new Date();
  const date = targetDate ?? getLocalDateString(now);
  const time = getLocalTimeString(now);
  const nowIso = now.toISOString();

  return withTransaction(
    [STORES.MEMBERS, STORES.GROUPS, STORES.ATTENDANCES],
    'readwrite',
    async (tx) => {
      const memberStore = tx.objectStore(STORES.MEMBERS);
      const groupStore = tx.objectStore(STORES.GROUPS);
      const attendanceStore = tx.objectStore(STORES.ATTENDANCES);
      const memberDateIndex = attendanceStore.index('member_date');

      const member = (await promisifyRequest(memberStore.get(memberId))) as
        | Member
        | undefined;
      if (!member) {
        throw new Error('Data anggota tidak ditemukan di database.');
      }

      const group = (await promisifyRequest(groupStore.get(member.groupId))) as
        | Group
        | undefined;
      const existing = (await promisifyRequest(
        memberDateIndex.get([memberId, date])
      )) as AttendanceRecord | undefined;

      const check = evaluateAttendanceEligibility({
        rawInput: member.qrToken,
        mode,
        date,
        member,
        groupName: group?.name,
        existingRecord: existing,
      });

      if (!check.allowed) {
        throw new Error(check.message ?? 'Absensi tidak dapat disimpan.');
      }

      if (mode === 'check_in') {
        const record: AttendanceRecord = {
          id: generateId('att'),
          memberId: member.id,
          date,
          checkInTime: time,
          checkOutTime: null,
          status: 'Hadir',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await promisifyRequest(attendanceStore.add(record));
        return record;
      }

      if (!existing) {
        throw new Error(
          'Absensi pulang ditolak karena belum ada catatan masuk hari ini.'
        );
      }

      const updated: AttendanceRecord = {
        ...existing,
        checkOutTime: time,
        status: 'Lengkap',
        updatedAt: nowIso,
      };
      await promisifyRequest(attendanceStore.put(updated));
      return updated;
    }
  );
}

export async function getTodayScanOverview(targetDate: string = getLocalDateString()): Promise<{
  checkedInCount: number;
  checkedOutCount: number;
  activeMembers: number;
  recentLogs: TodayScanLogItem[];
}> {
  const [members, groups, attendances] = await Promise.all([
    getAllMembers(),
    getAllGroups(),
    getAttendancesByDate(targetDate),
  ]);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const groupMap = new Map(groups.map((g) => [g.id, g.name]));
  const activeMemberList = members.filter((m) => m.status === 'active');
  const activeMemberIds = new Set(activeMemberList.map((m) => m.id));
  const activeMembers = activeMemberList.length;

  const activeAttendances = attendances.filter((a) => activeMemberIds.has(a.memberId));
  const checkedInCount = activeAttendances.length;
  const checkedOutCount = activeAttendances.filter((a) => Boolean(a.checkOutTime)).length;

  const recentLogs: TodayScanLogItem[] = [...attendances]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6)
    .map((record) => {
      const member = memberMap.get(record.memberId);
      return {
        id: record.id,
        memberId: record.memberId,
        memberName: member?.fullName ?? 'Anggota terhapus',
        identityNumber: member?.identityNumber ?? '—',
        groupName: member ? groupMap.get(member.groupId) ?? 'Tanpa kelompok' : '—',
        photoDataUrl: member?.photoDataUrl ?? '',
        checkInTime: record.checkInTime,
        checkOutTime: record.checkOutTime,
        status: record.status,
        updatedAt: record.updatedAt,
      };
    });

  return {
    checkedInCount,
    checkedOutCount,
    activeMembers,
    recentLogs,
  };
}
