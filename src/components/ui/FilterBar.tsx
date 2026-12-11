'use client';

import { useState, type ReactNode } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  placeholder: string;
  activeCount: number;
  onClear: () => void;
  children: ReactNode;
}

export function FilterBar({ search, onSearchChange, placeholder, activeCount, onClear, children }: FilterBarProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="mb-4 p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2 lg:w-80 lg:shrink-0">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={placeholder}
              aria-label={placeholder}
              className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <Button
            variant="secondary"
            className="lg:hidden"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            icon={<SlidersHorizontal className="size-4" />}
          >
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </Button>
        </div>

        <div
          className={cn(
            'grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-1 lg:flex-wrap lg:items-center',
            open ? 'grid' : 'hidden lg:flex'
          )}
        >
          {children}
          {activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onClear} icon={<RotateCcw className="size-3.5" />} className="justify-self-start">
              Clear all
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
