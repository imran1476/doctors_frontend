import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { getInitials } from '@/lib/format';

const HUES = [212, 232, 256, 174, 192, 280, 150];

function hueFor(seed: string): number {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) sum = (sum * 31 + seed.charCodeAt(i)) >>> 0;
  return HUES[sum % HUES.length];
}

const SIZES = {
  sm: 'size-8 text-[11px]',
  md: 'size-10 text-xs',
  lg: 'size-14 text-base',
  xl: 'size-20 text-2xl',
} as const;

export function Avatar({ name, size = 'md', className }: { name: string; size?: keyof typeof SIZES; className?: string }) {
  const style = { '--h': hueFor(name) } as CSSProperties;
  return (
    <span
      style={style}
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold tracking-tight',
        'bg-[hsl(var(--h)_70%_93%)] text-[hsl(var(--h)_55%_30%)] dark:bg-[hsl(var(--h)_38%_20%)] dark:text-[hsl(var(--h)_80%_80%)]',
        SIZES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
