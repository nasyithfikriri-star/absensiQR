import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { getMembersByGroupId } from '../../services/groupService';
import type { GroupWithCount, Member } from '../../types';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

interface GroupMembersModalProps {
  open: boolean;
  group: GroupWithCount | null;
  onClose: () => void;
}

export function GroupMembersModal({ open, group, onClose }: GroupMembersModalProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !group) return;
    let active = true;
    setLoading(true);
    setError(null);

    getMembersByGroupId(group.id)
      .then((rows) => {
        if (active) setMembers(rows);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat anggota kelompok.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, group]);

  return (
    <Modal
      open={open}
      title={group ? `Anggota Kelompok: ${group.name}` : 'Anggota Kelompok'}
      description={
        group
          ? `${group.memberCount} total anggota · ${group.activeCount} aktif`
          : undefined
      }
      onClose={onClose}
      maxWidthClass="max-w-xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          Tutup
        </button>
      }
    >
      {error && (
        <div
          role="alert"
          className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 mb-3"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3 py-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="Belum ada anggota"
          description="Kelompok ini belum memiliki anggota terdaftar."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {members.map((member) => (
            <li key={member.id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={member.photoDataUrl}
                  alt={member.fullName}
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1E293B] truncate">
                    {member.fullName}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums truncate">
                    {member.identityNumber}
                  </p>
                </div>
              </div>
              <span
                className={
                  member.status === 'active'
                    ? 'text-xs font-medium text-[#16A34A] whitespace-nowrap shrink-0'
                    : 'text-xs font-medium text-slate-500 whitespace-nowrap shrink-0'
                }
              >
                {member.status === 'active' ? 'Aktif' : 'Nonaktif'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
