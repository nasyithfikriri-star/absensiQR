import { QrCode } from 'lucide-react';
import type { Member } from '../../types';

interface MemberQrCardProps {
  member: Member;
  groupName: string;
  qrDataUrl?: string;
}

export function MemberQrCard({ member, groupName, qrDataUrl }: MemberQrCardProps) {
  return (
    <article className="print-card-item bg-white border border-slate-300 rounded-lg overflow-hidden flex flex-col justify-between h-full">
      {/* Header kartu */}
      <div className="bg-[#166534] text-white px-4 py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <QrCode className="w-4 h-4 shrink-0" />
          <span className="text-sm font-bold tracking-wide whitespace-nowrap">
            HADIRIN
          </span>
        </div>
        <span className="text-[10px] font-medium tracking-wider text-emerald-100 whitespace-nowrap">
          KARTU ANGGOTA
        </span>
      </div>

      {/* Isi kartu: Foto + Identitas + QR Code */}
      <div className="flex-1 p-3.5 flex items-center justify-between gap-3 min-h-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-16 h-20 rounded-md overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            <img
              src={member.photoDataUrl}
              alt={member.fullName}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-bold text-[#1E293B] leading-tight line-clamp-2 break-words">
              {member.fullName}
            </p>
            <div className="space-y-0.5 text-[11px]">
              <p className="font-mono tabular-nums font-semibold text-[#166534] truncate">
                {member.identityNumber}
              </p>
              <p className="text-slate-600 truncate">{groupName}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <div className="w-20 h-20 border border-slate-200 rounded-md bg-white p-1 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code ${member.fullName}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="w-full h-full bg-slate-100 rounded animate-pulse" />
            )}
          </div>
          <p className="mt-1 text-[8px] font-mono text-slate-500 tracking-tight whitespace-nowrap">
            {member.qrToken}
          </p>
        </div>
      </div>

      {/* Footer tipis */}
      <div className="px-4 py-1.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[9px] text-slate-500 shrink-0">
        <span>Absensi Digital QR Code</span>
        <span>{member.status === 'active' ? 'Aktif' : 'Nonaktif'}</span>
      </div>
    </article>
  );
}
