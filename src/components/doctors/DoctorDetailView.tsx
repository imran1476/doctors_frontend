'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Building2, CalendarDays, HeartPulse, Mail, Pencil, Phone, Plus, Search, ShieldAlert, Stethoscope, Trash2, UserCheck, Users, X } from 'lucide-react';
import { DoctorFormModal } from '@/components/doctors/DoctorFormModal';
import { PatientFormModal } from '@/components/patients/PatientFormModal';
import { Avatar } from '@/components/ui/Avatar';
import { Chip, StatusBadge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { ListSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { useDebounce } from '@/hooks/useDebounce';
import { useFetch } from '@/hooks/useFetch';
import { doctorsApi } from '@/services/api';
import { cn } from '@/lib/cn';
import { formatDate, formatNumber, PATIENT_STATUSES } from '@/lib/format';
import type { Patient } from '@/types';

const TH = 'px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-3';
const STATUS_OPTIONS = [{ value: '', label: 'All' }, ...PATIENT_STATUSES.map((s) => ({ value: s as string, label: s as string }))];

function MiniStat({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: string }) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', tone)}>{icon}</span>
      <div>
        <p className="tabular font-display text-2xl font-extrabold leading-none text-ink">{formatNumber(value)}</p>
        <p className="mt-1.5 text-xs font-medium text-ink-3">{label}</p>
      </div>
    </Card>
  );
}

export function DoctorDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState('');

  const { data, error, loading, refetch } = useFetch((signal) => doctorsApi.getPatients(id, debouncedSearch, signal), [id, debouncedSearch]);

  // Header stats always reflect the doctor's full caseload, not the current search.
  const [fullCaseload, setFullCaseload] = useState<Patient[] | null>(null);
  useEffect(() => {
    if (data && !debouncedSearch) setFullCaseload(data.patients);
  }, [data, debouncedSearch]);

  const stats = useMemo(() => {
    const list = fullCaseload ?? [];
    const count = (status: string) => list.filter((p) => p.status === status).length;
    return { total: list.length, active: count('Active') + count('Follow-Up'), critical: count('Critical'), recovered: count('Recovered') };
  }, [fullCaseload]);

  const visible = useMemo(
    () => (data ? data.patients.filter((p) => !statusFilter || p.status === statusFilter) : []),
    [data, statusFilter]
  );

  const [editDoctorOpen, setEditDoctorOpen] = useState(false);
  const [deleteDoctorOpen, setDeleteDoctorOpen] = useState(false);
  const [deletingDoctor, setDeletingDoctor] = useState(false);
  const [patientFormOpen, setPatientFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [patientToRemove, setPatientToRemove] = useState<Patient | null>(null);
  const [removing, setRemoving] = useState(false);

  const doctor = data?.doctor;

  const deleteDoctor = async () => {
    if (!doctor) return;
    setDeletingDoctor(true);
    try {
      await doctorsApi.remove(doctor.id);
      toast.success(`${doctor.name} was removed.`);
      router.replace('/doctors');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete doctor.');
      setDeletingDoctor(false);
    }
  };

  const removePatient = async () => {
    if (!doctor || !patientToRemove) return;
    setRemoving(true);
    try {
      await doctorsApi.removePatient(doctor.id, patientToRemove.id);
      toast.success(`${patientToRemove.name} was removed from this caseload.`);
      setPatientToRemove(null);
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove patient.');
    } finally {
      setRemoving(false);
    }
  };

  const backLink = (
    <Link href="/doctors" className="mb-5 inline-flex items-center gap-2 text-[13px] font-semibold text-ink-2 transition-colors hover:text-brand">
      <ArrowLeft className="size-4" />All doctors
    </Link>
  );

  if (error && !data) {
    const notFound = /not found|invalid doctor/i.test(error);
    return (
      <>
        {backLink}
        <Card>
          <EmptyState
            icon={<Stethoscope className="size-6" />}
            title={notFound ? 'Doctor not found' : 'Couldn’t load this doctor'}
            description={notFound ? 'This doctor may have been removed, or the link is incorrect.' : error}
            action={notFound ? <Link href="/doctors" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">Back to doctors</Link> : <Button onClick={refetch}>Try again</Button>}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      {backLink}

      {/* Profile */}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-br from-brand-soft via-brand-soft to-surface-2 sm:h-28" aria-hidden="true" />
        <div className="px-5 pb-6 sm:px-8">
          {!doctor ? (
            <div className="-mt-10 space-y-3">
              <Skeleton className="size-20 rounded-full border-4 border-surface" />
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-4 w-80 max-w-full" />
            </div>
          ) : (
            <div className="-mt-10 flex flex-col gap-5 sm:-mt-12 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <Avatar name={doctor.name} size="xl" className="border-4 border-surface shadow-card" />
                <div className="min-w-0 pb-1">
                  <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">{doctor.name}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <Chip>{doctor.specialization}</Chip>
                    <span className="flex items-center gap-1.5 text-sm text-ink-2"><Building2 className="size-4 text-ink-3" />{doctor.hospital}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditDoctorOpen(true)} icon={<Pencil className="size-4" />}>Edit</Button>
                <Button variant="secondary" onClick={() => setDeleteDoctorOpen(true)} icon={<Trash2 className="size-4 text-danger" />}>Delete</Button>
              </div>
            </div>
          )}

          {doctor && (
            <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
              <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-ink-3"><Mail className="size-4" /></span><div className="min-w-0"><dt className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Email</dt><dd className="truncate text-sm font-medium text-ink">{doctor.email}</dd></div></div>
              <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-ink-3"><Phone className="size-4" /></span><div><dt className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Phone</dt><dd className="text-sm font-medium text-ink">{doctor.phone}</dd></div></div>
              <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-surface-2 text-ink-3"><CalendarDays className="size-4" /></span><div><dt className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Joined</dt><dd className="text-sm font-medium text-ink">{formatDate(doctor.joined_date)}</dd></div></div>
            </dl>
          )}
        </div>
      </Card>

      {/* Stats */}
      <section aria-label="Caseload summary" className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MiniStat label="Total patients" value={stats.total} tone="bg-brand-soft text-brand" icon={<Users className="size-5" />} />
        <MiniStat label="In active care" value={stats.active} tone="bg-warn-soft text-warn" icon={<HeartPulse className="size-5" />} />
        <MiniStat label="Critical" value={stats.critical} tone="bg-danger-soft text-danger" icon={<ShieldAlert className="size-5" />} />
        <MiniStat label="Recovered" value={stats.recovered} tone="bg-ok-soft text-ok" icon={<UserCheck className="size-5" />} />
      </section>

      {/* Patients */}
      <Card className="mt-5 overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink">Patients</h2>
              <p className="text-[13px] text-ink-3">People assigned to this doctor.</p>
            </div>
            <Button onClick={() => { setEditingPatient(null); setPatientFormOpen(true); }} icon={<Plus className="size-4" />} disabled={!doctor}>Add patient</Button>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative lg:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patients…" aria-label="Search this doctor’s patients" className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden" />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink"><X className="size-3.5" /></button>
              )}
            </div>
            <Segmented label="Filter by status" options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} />
          </div>
        </div>

        {!data ? (
          <ListSkeleton rows={4} />
        ) : visible.length === 0 ? (
          debouncedSearch || statusFilter ? (
            <EmptyState icon={<Users className="size-6" />} title="No matching patients" description="Try a different search or status filter." action={<Button variant="secondary" onClick={() => { setSearch(''); setStatusFilter(''); }}>Clear filters</Button>} />
          ) : (
            <EmptyState icon={<Users className="size-6" />} title="No patients assigned yet" description="Add the first patient to start tracking this doctor’s caseload." action={<Button onClick={() => { setEditingPatient(null); setPatientFormOpen(true); }} icon={<Plus className="size-4" />}>Add patient</Button>} />
          )
        ) : (
          <div className={cn('transition-opacity duration-200', loading && 'opacity-60')} aria-busy={loading}>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead className="border-b border-line bg-surface-2/60">
                  <tr>
                    <th scope="col" className={TH}>Patient</th>
                    <th scope="col" className={TH}>Age / Gender</th>
                    <th scope="col" className={TH}>Condition</th>
                    <th scope="col" className={TH}>Status</th>
                    <th scope="col" className={TH}>Last visit</th>
                    <th scope="col" className={cn(TH, 'text-right')}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((patient) => (
                    <tr key={patient.id} className="transition-colors hover:bg-surface-2/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={patient.name} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{patient.name}</p>
                            <p className="mt-0.5 truncate text-xs text-ink-3">{patient.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="tabular whitespace-nowrap px-5 py-3.5 text-ink-2">{patient.age} · {patient.gender}</td>
                      <td className="px-5 py-3.5 font-medium text-ink">{patient.condition}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={patient.status} /></td>
                      <td className="tabular whitespace-nowrap px-5 py-3.5 text-ink-2">{formatDate(patient.visit_date)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          <IconButton label={`Edit ${patient.name}`} onClick={() => { setEditingPatient(patient); setPatientFormOpen(true); }}><Pencil className="size-4" /></IconButton>
                          <IconButton label={`Remove ${patient.name}`} tone="danger" onClick={() => setPatientToRemove(patient)}><Trash2 className="size-4" /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {visible.map((patient) => (
                <li key={patient.id} className="flex items-start gap-3.5 p-4">
                  <Avatar name={patient.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate font-semibold text-ink">{patient.name}</p>
                      <StatusBadge status={patient.status} />
                    </div>
                    <p className="mt-0.5 text-[13px] text-ink-2">{patient.condition} · {patient.age} · {patient.gender}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink-3">Visited {formatDate(patient.visit_date)}</span>
                      <div className="flex gap-1">
                        <IconButton label={`Edit ${patient.name}`} onClick={() => { setEditingPatient(patient); setPatientFormOpen(true); }}><Pencil className="size-4" /></IconButton>
                        <IconButton label={`Remove ${patient.name}`} tone="danger" onClick={() => setPatientToRemove(patient)}><Trash2 className="size-4" /></IconButton>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {doctor && (
        <>
          <DoctorFormModal open={editDoctorOpen} doctor={doctor} specializations={[doctor.specialization]} hospitals={[doctor.hospital]} onClose={() => setEditDoctorOpen(false)} onSaved={refetch} />
          <PatientFormModal open={patientFormOpen} patient={editingPatient} fixedDoctor={{ id: doctor.id, name: doctor.name, specialization: doctor.specialization }} onClose={() => setPatientFormOpen(false)} onSaved={refetch} />
          <ConfirmDialog
            open={deleteDoctorOpen}
            title="Delete this doctor?"
            description={`${doctor.name}${stats.total ? ` and all ${stats.total} assigned ${stats.total === 1 ? 'patient' : 'patients'}` : ''} will be permanently removed. This can’t be undone.`}
            confirmLabel="Delete doctor"
            loading={deletingDoctor}
            onCancel={() => setDeleteDoctorOpen(false)}
            onConfirm={deleteDoctor}
          />
        </>
      )}

      <ConfirmDialog
        open={patientToRemove !== null}
        title="Remove this patient?"
        description={patientToRemove ? `${patientToRemove.name} will be removed from ${doctor?.name ?? 'this doctor'}’s list and their record deleted.` : ''}
        confirmLabel="Remove patient"
        loading={removing}
        onCancel={() => setPatientToRemove(null)}
        onConfirm={removePatient}
      />
    </>
  );
}
