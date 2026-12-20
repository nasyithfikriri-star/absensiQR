import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { generateQrDataUrl } from '../../services/qrService';
import type { Member } from '../../types';
import { Modal } from '../ui/Modal';

interface MemberQrModalProps {
  open: boolean;
  member: Member | null;
  groupName: string;
  onClose: () => void;
}

export function MemberQrModal({ open, member, groupName, onClose }: MemberQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !member) return;
    let active = true;
    setLoading(true);
    setError(null);
    setQrDataUrl('');

    generateQrDataUrl(member.qrToken, 360)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal membuat QR Code.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, member]);

  const handleDownload = () => {
    if (!qrDataUrl || !member) return;
    const link = document.createElement('a');
    const safeName = member.identityNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
    link.href = qrDataUrl;
    link.download = `QR_${safeName}.png`;
    link.click();
  };

  return (
    <Modal
      open={open}
      title="QR Code Anggota"
      description="QR Code hanya menyimpan token acak unik tanpa informasi pribadi."
      onClose={onClose}
      maxWidthClass="max-w-sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!qrDataUrl}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Unduh PNG</span>
          </button>
        </>
      }
    >
      {member && (
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="flex items-center gap-3 w-full text-left p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <img
              src={member.photoDataUrl}
              alt={member.fullName}
              className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1E293B] truncate">
                {member.fullName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                <span className="font-mono tabular-nums">{member.identityNumber}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span>{groupName}</span>
              </p>
            </div>
          </div>

          <div className="w-56 h-56 border border-slate-200 rounded-lg bg-white p-3 flex items-center justify-center">
            {loading ? (
              <div className="w-full h-full bg-slate-100 rounded animate-pulse" />
            ) : error ? (
              <p className="text-xs text-[#DC2626] px-2">{error}</p>
            ) : (
              <img
                src={qrDataUrl}
                alt={`QR Code untuk ${member.fullName}`}
                className="w-full h-full object-contain"
              />
            )}
          </div>

          <div className="space-y-0.5">
            <p className="text-[11px] text-slate-500">Token QR Unik</p>
            <p className="text-sm font-mono font-medium text-[#1E293B] tracking-wide">
              {member.qrToken}
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
