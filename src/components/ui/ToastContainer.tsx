import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../../types';
import { cn } from '../../utils/cn';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLE = {
  success: {
    container: 'border-emerald-200 bg-white text-[#1E293B]',
    icon: <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />,
  },
  error: {
    container: 'border-red-200 bg-white text-[#1E293B]',
    icon: <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0" />,
  },
  warning: {
    container: 'border-amber-200 bg-white text-[#1E293B]',
    icon: <AlertCircle className="w-5 h-5 text-[#EAB308] shrink-0" />,
  },
  info: {
    container: 'border-slate-200 bg-white text-[#1E293B]',
    icon: <Info className="w-5 h-5 text-[#166534] shrink-0" />,
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm px-4 sm:px-0 pointer-events-none no-print"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLE[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto border rounded-lg p-3.5 shadow-sm flex items-start gap-3',
              style.container
            )}
          >
            <div className="mt-0.5">{style.icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
