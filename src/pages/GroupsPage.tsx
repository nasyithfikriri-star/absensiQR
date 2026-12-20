import { useMemo, useState } from 'react';
import {
  AlertCircle,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { DeleteGroupModal } from '../components/groups/DeleteGroupModal';
import { GroupFormModal } from '../components/groups/GroupFormModal';
import { GroupMembersModal } from '../components/groups/GroupMembersModal';
import { EmptyState } from '../components/ui/EmptyState';
import { useGroups } from '../hooks/useGroups';
import type { GroupWithCount, ToastVariant } from '../types';

interface GroupsPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
  onDataChanged: () => void;
}

export function GroupsPage({ onNotify, onDataChanged }: GroupsPageProps) {
  const { groups, loading, error, refresh, createGroup, updateGroup, deleteGroup } =
    useGroups();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupWithCount | null>(null);
  const [viewingGroup, setViewingGroup] = useState<GroupWithCount | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<GroupWithCount | null>(null);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return groups;
    return groups.filter(
      (group) =>
        group.name.toLowerCase().includes(query) ||
        (group.description ?? '').toLowerCase().includes(query) ||
        group.id.toLowerCase().includes(query)
    );
  }, [groups, search]);

  const handleOpenCreate = () => {
    setEditingGroup(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (group: GroupWithCount) => {
    setEditingGroup(group);
    setFormOpen(true);
  };

  const handleSubmitForm = async (values: { name: string; description: string }) => {
    if (editingGroup) {
      await updateGroup({
        id: editingGroup.id,
        name: values.name,
        description: values.description,
      });
      onNotify('success', 'Kelompok diperbarui', `Kelompok "${values.name}" berhasil disimpan.`);
    } else {
      await createGroup(values);
      onNotify('success', 'Kelompok ditambahkan', `Kelompok "${values.name}" berhasil dibuat.`);
    }
    onDataChanged();
  };

  const handleConfirmDelete = async (groupId: string, targetGroupId?: string) => {
    const targetName = groups.find((g) => g.id === targetGroupId)?.name;
    const { movedCount } = await deleteGroup(groupId, targetGroupId);
    if (movedCount > 0 && targetName) {
      onNotify(
        'success',
        'Kelompok dihapus',
        `${movedCount} anggota dipindahkan ke "${targetName}".`
      );
    } else {
      onNotify('success', 'Kelompok dihapus', 'Kelompok berhasil dihapus dari IndexedDB.');
    }
    onDataChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
            Manajemen Kelompok
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            <span className="font-mono tabular-nums">{groups.length}</span> kelompok
            terdaftar di database lokal
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kelompok</span>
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
              <p className="text-sm font-medium text-[#DC2626]">Gagal memuat kelompok</p>
              <p className="text-xs text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            className="text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
          >
            Coba lagi
          </button>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau keterangan..."
              aria-label="Cari kelompok"
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            />
          </div>
          {search.trim() && (
            <p className="text-xs text-slate-500">
              Menampilkan{' '}
              <span className="font-mono tabular-nums font-medium text-[#1E293B]">
                {filteredGroups.length}
              </span>{' '}
              dari{' '}
              <span className="font-mono tabular-nums">{groups.length}</span> kelompok
            </p>
          )}
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredGroups.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="w-5 h-5" />}
            title={
              search.trim()
                ? 'Kelompok tidak ditemukan'
                : 'Belum ada kelompok'
            }
            description={
              search.trim()
                ? `Tidak ada kelompok yang cocok dengan kata kunci "${search.trim()}".`
                : 'Tambahkan kelompok pertama untuk mulai mengorganisasi anggota HADIRIN.'
            }
            action={
              !search.trim() ? (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Kelompok Pertama</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="px-4 py-2 text-sm font-medium text-[#166534] border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors whitespace-nowrap"
                >
                  Reset Pencarian
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-5 whitespace-nowrap">Nama Kelompok</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Keterangan</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">
                    Jumlah Anggota
                  </th>
                  <th className="py-2.5 px-5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGroups.map((group) => (
                  <tr
                    key={group.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-[#1E293B]">{group.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono truncate max-w-[200px]">
                        {group.id}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                      <p className="line-clamp-2">{group.description || '—'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <p className="font-mono tabular-nums font-medium text-[#1E293B]">
                        {group.memberCount}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {group.activeCount} aktif
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingGroup(group)}
                          title="Lihat daftar anggota"
                          aria-label={`Lihat anggota kelompok ${group.name}`}
                          className="p-2 rounded-lg text-slate-600 hover:text-[#166534] hover:bg-slate-100 transition-colors"
                        >
                          <Users className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(group)}
                          title="Edit kelompok"
                          aria-label={`Edit kelompok ${group.name}`}
                          className="p-2 rounded-lg text-slate-600 hover:text-[#166534] hover:bg-slate-100 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingGroup(group)}
                          title="Hapus kelompok"
                          aria-label={`Hapus kelompok ${group.name}`}
                          className="p-2 rounded-lg text-slate-600 hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <GroupFormModal
        open={formOpen}
        editingGroup={editingGroup}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
      />

      <GroupMembersModal
        open={viewingGroup !== null}
        group={viewingGroup}
        onClose={() => setViewingGroup(null)}
      />

      <DeleteGroupModal
        open={deletingGroup !== null}
        group={deletingGroup}
        availableTargets={groups}
        onClose={() => setDeletingGroup(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
