import { Stethoscope } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-brand text-on-brand shadow-[0_1px_2px_rgb(16_24_40/0.2),inset_0_1px_0_rgb(255_255_255/0.2)]">
        <Stethoscope className="size-[18px]" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="font-display text-[17px] font-extrabold tracking-tight text-ink">
          Doctor<span className="text-brand">Tracker</span>
        </span>
      )}
    </div>
  );
}
