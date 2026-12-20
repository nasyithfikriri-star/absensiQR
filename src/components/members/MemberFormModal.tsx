import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import type { GroupWithCount, Member, MemberStatus } from '../../types';
import { processMemberPhoto } from '../../utils/image';
import { Modal } from '../ui/Modal';

interface MemberFormValues {
  fullName: string;
  identityNumber: string;
  groupId: string;
  photoDataUrl: string;
  status: MemberStatus;
}

interface MemberFormModalProps {
  open: boolean;
  editingMember: Member | null;
  groups: GroupWithCount[];
  onClose: () => void;
  onSubmit: (values: MemberFormValues) => Promise<void>;
}

export function MemberFormModal({
  open,
  editingMember,
  groups,
  onClose,
  onSubmit,
}: MemberFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [groupId, setGroupId] = useState('');
  const [status, setStatus] = useState<MemberStatus>('active');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(editingMember?.fullName ?? '');
    setIdentityNumber(editingMember?.identityNumber ?? '');
    setGroupId(editingMember?.groupId ?? groups[0]?.id ?? '');
    setStatus(editingMember?.status ?? 'active');
    setPhotoDataUrl(editingMember?.photoDataUrl ?? '');
    setPhotoError(null);
    setFormError(null);
    setProcessingPhoto(false);
    setSubmitting(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [open, editingMember, groups]);

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPhotoError(null);
    setFormError(null);
    setProcessingPhoto(true);
    try {
      const processed = await processMemberPhoto(file);
      setPhotoDataUrl(processed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memproses foto.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleClearPhoto = () => {
    setPhotoDataUrl('');
    setPhotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setPhotoError(null);

    const trimmedName = fullName.trim();
    const trimmedIdentity = identityNumber.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setFormError('Nama lengkap wajib diisi (minimal 2 karakter).');
      return;
    }
    if (!trimmedIdentity) {
      setFormError('Nomor identitas / kode anggota wajib diisi.');
      return;
    }
    if (!groupId) {
      setFormError('Kelompok wajib dipilih.');
      return;
    }
    if (!photoDataUrl) {
      setPhotoError('Foto anggota wajib diunggah sebelum menyimpan data.');
      setFormError('Lengkapi foto anggota terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        fullName: trimmedName,
        identityNumber: trimmedIdentity,
        groupId,
        photoDataUrl,
        status,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data anggota.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={editingMember ? 'Edit Anggota' : 'Tambah Anggota'}
      description={
        editingMember
          ? 'Token QR anggota tidak berubah saat mengedit data agar kartu yang dicetak tetap berlaku.'
          : 'Token QR Code unik akan dibuat otomatis saat anggota disimpan.'
      }
      onClose={onClose}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || processingPhoto}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="submit"
            form="member-form"
            disabled={submitting || processingPhoto || groups.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {submitting
              ? 'Menyimpan...'
              : editingMember
              ? 'Simpan Perubahan'
              : 'Simpan Anggota'}
          </button>
        </>
      }
    >
      <form id="member-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
          >
            {formError}
          </div>
        )}

        {/* Upload dan preview foto wajib */}
        <div>
          <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
            Foto Anggota <span className="text-[#DC2626]">*</span>
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 border border-slate-200 rounded-lg bg-slate-50/60">
            <div className="w-24 h-24 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
              {processingPhoto ? (
                <span className="text-[11px] text-slate-500 text-center px-2">
                  Memproses...
                </span>
              ) : photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Pratinjau foto anggota"
                  className="w-full h-full object-cover"
                />
              ) : (
                <ImagePlus className="w-6 h-6 text-slate-400" />
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs text-slate-600 leading-relaxed">
                Format JPG, PNG, atau WebP (maks. 5 MB). Foto otomatis dikompresi agar
                penyimpanan lokal tetap ringan.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  id="member-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => void handlePhotoChange(event)}
                  className="sr-only"
                />
                <label
                  htmlFor="member-photo"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#166534] bg-white border border-[#166534] rounded-lg hover:bg-[#166534]/5 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{photoDataUrl ? 'Ganti Foto' : 'Pilih Foto'}</span>
                </label>

                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
              {photoError && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {photoError}
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="member-fullname"
            className="block text-sm font-medium text-[#1E293B] mb-1.5"
          >
            Nama Lengkap <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="member-fullname"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Masukkan nama lengkap anggota"
            maxLength={100}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="member-identity"
              className="block text-sm font-medium text-[#1E293B] mb-1.5"
            >
              Nomor Identitas / Kode <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="member-identity"
              type="text"
              value={identityNumber}
              onChange={(event) => setIdentityNumber(event.target.value)}
              placeholder="Contoh: AGT-001"
              maxLength={40}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            />
          </div>

          <div>
            <label
              htmlFor="member-group"
              className="block text-sm font-medium text-[#1E293B] mb-1.5"
            >
              Kelompok <span className="text-[#DC2626]">*</span>
            </label>
            <select
              id="member-group"
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
              disabled={groups.length === 0}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534] disabled:bg-slate-100"
            >
              {groups.length === 0 ? (
                <option value="">Belum ada kelompok</option>
              ) : (
                groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-[#1E293B] mb-1.5">
            Status Anggota
          </span>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setStatus('active')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                status === 'active'
                  ? 'bg-white text-[#166534] shadow-sm'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              Aktif
            </button>
            <button
              type="button"
              onClick={() => setStatus('inactive')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                status === 'inactive'
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-slate-600 hover:text-[#1E293B]'
              }`}
            >
              Nonaktif
            </button>
          </div>
        </div>

        {editingMember && (
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Token QR Unik</span>
            <span className="font-mono text-[#1E293B]">{editingMember.qrToken}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}
