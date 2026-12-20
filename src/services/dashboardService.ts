import {
  getAllAttendances,
  getAllGroups,
  getAllMembers,
  getAttendancesByDate,
} from '../database/db';
import type {
  DashboardStats,
  GroupSummaryItem,
  RecentActivityItem,
} from '../types';
import { getLocalDateString } from '../utils/date';

export interface DashboardSnapshot {
  stats: DashboardStats;
  recentActivities: RecentActivityItem[];
  groupSummaries: GroupSummaryItem[];
}

/**
 * Menghitung seluruh statistik dashboard secara langsung dari IndexedDB.
 * Tidak menggunakan angka statis atau data dummy.
 */
export async function loadDashboardSnapshot(
  targetDate: string = getLocalDateString()
): Promise<DashboardSnapshot> {
  const [groups, members, todayAttendances, allAttendances] = await Promise.all([
    getAllGroups(),
    getAllMembers(),
    getAttendancesByDate(targetDate),
    getAllAttendances(),
  ]);

  const groupMap = new Map(groups.map((group) => [group.id, group.name]));
  const memberMap = new Map(members.map((member) => [member.id, member]));

  const activeMembersList = members.filter((member) => member.status === 'active');
  const activeMemberIds = new Set(activeMembersList.map((member) => member.id));

  const checkedInActiveIds = new Set<string>();
  const checkedOutActiveIds = new Set<string>();

  for (const record of todayAttendances) {
    if (!activeMemberIds.has(record.memberId)) continue;
    checkedInActiveIds.add(record.memberId);
    if (record.checkOutTime) {
      checkedOutActiveIds.add(record.memberId);
    }
  }

  const totalMembers = members.length;
  const totalGroups = groups.length;
  const activeMembers = activeMembersList.length;
  const checkedInCount = checkedInActiveIds.size;
  const checkedOutCount = checkedOutActiveIds.size;
  const notCheckedInCount = Math.max(0, activeMembers - checkedInCount);
  const attendancePercentage =
    activeMembers > 0 ? Math.round((checkedInCount / activeMembers) * 1000) / 10 : 0;

  const recentActivities: RecentActivityItem[] = [...allAttendances]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8)
    .map((record) => {
      const member = memberMap.get(record.memberId);
      return {
        id: record.id,
        memberId: record.memberId,
        memberName: member?.fullName ?? 'Anggota terhapus',
        identityNumber: member?.identityNumber ?? '—',
        groupName: member ? groupMap.get(member.groupId) ?? 'Tanpa kelompok' : '—',
        date: record.date,
        checkInTime: record.checkInTime,
        checkOutTime: record.checkOutTime,
        status: record.status,
        updatedAt: record.updatedAt,
      };
    });

  const groupSummaries: GroupSummaryItem[] = groups
    .map((group) => {
      const groupMembers = members.filter((m) => m.groupId === group.id);
      const groupActiveMembers = groupMembers.filter((m) => m.status === 'active');
      const checkedInToday = groupActiveMembers.filter((m) =>
        checkedInActiveIds.has(m.id)
      ).length;

      return {
        id: group.id,
        name: group.name,
        memberCount: groupMembers.length,
        activeCount: groupActiveMembers.length,
        checkedInToday,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));

  return {
    stats: {
      date: targetDate,
      totalMembers,
      totalGroups,
      activeMembers,
      checkedInCount,
      checkedOutCount,
      notCheckedInCount,
      attendancePercentage,
    },
    recentActivities,
    groupSummaries,
  };
}
