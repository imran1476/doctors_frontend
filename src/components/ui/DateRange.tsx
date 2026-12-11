'use client';

import { Input } from '@/components/ui/Field';

interface DateRangeProps {
  start: string;
  end: string;
  onChange: (range: { start: string; end: string }) => void;
  startLabel?: string;
  endLabel?: string;
}

export function DateRange({ start, end, onChange, startLabel = 'From date', endLabel = 'To date' }: DateRangeProps) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="date"
        value={start}
        max={end || undefined}
        aria-label={startLabel}
        title={startLabel}
        onChange={(event) => onChange({ start: event.target.value, end })}
        className="w-full lg:w-[9.5rem]"
      />
      <span className="text-ink-3" aria-hidden="true">–</span>
      <Input
        type="date"
        value={end}
        min={start || undefined}
        aria-label={endLabel}
        title={endLabel}
        onChange={(event) => onChange({ start, end: event.target.value })}
        className="w-full lg:w-[9.5rem]"
      />
    </div>
  );
}
