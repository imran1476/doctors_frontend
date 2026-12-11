'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Activity, ArrowRight, Eye, EyeOff, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, FieldShell } from '@/components/ui/Field';
import { Logo } from '@/components/ui/Logo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth';
import { authApi } from '@/services/api';
import type { AuthStatus } from '@/types';

function safeNext(value: string | null): string {
  if (value && value.startsWith('/') && !value.startsWith('//')) return value;
  return '/dashboard';
}

const FEATURES = [
  { icon: Activity, title: 'Live clinical analytics', text: 'Caseload, status mix and visit trends from MongoDB aggregations.' },
  { icon: Search, title: 'Instant search & filters', text: 'Indexed, server-side pagination across doctors and patients.' },
  { icon: ShieldCheck, title: 'Protected by design', text: 'Salted password hashing and signed, expiring session tokens.' },
];

export function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, login, setup } = useAuth();

  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = safeNext(params.get('next'));

  useEffect(() => {
    if (state === 'authenticated') router.replace(nextPath);
  }, [state, router, nextPath]);

  useEffect(() => {
    let cancelled = false;
    authApi
      .status()
      .then((res) => !cancelled && setStatus(res))
      .catch(() => !cancelled && setStatus({ initialized: true, envOverride: false }));
    return () => {
      cancelled = true;
    };
  }, []);

  const isSetup = status ? !status.initialized : false;
  const usesPasscode = status?.envOverride ?? false;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isSetup) {
        await setup({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim() || undefined, password });
      }
      router.replace(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      {/* ------------------------------ Form side ------------------------------ */}
      <div className="flex flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Logo />

        <div className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-12">
          {!status ? (
            <div className="space-y-4" aria-busy="true">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="mt-6 h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          ) : (
            <div className="anim-rise">
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-brand">
                {isSetup ? 'First-run setup' : 'Admin portal'}
              </p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-[1.1] text-ink">
                {isSetup ? 'Create your admin account' : 'Welcome back'}
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                {isSetup
                  ? 'This account will manage doctors, patients and analytics. You can add more administrators later.'
                  : usesPasscode
                    ? 'Sign in with your email and password, or enter the shared admin passcode.'
                    : 'Sign in to manage doctors, patient caseloads and clinical analytics.'}
              </p>

              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                {isSetup && (
                  <FieldShell label="Full name" htmlFor="auth-name" required>
                    <Input id="auth-name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. Sarah Rahman" className="h-11" />
                  </FieldShell>
                )}

                <FieldShell
                  label={usesPasscode ? 'Email (optional with passcode)' : 'Email address'}
                  htmlFor="auth-email"
                  required={!usesPasscode}
                >
                  <Input
                    id="auth-email"
                    type="email"
                    required={!usesPasscode}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@hospital.org"
                    className="h-11"
                  />
                </FieldShell>

                <FieldShell
                  label={usesPasscode && !isSetup ? 'Password or passcode' : 'Password'}
                  htmlFor="auth-password"
                  required
                  hint={isSetup ? 'Use at least 8 characters.' : undefined}
                >
                  <div className="relative">
                    <Input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={isSetup ? 8 : 1}
                      autoComplete={isSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </FieldShell>

                <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
                  {isSetup ? 'Create account & continue' : 'Sign in'}
                  {!submitting && <ArrowRight className="size-4" />}
                </Button>
              </form>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-ink-3 sm:text-left">
          © {new Date().getFullYear()} Doctor Tracker · Clinical operations portal
        </p>
      </div>

      {/* ------------------------------ Brand side ----------------------------- */}
      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-[#0a1226] p-14 text-white lg:flex lg:flex-col lg:justify-between"
      >
        <div className="pointer-events-none absolute -right-32 -top-32 size-[34rem] rounded-full bg-[#2c5bff]/35 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 size-[30rem] rounded-full bg-[#14b8a6]/20 blur-[120px]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at 70% 30%, #000 20%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 70% 30%, #000 20%, transparent 70%)',
          }}
        />

        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur">
            <span className="size-1.5 rounded-full bg-[#34d399]" />
            Clinical operations, simplified
          </span>
          <h2 className="mt-6 text-[40px] font-extrabold leading-[1.08] tracking-tight">
            Every doctor, every patient, one clear view.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-white/65">
            Track physician caseloads, follow patient progress and spot trends early — all from a fast, focused workspace.
          </p>
        </div>

        {/* Decorative chart */}
        <div className="relative my-10">
          <svg viewBox="0 0 520 190" className="h-auto w-full max-w-xl" fill="none">
            <defs>
              <linearGradient id="login-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#5b8cff" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#5b8cff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[40, 80, 120, 160].map((y) => (
              <line key={y} x1="0" x2="520" y1={y} y2={y} stroke="#fff" strokeOpacity="0.08" />
            ))}
            <path d="M0 150 C 50 140, 80 100, 130 108 S 210 150, 260 96 S 350 40, 400 70 S 480 30, 520 24 V190 H0 Z" fill="url(#login-area)" />
            <path d="M0 150 C 50 140, 80 100, 130 108 S 210 150, 260 96 S 350 40, 400 70 S 480 30, 520 24" stroke="#7aa0ff" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M0 170 C 60 160, 100 150, 150 150 S 240 120, 300 126 S 400 110, 520 90" stroke="#2dd4bf" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 7" />
            <circle cx="400" cy="70" r="5" fill="#0a1226" stroke="#7aa0ff" strokeWidth="2.5" />
          </svg>
        </div>

        <ul className="relative grid gap-5">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/8">
                <Icon className="size-[18px] text-[#9db9ff]" />
              </span>
              <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-white/60">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
