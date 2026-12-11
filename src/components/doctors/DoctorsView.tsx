'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, ChevronRight, Mail, Pencil, Phone, Plus, Stethoscope, Trash2, Users } from 'lucide-react';
import { DoctorFormModal } from '@/components/doctors/DoctorFormModal';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DateRange } from '@/components/ui/DateRange';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterBar } from '@/components/ui/FilterBar';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/context/toast';
import { useDebounce } from '@/hooks/useDebounce';
import { useFetch } from '@/hooks/useFetch';
import { useQueryParams } from '@/hooks/useQueryParams';
import { cn } from '@/lib/cn';
import { formatDate, formatNumber } from '@/lib/format';
import { doctorsApi } from '@/services/api';
import type { Doctor } from '@/types';

const PAGE_SIZE = 10;

const DEFAULTS = {
  search: '',
  specialization: '',
  hospital: '',
  from: '',
  to: '',
  sort: 'joined_date',
  order: 'desc',
  page: '1',
};

type SortField = 'name' | 'specialization' | 'hospital' | 'patient_count' | 'joined_date';

const TH = 'px-5 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-ink-3';

function SortHeader({
  label,
  field,
  sort,
  order,
  onSort,
  className,
}: {
  label: string;
  field: SortField;
  sort: string;
  order: string;
  onSort: (field: SortField) => void;
  className?: string;
}) {
  const active = sort === field;
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th scope="col" className={cn(TH, className)} aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={cn('-mx-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 uppercase tracking-wider transition-colors hover:text-ink', active && 'text-ink')}
      >
        {label}
        <Icon className={cn('size-3', active ? 'text-brand' : 'opacity-60')} />
      </button>
    </th>
  );
}

export function DoctorsView() {
  const toast = useToast();
  const [q, update] = useQueryParams(DEFAULTS);

  const [searchText, setSearchText] = useState(q.search);
  const debouncedSearch = useDebounce(searchText, 300);
  useEffect(() => {
    if (debouncedSearch !== q.search) update({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);
  const order = q.order === 'asc' ? 'asc' : 'desc';

  const { data, error, loading, refetch } = useFetch(
    (signal) =>
      doctorsApi.list(
        {
          search: q.search,
          specialization: q.specialization,
          hospital: q.hospital,
          startDate: q.from,
          endDate: q.to,
          sortBy: q.sort,
          sortOrder: order,
          page,
          limit: PAGE_SIZE,
        },
        signal
      ),
    [q.search, q.specialization, q.hospital, q.from, q.to, q.sort, order, page]
  );

  // If the current page disappears (e.g. after deleting the last row), step back.
  useEffect(() => {
    if (data && page > data.pagination.totalPages) update({ page: String(data.pagination.totalPages) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [toDelete, setToDelete] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (doctor: Doctor) => {
    setEditing(doctor);
    setFormOpen(true);
  };

  const handleSort = (field: SortField) => {
    if (q.sort === field) update({ order: order === 'asc' ? 'desc' : 'asc' });
    else update({ sort: field, order: field === 'joined_date' || field === 'patient_count' ? 'desc' : 'asc' });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await doctorsApi.remove(toDelete.id);
      toast.success(`${toDelete.name} was removed.`);
      setToDelete(null);
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete doctor.');
    } finally {
      setDeleting(false);
    }
  };

  const activeFilters = [q.specialization, q.hospital, q.from || q.to, q.search].filter(Boolean).length;
  const clearAll = () => {
    setSearchText('');
    update({ search: '', specialization: '', hospital: '', from: '', to: '' });
  };

  const specializations = data?.filters.specializations ?? [];
  const hospitals = data?.filters.hospitals ?? [];
  const rows = data?.data ?? [];
  const total = data?.pagination.total ?? 0;
  const refreshing = loading && data !== null;

  const header = useMemo(
    () => (
      <PageHeader
        title="Doctors"
        description={data ? `${formatNumber(data.pagination.total)} ${data.pagination.total === 1 ? 'physician' : 'physicians'} ${activeFilters ? 'match your filters' : 'in the roster'}.` : 'Manage the physician roster and their caseloads.'}
        actions={<Button onClick={openCreate} icon={<Plus className="size-4" />}>Add doctor</Button>}
      />
    ),
    [data, activeFilters]
  );

  return (
    <>
      {header}

      <FilterBar search={searchText} onSearchChange={setSearchText} placeholder="Search name, hospital, email, phone…" activeCount={activeFilters} onClear={clearAll}>
        <Select aria-label="Filter by specialization" value={q.specialization} onChange={(e) => update({ specialization: e.target.value })} wrapperClassName="lg:w-48">
          <option value="">All specializations</option>
          {specializations.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select aria-label="Filter by hospital" value={q.hospital} onChange={(e) => update({ hospital: e.target.value })} wrapperClassName="lg:w-52">
          <option value="">All hospitals</option>
          {hospitals.map((h) => <option key={h} value={h}>{h}</option>)}
        </Select>
        <DateRange start={q.from} end={q.to} startLabel="Joined from" endLabel="Joined to" onChange={({ start, end }) => update({ from: start, to: end })} />
      </FilterBar>

      <Card className="overflow-hidden">
        {error && !data ? (
          <EmptyState
            icon={<Stethoscope className="size-6" />}
            title="Couldn’t load doctors"
            description={error}
            action={<Button onClick={refetch}>Try again</Button>}
          />
        ) : !data ? (
          <ListSkeleton rows={7} />
        ) : rows.length === 0 ? (
          activeFilters > 0 ? (
            <EmptyState
              icon={<Stethoscope className="size-6" />}
              title="No doctors match your filters"
              description="Try a different search term or clear the filters to see the full roster."
              action={<Button variant="secondary" onClick={clearAll}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={<Stethoscope className="size-6" />}
              title="No doctors yet"
              description="Add your first physician to start assigning patients and tracking caseloads."
              action={<Button onClick={openCreate} icon={<Plus className="size-4" />}>Add doctor</Button>}
            />
          )
        ) : (
          <div className={cn('transition-opacity duration-200', refreshing && 'opacity-60')} aria-busy={refreshing}>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead className="border-b border-line bg-surface-2/60">
                  <tr>
                    <SortHeader label="Doctor" field="name" sort={q.sort} order={order} onSort={handleSort} />
                    <SortHeader label="Specialization" field="specialization" sort={q.sort} order={order} onSort={handleSort} />
                    <SortHeader label="Hospital" field="hospital" sort={q.sort} order={order} onSort={handleSort} />
                    <SortHeader label="Patients" field="patient_count" sort={q.sort} order={order} onSort={handleSort} />
                    <SortHeader label="Joined" field="joined_date" sort={q.sort} order={order} onSort={handleSort} />
                    <th scope="col" className={cn(TH, 'text-right')}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((doctor) => (
                    <tr key={doctor.id} className="group transition-colors hover:bg-surface-2/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <Avatar name={doctor.name} />
                          <div className="min-w-0">
                            <Link href={`/doctors/${doctor.id}`} className="block truncate font-semibold text-ink hover:text-brand">{doctor.name}</Link>
                            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-3"><Mail className="size-3 shrink-0" />{doctor.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5"><Chip>{doctor.specialization}</Chip></td>
                      <td className="px-5 py-3.5 text-ink-2">{doctor.hospital}</td>
                      <td className="px-5 py-3.5">
                        <span className="tabular inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-ink">
                          <Users className="size-3" />{doctor.patient_count ?? 0}
                        </span>
                      </td>
                      <td className="tabular whitespace-nowrap px-5 py-3.5 text-ink-2">{formatDate(doctor.joined_date)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          <IconButton label={`Edit ${doctor.name}`} onClick={() => openEdit(doctor)}><Pencil className="size-4" /></IconButton>
                          <IconButton label={`Delete ${doctor.name}`} tone="danger" onClick={() => setToDelete(doctor)}><Trash2 className="size-4" /></IconButton>
                          <Link href={`/doctors/${doctor.id}`} aria-label={`Open ${doctor.name}`} className="ml-1 inline-flex size-8 items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-brand-soft hover:text-brand">
                            <ChevronRight className="size-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {rows.map((doctor) => (
                <li key={doctor.id} className="p-4">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={doctor.name} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/doctors/${doctor.id}`} className="block truncate font-semibold text-ink">{doctor.name}</Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <Chip>{doctor.specialization}</Chip>
                        <span className="tabular inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 text-xs font-bold text-brand-ink"><Users className="size-3" />{doctor.patient_count ?? 0}</span>
                      </div>
                    </div>
                  </div>
                  <dl className="mt-3 grid gap-1.5 text-[13px] text-ink-2">
                    <div className="flex items-center gap-2"><Building2 className="size-3.5 shrink-0 text-ink-3" /><dd className="truncate">{doctor.hospital}</dd></div>
                    <div className="flex items-center gap-2"><Phone className="size-3.5 shrink-0 text-ink-3" /><dd>{doctor.phone}</dd></div>
                    <div className="flex items-center gap-2"><Mail className="size-3.5 shrink-0 text-ink-3" /><dd className="truncate">{doctor.email}</dd></div>
                  </dl>
                  <div className="mt-3.5 flex items-center justify-between">
                    <span className="text-xs text-ink-3">Joined {formatDate(doctor.joined_date)}</span>
                    <div className="flex items-center gap-1">
                      <IconButton label={`Edit ${doctor.name}`} onClick={() => openEdit(doctor)}><Pencil className="size-4" /></IconButton>
                      <IconButton label={`Delete ${doctor.name}`} tone="danger" onClick={() => setToDelete(doctor)}><Trash2 className="size-4" /></IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {data && rows.length > 0 && (
          <Pagination pagination={data.pagination} itemLabel={total === 1 ? 'doctor' : 'doctors'} onPageChange={(p) => update({ page: String(p) })} />
        )}
      </Card>

      <DoctorFormModal open={formOpen} doctor={editing} specializations={specializations} hospitals={hospitals} onClose={() => setFormOpen(false)} onSaved={refetch} />

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this doctor?"
        description={
          toDelete
            ? `${toDelete.name} and ${toDelete.patient_count ? `all ${toDelete.patient_count} assigned ${toDelete.patient_count === 1 ? 'patient' : 'patients'}` : 'their record'} will be permanently removed. This can’t be undone.`
            : ''
        }
        confirmLabel="Delete doctor"
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
