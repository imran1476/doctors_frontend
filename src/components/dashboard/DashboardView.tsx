'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, CalendarClock, HeartPulse, RefreshCw, Stethoscope, TriangleAlert, Users } from 'lucide-react';
import { useChartColors } from '@/components/dashboard/chartTheme';
import { fillDateGaps, HorizontalBars, StatusDonut, VisitsChart } from '@/components/dashboard/charts';
import { StatCard, StatCardSkeleton } from '@/components/dashboard/StatCard';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DateRange } from '@/components/ui/DateRange';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { useFetch } from '@/hooks/useFetch';
import { formatNumber, formatRelativeDay, isoDaysAgo, todayISO } from '@/lib/format';
import { analyticsApi, patientsApi } from '@/services/api';

type Preset = 'all' | '7d' | '14d' | '30d' | 'custom';

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: '7d', label: '7 days' },
  { value: '14d', label: '14 days' },
  { value: '30d', label: '30 days' },
  { value: 'custom', label: 'Custom' },
];

function rangeFor(preset: Preset, customStart: string, customEnd: string) {
  if (preset === 'all') return { startDate: '', endDate: '' };
  if (preset === 'custom') return { startDate: customStart, endDate: customEnd };
  const days = preset === '7d' ? 7 : preset === '14d' ? 14 : 30;
  return { startDate: isoDaysAgo(days), endDate: todayISO() };
}

export function DashboardView() {
  const colors = useChartColors();
  const [preset, setPreset] = useState<Preset>('all');
  const [customStart, setCustomStart] = useState(isoDaysAgo(30));
  const [customEnd, setCustomEnd] = useState(todayISO());

  const { startDate, endDate } = rangeFor(preset, customStart, customEnd);

  const analytics = useFetch((signal) => analyticsApi.get({ startDate, endDate }, signal), [startDate, endDate]);
  const recent = useFetch((signal) => patientsApi.list({ limit: 6 }, signal), []);

  const data = analytics.data;
  const timeline = useMemo(() => (data ? fillDateGaps(data.dateStats) : []), [data]);
  const doctorBars = useMemo(
    () => (data ? data.patientsPerDoctor.map((d) => ({ label: d.name.replace(/^Dr\.?\s*/i, ''), value: d.patientCount })) : []),
    [data]
  );
  const conditionBars = useMemo(
    () => (data ? data.byCondition.map((c) => ({ label: c.condition, value: c.count })) : []),
    [data]
  );
  const maxSpecPatients = data ? Math.max(1, ...data.bySpecialization.map((s) => s.patients)) : 1;
  const critical = data?.byStatus.find((s) => s.status === 'Critical')?.count ?? 0;

  const hasNoData = data !== null && data.summary.totalPatients === 0 && data.summary.totalDoctors === 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description="A live snapshot of physicians, caseloads and patient activity."
        actions={
          <>
            <Segmented label="Date range" options={PRESETS} value={preset} onChange={setPreset} />
            <Button
              variant="secondary"
              size="md"
              aria-label="Refresh analytics"
              onClick={() => {
                analytics.refetch();
                recent.refetch();
              }}
              loading={analytics.loading && data !== null}
              icon={<RefreshCw className="size-4" />}
              className="px-3"
            />
          </>
        }
      />

      {preset === 'custom' && (
        <Card className="anim-fade mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <p className="text-sm font-semibold text-ink">Custom range</p>
          <DateRange
            start={customStart}
            end={customEnd}
            onChange={({ start, end }) => {
              setCustomStart(start);
              setCustomEnd(end);
            }}
          />
        </Card>
      )}

      {analytics.error && (
        <Card className="mb-5 flex flex-col items-start gap-3 border-danger/30 bg-danger-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-danger">{analytics.error}</p>
          <Button variant="secondary" size="sm" onClick={analytics.refetch}>Try again</Button>
        </Card>
      )}

      {/* KPI row */}
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {data ? (
          <>
            <StatCard index={0} label="Total doctors" value={formatNumber(data.summary.totalDoctors)} hint={`${data.bySpecialization.length} specializations`} tone="brand" icon={<Stethoscope className="size-[18px]" />} />
            <StatCard index={1} label="Total patients" value={formatNumber(data.summary.totalPatients)} hint={preset === 'all' ? 'All recorded patients' : 'Visits in selected range'} tone="ok" icon={<Users className="size-[18px]" />} />
            <StatCard index={2} label="Active cases" value={formatNumber(data.summary.activePatients)} hint={critical > 0 ? `${formatNumber(critical)} marked critical` : 'No critical cases'} tone={critical > 0 ? 'danger' : 'warn'} icon={<HeartPulse className="size-[18px]" />} />
            <StatCard index={3} label="Patients per doctor" value={data.summary.avgPatientsPerDoctor.toFixed(1)} hint="Average caseload" tone="neutral" icon={<Activity className="size-[18px]" />} />
            <StatCard index={4} label="Visits · last 7 days" value={formatNumber(data.summary.recentAdmissions7d)} hint="Rolling weekly intake" tone="brand" icon={<CalendarClock className="size-[18px]" />} />
          </>
        ) : (
          Array.from({ length: 5 }, (_, i) => <StatCardSkeleton key={i} />)
        )}
      </section>

      {hasNoData ? (
        <Card className="mt-5">
          <EmptyState
            icon={<TriangleAlert className="size-6" />}
            title="No data in this range"
            description="There are no doctors or patients for the selected dates. Try a wider range."
            action={<Button variant="secondary" onClick={() => setPreset('all')}>Show all time</Button>}
          />
        </Card>
      ) : (
        <>
          {/* Trend + status */}
          <section className="mt-5 grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                title="Patient visits over time"
                description="Daily visits, with doctors onboarded on the same timeline."
                action={
                  <div className="hidden items-center gap-4 text-xs font-medium text-ink-2 sm:flex">
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: colors.brand }} />Visits</span>
                    <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: colors.teal }} />Doctors</span>
                  </div>
                }
              />
              <div className="px-3 pb-4 pt-3 sm:px-5">
                {data ? (
                  timeline.length > 0 ? <VisitsChart data={timeline} /> : <p className="py-20 text-center text-sm text-ink-3">No dated activity to chart.</p>
                ) : (
                  <Skeleton className="h-[280px] w-full" />
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Patient status" description="Current distribution across the caseload." />
              <div className="px-5 pb-6 pt-5 sm:px-6">
                {data ? (
                  data.byStatus.length > 0 ? <StatusDonut data={data.byStatus} /> : <p className="py-16 text-center text-sm text-ink-3">No patients yet.</p>
                ) : (
                  <Skeleton className="mx-auto h-44 w-44 rounded-full" />
                )}
              </div>
            </Card>
          </section>

          {/* Doctors + conditions */}
          <section className="mt-5 grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader title="Patients per doctor" description="Top 10 physicians by caseload." action={<Link href="/doctors" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">View doctors <ArrowRight className="size-3.5" /></Link>} />
              <div className="px-3 pb-5 pt-4 sm:px-5">
                {data ? (
                  doctorBars.length > 0 ? <HorizontalBars data={doctorBars} color={colors.brand} unit="Patients" /> : <p className="py-16 text-center text-sm text-ink-3">No assigned patients in this range.</p>
                ) : (
                  <Skeleton className="h-64 w-full" />
                )}
              </div>
            </Card>

            <Card>
              <CardHeader title="Top conditions" description="Most common diagnoses across patients." />
              <div className="px-3 pb-5 pt-4 sm:px-5">
                {data ? (
                  conditionBars.length > 0 ? <HorizontalBars data={conditionBars} color={colors.violet} unit="Patients" /> : <p className="py-16 text-center text-sm text-ink-3">No conditions recorded.</p>
                ) : (
                  <Skeleton className="h-64 w-full" />
                )}
              </div>
            </Card>
          </section>

          {/* Specializations + recent */}
          <section className="mt-5 grid gap-5 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardHeader title="By specialization" description="Doctors and patient volume per department." />
              <ul className="space-y-4 px-5 pb-6 pt-5 sm:px-6">
                {data
                  ? data.bySpecialization.map((row) => (
                      <li key={row.specialization}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                          <span className="truncate font-semibold text-ink">{row.specialization}</span>
                          <span className="tabular shrink-0 text-xs text-ink-3">
                            {row.doctors} {row.doctors === 1 ? 'doctor' : 'doctors'} · <b className="font-bold text-ink">{formatNumber(row.patients)}</b> patients
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.max(3, (row.patients / maxSpecPatients) * 100)}%` }} />
                        </div>
                      </li>
                    ))
                  : Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}
              </ul>
            </Card>

            <Card className="lg:col-span-3">
              <CardHeader title="Recent patients" description="Latest recorded visits." action={<Link href="/patients" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">All patients <ArrowRight className="size-3.5" /></Link>} />
              <ul className="mt-3 divide-y divide-line pb-2">
                {recent.data
                  ? recent.data.data.map((p) => (
                      <li key={p.id} className="flex items-center gap-3.5 px-5 py-3 sm:px-6">
                        <Avatar name={p.name} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                          <p className="truncate text-xs text-ink-3">{p.condition} · {p.doctor_name}</p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <StatusBadge status={p.status} />
                          <span className="text-[11px] text-ink-3">{formatRelativeDay(p.visit_date)}</span>
                        </div>
                      </li>
                    ))
                  : Array.from({ length: 5 }, (_, i) => (
                      <li key={i} className="flex items-center gap-3.5 px-6 py-3">
                        <Skeleton className="size-10 rounded-full" />
                        <div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-40" /><Skeleton className="h-3 w-56" /></div>
                      </li>
                    ))}
                {recent.data && recent.data.data.length === 0 && (
                  <li className="px-6 py-10 text-center text-sm text-ink-3">No patients recorded yet.</li>
                )}
              </ul>
            </Card>
          </section>
        </>
      )}
    </>
  );
}
