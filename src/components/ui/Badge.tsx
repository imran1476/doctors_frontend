import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { PatientStatus } from '@/types';

const STATUS_STYLES: Record<PatientStatus, string> = {
  Active: 'bg-brand-soft text-brand-ink',
  'Follow-Up': 'bg-warn-soft text-warn',
  Recovered: 'bg-ok-soft text-ok',
  Critical: 'bg-danger-soft text-danger',
};

export function StatusBadge({ status, className }: { status: PatientStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none',
        STATUS_STYLES[status],
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-md border border-line bg-surface-2 px-2 py-1 text-xs font-medium leading-none text-ink-2',
        className
      )}
    >
      {children}
    </span>
  );
}
