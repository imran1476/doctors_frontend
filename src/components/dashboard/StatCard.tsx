import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone: 'brand' | 'ok' | 'warn' | 'danger' | 'neutral';
  index?: number;
}

const TONES = {
  brand: 'bg-brand-soft text-brand',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-2 text-ink-2',
} as const;

export function StatCard({ label, value, hint, icon, tone, index = 0 }: StatCardProps) {
  return (
    <Card className="anim-rise p-5" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-ink-2">{label}</p>
        <span className={cn('flex size-9 items-center justify-center rounded-[10px]', TONES[tone])}>{icon}</span>
      </div>
      <p className="tabular mt-3 font-display text-[32px] font-extrabold leading-none text-ink">{value}</p>
      <p className="mt-2 text-xs text-ink-3">{hint}</p>
    </Card>
  );
}

export function StatCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-9" />
      </div>
      <Skeleton className="mt-4 h-8 w-20" />
      <Skeleton className="mt-3 h-3 w-32" />
    </Card>
  );
}
