'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, LayoutDashboard, LogOut, Menu, Moon, Stethoscope, Sun, UserPlus, Users, X } from 'lucide-react';
import { AddAdminModal } from '@/components/layout/AddAdminModal';
import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/context/theme';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/doctors', label: 'Doctors', icon: Stethoscope },
  { href: '/patients', label: 'Patients', icon: Users },
] as const;

function titleFor(pathname: string): { section: string; detail?: string } {
  if (pathname.startsWith('/doctors/')) return { section: 'Doctors', detail: 'Doctor profile' };
  if (pathname.startsWith('/doctors')) return { section: 'Doctors' };
  if (pathname.startsWith('/patients')) return { section: 'Patients' };
  return { section: 'Dashboard' };
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, state, logout } = useAuth();
  const { isDark, toggle } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // Client-side guard (second layer after middleware): never render protected UI without a session.
  useEffect(() => {
    if (state === 'unauthenticated') {
      const next = pathname && pathname !== '/dashboard' ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${next}`);
    }
  }, [state, pathname, router]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  if (state !== 'authenticated' || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Loading">
        <div className="flex flex-col items-center gap-4">
          <Logo compact className="animate-pulse" />
          <p className="text-sm text-ink-3">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const crumb = titleFor(pathname);

  const sidebar = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Logo />
        <IconButton label="Close menu" className="lg:hidden" onClick={() => setDrawerOpen(false)}>
          <X className="size-5" />
        </IconButton>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">Workspace</p>
        <ul className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                    active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                  )}
                >
                  {active && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-brand" aria-hidden="true" />}
                  <Icon className={cn('size-[18px]', active ? 'text-brand' : 'text-ink-3 group-hover:text-ink-2')} />
                  {label}
                  {active && <ChevronRight className="ml-auto size-4 opacity-60" />}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-7 px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">Administration</p>
        <button
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            setAdminModalOpen(true);
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <UserPlus className="size-[18px] text-ink-3" />
          Add administrator
        </button>
      </nav>

      <div className="shrink-0 border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <Avatar name={user.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-3">{user.email}</p>
          </div>
          <IconButton label="Sign out" tone="danger" onClick={logout}>
            <LogOut className="size-4" />
          </IconButton>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line lg:block">{sidebar}</aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="anim-slide-in absolute inset-y-0 left-0 w-72 max-w-[86vw] border-r border-line shadow-pop">{sidebar}</aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-line bg-bg/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <IconButton label="Open menu" className="-ml-2 lg:hidden" onClick={() => setDrawerOpen(true)}>
            <Menu className="size-5" />
          </IconButton>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
            <span className={cn('truncate font-semibold', crumb.detail ? 'text-ink-3' : 'text-ink')}>{crumb.section}</span>
            {crumb.detail && (
              <>
                <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
                <span className="truncate font-semibold text-ink">{crumb.detail}</span>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <IconButton label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle} className="size-9">
            {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
          </IconButton>
          <div className="mx-2 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
          <div className="hidden items-center gap-2.5 sm:flex">
            <Avatar name={user.name} size="sm" />
            <span className="max-w-40 truncate text-sm font-semibold text-ink">{user.name}</span>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      <AddAdminModal open={adminModalOpen} onClose={() => setAdminModalOpen(false)} />
    </div>
  );
}
