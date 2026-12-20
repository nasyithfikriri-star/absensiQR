import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  helperText?: string;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  loading?: boolean;
  icon?: ReactNode;
}

const VALUE_TONE_CLASS: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-[#1E293B]',
  primary: 'text-[#166534]',
  success: 'text-[#16A34A]',
  warning: 'text-[#A16207]',
  danger: 'text-[#DC2626]',
};

export function StatCard({
  label,
  value,
  helperText,
  tone = 'default',
  loading = false,
  icon,
}: StatCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-600 leading-snug">{label}</p>
        {icon && <span className="text-slate-400 shrink-0">{icon}</span>}
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="h-8 w-20 bg-slate-100 rounded animate-pulse" />
          <div className="h-3.5 w-28 bg-slate-100 rounded animate-pulse" />
        </div>
      ) : (
        <div className="space-y-1">
          <p
            className={cn(
              'text-[28px] font-semibold tracking-tight leading-none font-mono tabular-nums',
              VALUE_TONE_CLASS[tone]
            )}
          >
            {value}
          </p>
          {helperText && (
            <p className="text-xs text-slate-500 leading-relaxed">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}
