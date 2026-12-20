import { useState, type FormEvent } from 'react';
import { Keyboard } from 'lucide-react';

interface ManualAttendanceInputProps {
  disabled?: boolean;
  onSubmitToken: (tokenOrIdentity: string) => Promise<void>;
}

export function ManualAttendanceInput({
  disabled = false,
  onSubmitToken,
}: ManualAttendanceInputProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Masukkan token QR atau nomor identitas anggota.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmitToken(trimmed);
      setValue('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memeriksa kode anggota.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
      <div className="flex items-start gap-2.5">
        <Keyboard className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
        <div>
          <h3 className="text-sm font-semibold text-[#1E293B]">
            Input Manual (Alternatif Kamera)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Gunakan jika kamera tidak tersedia. Masukkan token QR (mis.{' '}
            <span className="font-mono">HDR-XXXX-XXXX-XXXX</span>) atau nomor identitas
            anggota.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            if (error) setError(null);
          }}
          disabled={disabled || submitting}
          placeholder="Token QR atau nomor identitas anggota"
          aria-label="Input manual token QR atau nomor identitas"
          className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#1E293B] placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534] disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={disabled || submitting}
          className="px-4 py-2.5 text-sm font-medium text-white bg-[#166534] rounded-lg hover:bg-[#14532d] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[42px]"
        >
          {submitting ? 'Memeriksa...' : 'Cari Anggota'}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-xs font-medium text-[#DC2626]">
          {error}
        </p>
      )}
    </section>
  );
}
