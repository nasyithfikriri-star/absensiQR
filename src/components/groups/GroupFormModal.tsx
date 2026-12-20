import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import type { Group } from '../../types';

interface GroupFormModalProps {
  open: boolean;
  editingGroup: Group | null;
  onClose: () => void;
  onSubmit: (values: { name: string; description: string }) => Promise<void>;
}

export function GroupFormModal({
  open,
  editingGroup,
  onClose,
  onSubmit,
}: GroupFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(editingGroup?.name ?? '');
    setDescription(editingGroup?.description ?? '');
    setError(null);
    setSubmitting(false);
  }, [open, editingGroup]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nama kelompok wajib diisi.');
      return;
    }
    if (trimmedName.length < 2) {
      setError('Nama kelompok minimal 2 karakter.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ name: trimmedName, description: description.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kelompok.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={editingGroup ? 'Edit Kelompok' : 'Tambah Kelompok'}
      description={
        editingGroup
          ? 'Perbarui nama atau keterangan kelompok.'
          : 'Buat kelompok baru untuk mengelompokkan anggota.'
      }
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
            type="submit"
            form="group-form"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting ? 'Menyimpan...' : editingGroup ? 'Simpan Perubahan' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="group-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="group-name"
            className="block text-sm font-medium text-[#1E293B] mb-1.5"
          >
            Nama Kelompok <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="group-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Divisi Operasional"
            maxLength={80}
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
          />
        </div>

        <div>
          <label
            htmlFor="group-description"
            className="block text-sm font-medium text-[#1E293B] mb-1.5"
          >
            Keterangan <span className="text-slate-400 font-normal">(opsional)</span>
          </label>
          <textarea
            id="group-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Catatan singkat mengenai kelompok ini"
            rows={3}
            maxLength={240}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534] resize-none"
          />
        </div>
      </form>
    </Modal>
  );
}
