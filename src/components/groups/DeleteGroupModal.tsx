import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { GroupWithCount } from '../../types';
import { Modal } from '../ui/Modal';

interface DeleteGroupModalProps {
  open: boolean;
  group: GroupWithCount | null;
  availableTargets: GroupWithCount[];
  onClose: () => void;
  onConfirm: (groupId: string, targetGroupId?: string) => Promise<void>;
}

export function DeleteGroupModal({
  open,
  group,
  availableTargets,
  onClose,
  onConfirm,
}: DeleteGroupModalProps) {
  const [targetGroupId, setTargetGroupId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const hasMembers = (group?.memberCount ?? 0) > 0;
  const targets = availableTargets.filter((item) => item.id !== group?.id);
  const cannotMove = hasMembers && targets.length === 0;

  useEffect(() => {
    if (!open) return;
    setTargetGroupId(targets[0]?.id ?? '');
    setError(null);
    setSubmitting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, group?.id]);

  const handleConfirm = async () => {
    if (!group) return;
    if (hasMembers && !targetGroupId) {
      setError('Pilih kelompok tujuan pemindahan anggota terlebih dahulu.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(group.id, hasMembers ? targetGroupId : undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kelompok.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Hapus Kelompok"
      onClose={onClose}
      maxWidthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting || cannotMove}
            className="px-4 py-2 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting
              ? 'Menghapus...'
              : hasMembers
              ? 'Pindahkan & Hapus'
              : 'Hapus Kelompok'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
          >
            {error}
          </div>
        )}

        {hasMembers ? (
          <>
            <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-[#A16207] shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900 leading-relaxed">
                Kelompok <span className="font-semibold">{group?.name}</span> masih
                memiliki{' '}
                <span className="font-semibold font-mono tabular-nums">
                  {group?.memberCount}
                </span>{' '}
                anggota. Seluruh anggota wajib dipindahkan ke kelompok lain sebelum
                kelompok ini dihapus.
              </p>
            </div>

            {cannotMove ? (
              <p className="text-sm text-[#DC2626] leading-relaxed">
                Tidak ada kelompok lain yang tersedia sebagai tujuan pemindahan. Buat
                kelompok baru terlebih dahulu atau pindahkan anggota secara manual.
              </p>
            ) : (
              <div>
                <label
                  htmlFor="target-group-select"
                  className="block text-sm font-medium text-[#1E293B] mb-1.5"
                >
                  Pindahkan anggota ke kelompok <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  id="target-group-select"
                  value={targetGroupId}
                  onChange={(event) => setTargetGroupId(event.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
                >
                  {targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.name} ({target.memberCount} anggota)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus kelompok{' '}
            <span className="font-semibold text-[#1E293B]">{group?.name}</span>?
            Tindakan ini tidak dapat dibatalkan.
          </p>
        )}
      </div>
    </Modal>
  );
}
