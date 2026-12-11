'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Mail, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import { PatientFormModal } from '@/components/patients/PatientFormModal';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateRange } from '@/components/ui/DateRange';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterBar } from '@/components/ui/FilterBar';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Segmented } from '@/components/ui/Segmented';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { useDebounce } from '@/hooks/useDebounce';
import { useFetch } from '@/hooks/useFetch';
import { useQueryParams } from '@/hooks/useQueryParams';
import { cn } from '@/lib/cn';
import { formatDate, formatNumber, PATIENT_STATUSES } from '@/lib/format';
import { patientsApi } from '@/services/api';
import type { Patient } from '@/types';

const PAGE_SIZE = 10;

const DEFAULTS = {
  search: '',
  status: '',
  condition: '',
  doctor: '',
  from: '',
  to: '',
  page: '1',
};

const TH = 'px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-3';
const STATUS_OPTIONS = [{ value: '', label: 'All' }, ...PATIENT_STATUSES.map((s) => ({ value: s as string, label: s as string }))];

export function PatientsView() {
  const toast = useToast();
  const [q, update] = useQueryParams(DEFAULTS);

  const [searchText, setSearchText] = useState(q.search);
  const debouncedSearch = useDebounce(searchText, 300);
  useEffect(() => {
    if (debouncedSearch !== q.search) update({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);

  const { data, error, loading, refetch } = useFetch(
    (signal) =>
      patientsApi.list(
        {
          search: q.search,
          status: q.status,
          condition: q.condition,
          doctorId: q.doctor,
          startDate: q.from,
          endDate: q.to,
          page,
          limit: PAGE_SIZE,
        },
        signal
      ),
    [q.search, q.status, q.condition, q.doctor, q.from, q.to, page]
  );

  useEffect(() => {
    if (data && page > data.pagination.totalPages) update({ page: String(data.pagination.totalPages) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [toDelete, setToDelete] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (patient: Patient) => {
    setEditing(patient);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await patientsApi.remove(toDelete.id);
      toast.success(`${toDelete.name} was removed.`);
      setToDelete(null);
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete patient.');
    } finally {
      setDeleting(false);
    }
  };

  // Status lives in the segmented control, so it isn't counted in the collapsible filter badge.
  const filterCount = [q.condition, q.doctor, q.from || q.to].filter(Boolean).length;
  const anyActive = filterCount > 0 || Boolean(q.search) || Boolean(q.status);
  const clearAll = () => {
    setSearchText('');
    update({ search: '', status: '', condition: '', doctor: '', from: '', to: '' });
  };

  const rows = data?.data ?? [];
  const doctors = data?.filters.doctors ?? [];
  const conditions = data?.filters.conditions ?? [];
  const refreshing = loading && data !== null;

  return (
    <>
      <PageHeader
        title="Patients"
        description={data ? `${formatNumber(data.pagination.total)} ${data.pagination.total === 1 ? 'patient' : 'patients'} ${anyActive ? 'match your filters' : 'on record'}.` : 'Search, filter and manage every patient record.'}
        actions={<Button onClick={openCreate} icon={<Plus className="size-4" />} disabled={doctors.length === 0 && data !== null}>Add patient</Button>}
      />

      <FilterBar search={searchText} onSearchChange={setSearchText} placeholder="Search name, condition, doctor, phone…" activeCount={filterCount + (q.search ? 1 : 0)} onClear={clearAll}>
        <Select aria-label="Filter by condition" value={q.condition} onChange={(e) => update({ condition: e.target.value })} wrapperClassName="lg:w-48">
          <option value="">All conditions</option>
          {conditions.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select aria-label="Filter by doctor" value={q.doctor} onChange={(e) => update({ doctor: e.target.value })} wrapperClassName="lg:w-52">
          <option value="">All doctors</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
        <DateRange start={q.from} end={q.to} startLabel="Visited from" endLabel="Visited to" onChange={({ start, end }) => update({ from: start, to: end })} />
      </FilterBar>

      <div className="mb-4 flex">
        <Segmented label="Filter by status" options={STATUS_OPTIONS} value={q.status} onChange={(value) => update({ status: value })} />
      </div>

      <Card className="overflow-hidden">
        {error && !data ? (
          <EmptyState icon={<Users className="size-6" />} title="Couldn’t load patients" description={error} action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <ListSkeleton rows={8} />
        ) : rows.length === 0 ? (
          anyActive ? (
            <EmptyState
              icon={<Users className="size-6" />}
              title="No patients match your filters"
              description="Adjust the search, status or date range to widen the results."
              action={<Button variant="secondary" onClick={clearAll}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={<Users className="size-6" />}
              title="No patients yet"
              description={doctors.length === 0 ? 'Add a doctor first, then register patients under them.' : 'Register your first patient to begin tracking care.'}
              action={doctors.length === 0 ? <Link href="/doctors" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">Go to doctors</Link> : <Button onClick={openCreate} icon={<Plus className="size-4" />}>Add patient</Button>}
            />
          )
        ) : (
          <div className={cn('transition-opacity duration-200', refreshing && 'opacity-60')} aria-busy={refreshing}>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-sm">
                <thead className="border-b border-line bg-surface-2/60">
                  <tr>
                    <th scope="col" className={TH}>Patient</th>
                    <th scope="col" className={TH}>Age / Gender</th>
                    <th scope="col" className={TH}>Condition</th>
                    <th scope="col" className={TH}>Doctor</th>
                    <th scope="col" className={TH}>Status</th>
                    <th scope="col" className={TH}>Last visit</th>
                    <th scope="col" className={cn(TH, 'text-right')}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((patient) => (
                    <tr key={patient.id} className="transition-colors hover:bg-surface-2/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={patient.name} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{patient.name}</p>
                            <p className="mt-0.5 truncate text-xs text-ink-3">{patient.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="tabular whitespace-nowrap px-5 py-3.5 text-ink-2">{patient.age} · {patient.gender}</td>
                      <td className="px-5 py-3.5 font-medium text-ink">{patient.condition}</td>
                      <td className="px-5 py-3.5">
                        <Link href={`/doctors/${patient.doctor_id}`} className="block truncate font-medium text-ink hover:text-brand">{patient.doctor_name}</Link>
                        <p className="mt-0.5 truncate text-xs text-ink-3">{patient.doctor_specialization}</p>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={patient.status} /></td>
                      <td className="tabular whitespace-nowrap px-5 py-3.5 text-ink-2">{formatDate(patient.visit_date)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          <IconButton label={`Edit ${patient.name}`} onClick={() => openEdit(patient)}><Pencil className="size-4" /></IconButton>
                          <IconButton label={`Delete ${patient.name}`} tone="danger" onClick={() => setToDelete(patient)}><Trash2 className="size-4" /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {rows.map((patient) => (
                <li key={patient.id} className="p-4">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={patient.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold text-ink">{patient.name}</p>
                        <StatusBadge status={patient.status} />
                      </div>
                      <p className="mt-0.5 text-[13px] text-ink-2">{patient.condition} · {patient.age} · {patient.gender}</p>
                    </div>
                  </div>
                  <dl className="mt-3 grid gap-1.5 text-[13px] text-ink-2">
                    <div className="flex items-center gap-2"><Users className="size-3.5 shrink-0 text-ink-3" /><dd className="truncate">{patient.doctor_name}</dd></div>
                    <div className="flex items-center gap-2"><Phone className="size-3.5 shrink-0 text-ink-3" /><dd>{patient.phone}</dd></div>
                    <div className="flex items-center gap-2"><Mail className="size-3.5 shrink-0 text-ink-3" /><dd className="truncate">{patient.email}</dd></div>
                    <div className="flex items-center gap-2"><CalendarDays className="size-3.5 shrink-0 text-ink-3" /><dd>Visited {formatDate(patient.visit_date)}</dd></div>
                  </dl>
                  <div className="mt-3 flex justify-end gap-1">
                    <IconButton label={`Edit ${patient.name}`} onClick={() => openEdit(patient)}><Pencil className="size-4" /></IconButton>
                    <IconButton label={`Delete ${patient.name}`} tone="danger" onClick={() => setToDelete(patient)}><Trash2 className="size-4" /></IconButton>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {data && rows.length > 0 && (
          <Pagination pagination={data.pagination} itemLabel={data.pagination.total === 1 ? 'patient' : 'patients'} onPageChange={(p) => update({ page: String(p) })} />
        )}
      </Card>

      <PatientFormModal open={formOpen} patient={editing} doctors={doctors} conditions={conditions} onClose={() => setFormOpen(false)} onSaved={refetch} />

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this patient?"
        description={toDelete ? `${toDelete.name}’s record will be permanently removed. This can’t be undone.` : ''}
        confirmLabel="Delete patient"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
