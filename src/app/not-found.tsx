import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <p className="font-display text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-3 text-xl font-bold text-ink">This page doesn’t exist</h1>
        <p className="mt-1.5 text-sm text-ink-2">The link may be broken or the page may have been moved.</p>
      </div>
      <Link
        href="/dashboard"
        className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
