export type NavRoute =
  | 'dashboard'
  | 'scan'
  | 'members'
  | 'groups'
  | 'history'
  | 'reports'
  | 'cards'
  | 'backup'
  | 'settings';

export type MemberStatus = 'active' | 'inactive';

export type AttendanceStatus = 'Hadir' | 'Lengkap';

export interface Group {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  fullName: string;
  identityNumber: string;
  groupId: string;
  photoDataUrl: string;
  qrToken: string;
  status: MemberStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  date: string; // YYYY-MM-DD local device date
  checkInTime: string; // HH:mm:ss local device time
  checkOutTime: string | null;
  status: AttendanceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  adminUsername: string;
  adminPinHash?: string;
  adminPinSalt?: string;
  organizationName?: string;
  scanCooldownSeconds: number;
}

export interface DashboardStats {
  date: string;
  totalMembers: number;
  totalGroups: number;
  activeMembers: number;
  checkedInCount: number;
  checkedOutCount: number;
  notCheckedInCount: number;
  attendancePercentage: number;
}

export interface RecentActivityItem {
  id: string;
  memberId: string;
  memberName: string;
  identityNumber: string;
  groupName: string;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  status: AttendanceStatus;
  updatedAt: string;
}

export interface GroupSummaryItem {
  id: string;
  name: string;
  memberCount: number;
  activeCount: number;
  checkedInToday: number;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export interface NavItemConfig {
  id: NavRoute;
  label: string;
  shortLabel: string;
  description: string;
  stage: number;
}

export interface GroupWithCount extends Group {
  memberCount: number;
  activeCount: number;
}

export interface CreateGroupInput {
  name: string;
  description?: string;
}

export interface UpdateGroupInput {
  id: string;
  name: string;
  description?: string;
}

export interface CreateMemberInput {
  fullName: string;
  identityNumber: string;
  groupId: string;
  photoDataUrl: string;
  status: MemberStatus;
}

export interface UpdateMemberInput {
  id: string;
  fullName: string;
  identityNumber: string;
  groupId: string;
  photoDataUrl: string;
  status: MemberStatus;
}

export interface MemberFilters {
  search: string;
  groupId: string; // 'all' or group ID
  status: 'all' | MemberStatus;
}

export type AttendanceMode = 'check_in' | 'check_out';

export type AttendanceRejectionCode =
  | 'empty_token'
  | 'unknown_qr'
  | 'inactive_member'
  | 'already_checked_in'
  | 'not_checked_in_yet'
  | 'already_checked_out';

export interface ScanLookupResult {
  allowed: boolean;
  code?: AttendanceRejectionCode;
  message?: string;
  mode: AttendanceMode;
  date: string;
  rawInput: string;
  member?: Member;
  groupName?: string;
  existingRecord?: AttendanceRecord;
}

export interface TodayScanLogItem {
  id: string;
  memberId: string;
  memberName: string;
  identityNumber: string;
  groupName: string;
  photoDataUrl: string;
  checkInTime: string;
  checkOutTime: string | null;
  status: AttendanceStatus;
  updatedAt: string;
}

export interface AttendanceHistoryRow {
  id: string;
  memberId: string;
  memberName: string;
  identityNumber: string;
  groupId: string;
  groupName: string;
  photoDataUrl: string;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  status: AttendanceStatus;
  createdAt: string;
  updatedAt: string;
}

export type AttendanceSortField =
  | 'date'
  | 'memberName'
  | 'groupName'
  | 'checkInTime'
  | 'checkOutTime'
  | 'status';

export type AttendanceSortDirection = 'asc' | 'desc';

export interface AttendanceHistoryFilters {
  search: string;
  date: string; // '' means all dates
  groupId: string; // 'all' or group ID
  status: 'all' | AttendanceStatus;
}

export type ReportExportMode = 'daily' | 'range' | 'group' | 'all';

export interface ReportFilterOptions {
  mode: ReportExportMode;
  dailyDate: string;
  startDate: string;
  endDate: string;
  groupId: string;
  useDateRangeInGroup: boolean;
}

export interface BackupCounts {
  groups: number;
  members: number;
  membersWithPhoto: number;
  attendances: number;
}

export interface BackupPayload {
  format: 'HADIRIN_BACKUP';
  version: number;
  schemaVersion: number;
  exportedAt: string;
  counts: BackupCounts;
  data: {
    groups: Group[];
    members: Member[];
    attendances: AttendanceRecord[];
  };
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  payload?: BackupPayload;
}




