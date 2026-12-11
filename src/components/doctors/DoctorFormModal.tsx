'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/toast';
import { todayISO } from '@/lib/format';
import { doctorsApi } from '@/services/api';
import type { Doctor } from '@/types';

interface DoctorFormModalProps {
  open: boolean;
  doctor: Doctor | null;
  specializations: string[];
  hospitals: string[];
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  joined_date: string;
}

const emptyForm = (): FormState => ({
  name: '',
  specialization: '',
  hospital: '',
  phone: '',
  email: '',
  joined_date: todayISO(),
});

export function DoctorFormModal({ open, doctor, specializations, hospitals, onClose, onSaved }: DoctorFormModalProps) {
  const toast = useToast();
  const listId = useId();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      doctor
        ? {
            name: doctor.name,
            specialization: doctor.specialization,
            hospital: doctor.hospital,
            phone: doctor.phone,
            email: doctor.email,
            joined_date: doctor.joined_date,
          }
        : emptyForm()
    );
  }, [open, doctor]);

  const set = (key: keyof FormState) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        specialization: form.specialization.trim(),
        hospital: form.hospital.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        joined_date: form.joined_date || undefined,
      };
      if (doctor) await doctorsApi.update(doctor.id, payload);
      else await doctorsApi.create(payload);
      toast.success(doctor ? 'Doctor updated successfully.' : 'Doctor added to the roster.');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save doctor.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={doctor ? 'Edit doctor' : 'Add a doctor'}
      description={doctor ? 'Update the physician’s profile details.' : 'Register a new physician in the roster.'}
      locked={saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="doctor-form" loading={saving}>{doctor ? 'Save changes' : 'Add doctor'}</Button>
        </>
      }
    >
      <form id="doctor-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger sm:col-span-2">
            {error}
          </div>
        )}
        <TextField wrapperClassName="sm:col-span-2" label="Full name" required value={form.name} onChange={set('name')} placeholder="Dr. Farhana Rahman" maxLength={100} />
        <TextField label="Specialization" required list={`${listId}-spec`} value={form.specialization} onChange={set('specialization')} placeholder="Cardiology" maxLength={80} />
        <TextField label="Hospital" required list={`${listId}-hosp`} value={form.hospital} onChange={set('hospital')} placeholder="Square Specialty Hospital" maxLength={120} />
        <TextField label="Phone" type="tel" required value={form.phone} onChange={set('phone')} placeholder="+880 1711-000000" maxLength={30} minLength={6} />
        <TextField label="Email" type="email" required value={form.email} onChange={set('email')} placeholder="doctor@hospital.org" />
        <TextField wrapperClassName="sm:col-span-2" label="Joined date" type="date" value={form.joined_date} max={todayISO()} onChange={set('joined_date')} hint="Used for date-wise filtering and analytics." />
        <datalist id={`${listId}-spec`}>{specializations.map((s) => <option key={s} value={s} />)}</datalist>
        <datalist id={`${listId}-hosp`}>{hospitals.map((h) => <option key={h} value={h} />)}</datalist>
      </form>
    </Modal>
  );
}
