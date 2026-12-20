import { getAllAttendances, getAllGroups, getAllMembers } from '../database/db';
import type {
  AttendanceHistoryFilters,
  AttendanceHistoryRow,
  AttendanceRecord,
  AttendanceSortDirection,
  AttendanceSortField,
  Group,
  Member,
} from '../types';

/**
 * Menggabungkan catatan absensi, anggota, dan kelompok menjadi baris riwayat siap tampil/ekspor.
 */
export function buildAttendanceHistoryRows(
  attendances: AttendanceRecord[],
  members: Member[],
  groups: Group[]
): AttendanceHistoryRow[] {
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const groupMap = new Map(groups.map((g) => [g.id, g.name]));

  return attendances.map((record) => {
    const member = memberMap.get(record.memberId);
    const groupId = member?.groupId ?? '';
    const groupName = member
      ? groupMap.get(member.groupId) ?? 'Tanpa kelompok'
      : '—';

    return {
      id: record.id,
      memberId: record.memberId,
      memberName: member?.fullName ?? 'Anggota terhapus',
      identityNumber: member?.identityNumber ?? '—',
      groupId,
      groupName,
      photoDataUrl: member?.photoDataUrl ?? '',
      date: record.date,
      checkInTime: record.checkInTime,
      checkOutTime: record.checkOutTime,
      status: record.status,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  });
}

export function filterAndSortHistory(
  rows: AttendanceHistoryRow[],
  filters: AttendanceHistoryFilters,
  sortField: AttendanceSortField,
  sortDirection: AttendanceSortDirection
): AttendanceHistoryRow[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = rows.filter((row) => {
    if (filters.date && row.date !== filters.date) {
      return false;
    }
    if (filters.groupId !== 'all' && row.groupId !== filters.groupId) {
      return false;
    }
    if (filters.status !== 'all' && row.status !== filters.status) {
      return false;
    }
    if (query) {
      const matched =
        row.memberName.toLowerCase().includes(query) ||
        row.identityNumber.toLowerCase().includes(query) ||
        row.groupName.toLowerCase().includes(query) ||
        row.id.toLowerCase().includes(query);
      if (!matched) return false;
    }
    return true;
  });

  const multiplier = sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case 'date':
        comparison = a.date.localeCompare(b.date);
        if (comparison === 0) {
          comparison = a.checkInTime.localeCompare(b.checkInTime);
        }
        break;
      case 'memberName':
        comparison = a.memberName.localeCompare(b.memberName, 'id-ID');
        break;
      case 'groupName':
        comparison = a.groupName.localeCompare(b.groupName, 'id-ID');
        break;
      case 'checkInTime':
        comparison = a.checkInTime.localeCompare(b.checkInTime);
        break;
      case 'checkOutTime':
        comparison = (a.checkOutTime ?? '').localeCompare(b.checkOutTime ?? '');
        break;
      case 'status':
        comparison = a.status.localeCompare(b.status, 'id-ID');
        break;
    }
    return comparison * multiplier;
  });
}

export async function loadAttendanceHistory(): Promise<{
  rows: AttendanceHistoryRow[];
  groups: Group[];
}> {
  const [attendances, members, groups] = await Promise.all([
    getAllAttendances(),
    getAllMembers(),
    getAllGroups(),
  ]);

  const sortedGroups = [...groups].sort((a, b) =>
    a.name.localeCompare(b.name, 'id-ID')
  );
  const rows = buildAttendanceHistoryRows(attendances, members, sortedGroups);

  return { rows, groups: sortedGroups };
}
