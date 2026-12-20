import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { MemberQrModal } from '../components/members/MemberQrModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useGroups } from '../hooks/useGroups';
import { useMembers } from '../hooks/useMembers';
import type { Member, MemberFilters, MemberStatus, ToastVariant } from '../types';

interface MembersPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
  onDataChanged: () => void;
  onGoToGroups: () => void;
}

export function MembersPage({
  onNotify,
  onDataChanged,
  onGoToGroups,
}: MembersPageProps) {
  const {
    members,
    loading: membersLoading,
    error: membersError,
    refresh: refreshMembers,
    createMember,
    updateMember,
    setMemberStatus,
    deleteMember,
  } = useMembers();

  const {
    groups,
    loading: groupsLoading,
    error: groupsError,
    refresh: refreshGroups,
  } = useGroups();

  const [filters, setFilters] = useState<MemberFilters>({
    search: '',
    groupId: 'all',
    status: 'all',
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [qrMember, setQrMember] = useState<Member | null>(null);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loading = membersLoading || groupsLoading;
  const error = membersError || groupsError;

  const groupMap = useMemo(
    () => new Map(groups.map((group) => [group.id, group.name])),
    [groups]
  );

  const filteredMembers = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return members.filter((member) => {
      if (filters.groupId !== 'all' && member.groupId !== filters.groupId) {
        return false;
      }
      if (filters.status !== 'all' && member.status !== filters.status) {
        return false;
      }
      if (query) {
        const groupName = (groupMap.get(member.groupId) ?? '').toLowerCase();
        const matches =
          member.fullName.toLowerCase().includes(query) ||
          member.identityNumber.toLowerCase().includes(query) ||
          member.qrToken.toLowerCase().includes(query) ||
          groupName.includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [members, filters, groupMap]);

  const handleOpenCreate = () => {
    if (groups.length === 0) {
      onNotify(
        'warning',
        'Kelompok belum tersedia',
        'Buat minimal satu kelompok terlebih dahulu sebelum menambahkan anggota.'
      );
      onGoToGroups();
      return;
    }
    setEditingMember(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (member: Member) => {
    setEditingMember(member);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: {
    fullName: string;
    identityNumber: string;
    groupId: string;
    photoDataUrl: string;
    status: MemberStatus;
  }) => {
    if (editingMember) {
      await updateMember({ id: editingMember.id, ...values });
      onNotify('success', 'Anggota diperbarui', `Data "${values.fullName}" berhasil disimpan.`);
    } else {
      const created = await createMember(values);
      onNotify(
        'success',
        'Anggota ditambahkan',
        `"${created.fullName}" terdaftar dengan token ${created.qrToken}.`
      );
    }
    await refreshGroups();
    onDataChanged();
  };

  const handleToggleStatus = async (member: Member) => {
    const nextStatus: MemberStatus = member.status === 'active' ? 'inactive' : 'active';
    setTogglingId(member.id);
    try {
      await setMemberStatus(member.id, nextStatus);
      onNotify(
        'success',
        nextStatus === 'active' ? 'Anggota diaktifkan' : 'Anggota dinonaktifkan',
        `${member.fullName} kini berstatus ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`
      );
      await refreshGroups();
      onDataChanged();
    } catch (err) {
      onNotify(
        'error',
        'Gagal mengubah status',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan status.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember) return;
    setDeleting(true);
    try {
      await deleteMember(deletingMember.id);
      onNotify(
        'success',
        'Anggota dihapus',
        `Data "${deletingMember.fullName}" berhasil dihapus dari IndexedDB.`
      );
      setDeletingMember(null);
      await refreshGroups();
      onDataChanged();
    } catch (err) {
      onNotify(
        'error',
        'Gagal menghapus anggota',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus data.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilter =
    filters.search.trim() !== '' ||
    filters.groupId !== 'all' ||
    filters.status !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Manajemen Anggota
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono tabular-nums">{members.length}</span> total anggota
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {members.filter((m) => m.status === 'active').length}
            </span>{' '}
            aktif
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Anggota</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#DC2626]">Gagal memuat data</p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void refreshMembers();
              void refreshGroups();
            }}
            className="text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!loading && groups.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-amber-900">
            Belum ada kelompok terdaftar. Tambahkan kelompok terlebih dahulu agar anggota
            dapat dimasukkan ke kelompok yang sesuai.
          </p>
          <button
            type="button"
            onClick={onGoToGroups}
            className="text-xs font-semibold text-[#166534] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Kelola Kelompok
          </button>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filters.search}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, search: event.target.value }))
                }
                placeholder="Cari nama, kode, atau token QR..."
                aria-label="Cari anggota"
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <select
              value={filters.groupId}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, groupId: event.target.value }))
              }
              aria-label="Filter kelompok"
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            >
              <option value="all">Semua Kelompok</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 justify-between sm:justify-end">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'active', label: 'Aktif' },
                  { id: 'inactive', label: 'Nonaktif' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, status: option.id }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filters.status === option.id
                      ? 'bg-white text-[#1E293B] shadow-sm'
                      : 'text-slate-600 hover:text-[#1E293B]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-14 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title={
              hasActiveFilter ? 'Anggota tidak ditemukan' : 'Belum ada anggota'
            }
            description={
              hasActiveFilter
                ? 'Tidak ada anggota yang sesuai dengan filter atau pencarian saat ini.'
                : 'Tambahkan anggota lengkap dengan foto untuk menghasilkan QR Code unik.'
            }
            action={
              hasActiveFilter ? (
                <button
                  type="button"
                  onClick={() =>
                    setFilters({ search: '', groupId: 'all', status: 'all' })
                  }
                  className="px-4 py-2 text-sm font-medium text-[#166534] border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors whitespace-nowrap"
                >
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{groups.length === 0 ? 'Buat Kelompok Dulu' : 'Tambah Anggota'}</span>
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-5 whitespace-nowrap">Anggota</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Kelompok</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Token QR</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => {
                  const groupName = groupMap.get(member.groupId) ?? 'Tanpa kelompok';
                  const isActive = member.status === 'active';
                  return (
                    <tr
                      key={member.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={member.photoDataUrl}
                            alt={member.fullName}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-[#1E293B] truncate">
                              {member.fullName}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              {member.identityNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {groupName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {member.qrToken}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(member)}
                          disabled={togglingId === member.id}
                          title="Klik untuk mengubah status aktif/nonaktif"
                          className={`text-xs font-medium hover:underline disabled:opacity-50 ${
                            isActive ? 'text-[#16A34A]' : 'text-slate-500'
                          }`}
                        >
                          {togglingId === member.id
                            ? 'Menyimpan...'
                            : isActive
                            ? 'Aktif'
                            : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setQrMember(member)}
                            title="Lihat QR Code"
                            aria-label={`Lihat QR Code ${member.fullName}`}
                            className="p-2 rounded-lg text-slate-600 hover:text-[#166534] hover:bg-slate-100 transition-colors"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(member)}
                            title="Edit anggota"
                            aria-label={`Edit anggota ${member.fullName}`}
                            className="p-2 rounded-lg text-slate-600 hover:text-[#166534] hover:bg-slate-100 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingMember(member)}
                            title="Hapus anggota"
                            aria-label={`Hapus anggota ${member.fullName}`}
                            className="p-2 rounded-lg text-slate-600 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <MemberFormModal
        open={formOpen}
        editingMember={editingMember}
        groups={groups}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
      />

      <MemberQrModal
        open={qrMember !== null}
        member={qrMember}
        groupName={qrMember ? groupMap.get(qrMember.groupId) ?? 'Tanpa kelompok' : ''}
        onClose={() => setQrMember(null)}
      />

      <ConfirmDialog
        open={deletingMember !== null}
        title="Hapus Anggota"
        description={
          deletingMember
            ? `Apakah Anda yakin ingin menghapus anggota "${deletingMember.fullName}" (${deletingMember.identityNumber})? Foto dan token QR anggota ini akan dihapus dari IndexedDB.`
            : ''
        }
        confirmLabel="Hapus Anggota"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingMember(null)}
      />
    </div>
  );
}
