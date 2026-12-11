'use client';

import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertTriangle className="size-6" />
      </span>
      <div>
        <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-1.5 max-w-sm text-sm text-ink-2">An unexpected error occurred. You can try again, and if it keeps happening, reload the page.</p>
      </div>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
