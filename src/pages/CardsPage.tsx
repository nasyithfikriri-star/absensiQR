import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertCircle,
  CheckSquare,
  Download,
  IdCard,
  Info,
  Printer,
  Search,
  Square,
} from 'lucide-react';
import { MemberQrCard } from '../components/cards/MemberQrCard';
import { EmptyState } from '../components/ui/EmptyState';
import {
  downloadBulkA4SheetPngs,
  downloadSingleCardPng,
} from '../services/cardPrintService';
import { listGroups } from '../services/groupService';
import { listMembers } from '../services/memberService';
import { generateQrDataUrl } from '../services/qrService';
import type { Group, Member, ToastVariant } from '../types';

interface CardsPageProps {
  onNotify: (variant: ToastVariant, title: string, description?: string) => void;
}

export function CardsPage({ onNotify }: CardsPageProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [printTargets, setPrintTargets] = useState<Member[]>([]);
  const [printMode, setPrintMode] = useState<'single' | 'bulk'>('bulk');
  const [downloading, setDownloading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [memberRows, groupRows] = await Promise.all([
        listMembers(),
        listGroups(),
      ]);
      setMembers(memberRows);
      setGroups(groupRows);

      const entries: Array<readonly [string, string]> = [];
      for (const member of memberRows) {
        try {
          const url = await generateQrDataUrl(member.qrToken, 360);
          entries.push([member.id, url] as const);
        } catch {
          // Lewati QR gagal tanpa memblokir anggota lain
        }
      }
      setQrMap(Object.fromEntries(entries));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat data anggota atau membuat QR Code.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g.name])),
    [groups]
  );

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return members.filter((member) => {
      if (groupFilter !== 'all' && member.groupId !== groupFilter) return false;
      if (statusFilter !== 'all' && member.status !== statusFilter) return false;
      if (query) {
        const gName = (groupMap.get(member.groupId) ?? '').toLowerCase();
        const matches =
          member.fullName.toLowerCase().includes(query) ||
          member.identityNumber.toLowerCase().includes(query) ||
          member.qrToken.toLowerCase().includes(query) ||
          gName.includes(query);
        if (!matches) return false;
      }
      return true;
    });
  }, [members, groupFilter, statusFilter, search, groupMap]);

  const toggleSelect = (memberId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(memberId)) {
        next.delete(memberId);
      } else {
        next.add(memberId);
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredMembers.map((m) => m.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const getPrintableTargets = (targets: Member[]) =>
    targets
      .filter((m) => Boolean(qrMap[m.id]))
      .map((member) => ({
        member,
        groupName: groupMap.get(member.groupId) ?? 'Tanpa kelompok',
        qrDataUrl: qrMap[member.id],
      }));

  const triggerPrint = (targets: Member[], mode: 'single' | 'bulk') => {
    if (targets.length === 0) {
      onNotify('warning', 'Tidak ada kartu dipilih', 'Pilih minimal satu anggota untuk dicetak.');
      return;
    }

    const readyTargets = targets.filter((m) => Boolean(qrMap[m.id]));
    if (readyTargets.length === 0) {
      onNotify('warning', 'QR Code belum siap', 'Tunggu sebentar atau muat ulang halaman lalu coba kembali.');
      return;
    }

    // flushSync menjaga user gesture klik tetap aktif saat window.print() dipanggil
    flushSync(() => {
      setPrintMode(mode);
      setPrintTargets(readyTargets);
    });

    try {
      window.print();
    } catch {
      onNotify(
        'warning',
        'Dialog cetak tidak dapat dibuka',
        'Gunakan tombol Unduh PNG / Unduh Lembar A4 untuk menyimpan kartu siap cetak.'
      );
    }
  };

  const handleDownloadSingle = async (member: Member) => {
    const qrDataUrl = qrMap[member.id];
    if (!qrDataUrl) {
      onNotify('warning', 'QR Code belum siap', 'Tunggu sebentar lalu coba lagi.');
      return;
    }
    setDownloading(true);
    try {
      const filename = await downloadSingleCardPng({
        member,
        groupName: groupMap.get(member.groupId) ?? 'Tanpa kelompok',
        qrDataUrl,
      });
      onNotify('success', 'Kartu diunduh', `File ${filename} siap dicetak.`);
    } catch (err) {
      onNotify(
        'error',
        'Gagal mengunduh kartu',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat membuat gambar kartu.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadA4 = async (targets: Member[]) => {
    const printable = getPrintableTargets(targets);
    if (printable.length === 0) {
      onNotify('warning', 'Tidak ada kartu siap diunduh', 'Pilih minimal satu anggota.');
      return;
    }
    setDownloading(true);
    try {
      const { pageCount } = await downloadBulkA4SheetPngs(printable);
      onNotify(
        'success',
        'Lembar A4 diunduh',
        `${printable.length} kartu disusun ke ${pageCount} halaman A4 (PNG 300 DPI).`
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal membuat lembar A4',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengekspor lembar A4.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintSelected = () => {
    const targets = filteredMembers.filter((m) => selectedIds.has(m.id));
    triggerPrint(targets, targets.length === 1 ? 'single' : 'bulk');
  };

  const handlePrintAllFiltered = () => {
    triggerPrint(filteredMembers, filteredMembers.length === 1 ? 'single' : 'bulk');
  };

  const selectedMembers = filteredMembers.filter((m) => selectedIds.has(m.id));
  const selectedCount = selectedMembers.length;

  return (
    <>
      {/* Tampilan layar normal (disembunyikan saat cetak) */}
      <div className="space-y-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1E293B]">
              Kartu Anggota QR Code
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cetak satu kartu atau cetak massal dalam layout A4 (8 kartu per halaman,
              tidak terpotong).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={handlePrintSelected}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#166534] bg-white border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors disabled:opacity-50 whitespace-nowrap min-h-[42px]"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Terpilih ({selectedCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadA4(selectedMembers)}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#1E293B] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap min-h-[42px]"
                >
                  <Download className="w-4 h-4" />
                  <span>A4 PNG ({selectedCount})</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => void handleDownloadA4(filteredMembers)}
              disabled={loading || downloading || filteredMembers.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#166534] bg-white border border-[#166534] rounded-lg hover:bg-[#166534]/5 transition-colors disabled:opacity-50 whitespace-nowrap min-h-[42px]"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Menyiapkan...' : 'Unduh A4 (PNG)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintAllFiltered}
              disabled={loading || downloading || filteredMembers.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap min-h-[42px]"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Massal A4 ({filteredMembers.length})</span>
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 px-4 py-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
          <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            Jika dialog cetak browser tidak muncul (misalnya saat aplikasi dibuka di dalam
            jendela pratinjau), gunakan tombol <strong className="text-[#1E293B]">Unduh PNG</strong>{' '}
            atau <strong className="text-[#1E293B]">Unduh A4 (PNG)</strong> untuk menyimpan
            lembar kartu resolusi tinggi yang siap langsung dicetak.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start justify-between gap-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[#DC2626]">
                  Gagal menyiapkan kartu QR
                </p>
                <p className="text-xs text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap shrink-0"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* Filter & kontrol pilih massal */}
        <section className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama atau nomor identitas..."
                aria-label="Cari kartu anggota"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
              />
            </div>

            <select
              value={groupFilter}
              onChange={(event) => setGroupFilter(event.target.value)}
              aria-label="Filter kelompok kartu"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            >
              <option value="all">Semua Kelompok</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'all' | 'active' | 'inactive')
              }
              aria-label="Filter status kartu"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
            >
              <option value="active">Anggota Aktif</option>
              <option value="all">Semua Status</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {filteredMembers.length > 0 && (
            <div className="flex items-center gap-3 text-xs font-medium shrink-0">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="text-[#166534] hover:underline whitespace-nowrap"
              >
                Pilih semua
              </button>
              {selectedCount > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-slate-500 hover:text-[#1E293B] whitespace-nowrap"
                >
                  Hapus pilihan
                </button>
              )}
            </div>
          )}
        </section>

        {/* Grid pratinjau kartu */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 bg-white border border-slate-200 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg">
            <EmptyState
              icon={<IdCard className="w-5 h-5" />}
              title="Belum ada kartu untuk dicetak"
              description={
                members.length > 0 && statusFilter === 'active'
                  ? 'Tidak ada anggota berstatus Aktif yang cocok. Coba ubah filter status ke Semua Status.'
                  : 'Tambahkan anggota lengkap dengan foto atau sesuaikan filter pencarian dan kelompok.'
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredMembers.map((member) => {
              const isSelected = selectedIds.has(member.id);
              const groupName = groupMap.get(member.groupId) ?? 'Tanpa kelompok';
              return (
                <div key={member.id} className="space-y-2 flex flex-col">
                  <div className="flex-1 min-h-[220px]">
                    <MemberQrCard
                      member={member}
                      groupName={groupName}
                      qrDataUrl={qrMap[member.id]}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => toggleSelect(member.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1E293B]"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#166534]" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                      <span>{isSelected ? 'Dipilih' : 'Pilih'}</span>
                    </button>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleDownloadSingle(member)}
                        disabled={downloading}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#1E293B] hover:underline disabled:opacity-50 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerPrint([member], 'single')}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] hover:underline whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak Kartu</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Area khusus cetak A4 (hanya tampil saat window.print()) */}
      <div className="print-only">
        {printMode === 'single' && printTargets.length === 1 ? (
          <div className="print-single-wrapper">
            <MemberQrCard
              member={printTargets[0]}
              groupName={groupMap.get(printTargets[0].groupId) ?? 'Tanpa kelompok'}
              qrDataUrl={qrMap[printTargets[0].id]}
            />
          </div>
        ) : (
          <div className="print-a4-grid">
            {printTargets.map((member) => (
              <MemberQrCard
                key={member.id}
                member={member}
                groupName={groupMap.get(member.groupId) ?? 'Tanpa kelompok'}
                qrDataUrl={qrMap[member.id]}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
