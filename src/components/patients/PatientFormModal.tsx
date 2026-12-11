'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/context/toast';
import { PATIENT_STATUSES, todayISO } from '@/lib/format';
import { doctorsApi, patientsApi } from '@/services/api';
import type { Patient, PatientGender, PatientStatus } from '@/types';

export interface DoctorOption {
  id: string;
  name: string;
  specialization: string;
}

interface PatientFormModalProps {
  open: boolean;
  patient: Patient | null;
  /** Doctor list for the assignment dropdown (patients page). */
  doctors?: DoctorOption[];
  /** When set, the patient is created under this doctor and the dropdown is hidden. */
  fixedDoctor?: DoctorOption;
  conditions?: string[];
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  doctor_id: string;
  name: string;
  age: string;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  visit_date: string;
  notes: string;
}

const emptyForm = (doctorId: string): FormState => ({
  doctor_id: doctorId,
  name: '',
  age: '',
  gender: 'Male',
  phone: '',
  email: '',
  condition: '',
  status: 'Active',
  visit_date: todayISO(),
  notes: '',
});

export function PatientFormModal({ open, patient, doctors = [], fixedDoctor, conditions = [], onClose, onSaved }: PatientFormModalProps) {
  const toast = useToast();
  const listId = useId();
  const [form, setForm] = useState<FormState>(emptyForm(fixedDoctor?.id ?? ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (patient) {
      setForm({
        doctor_id: patient.doctor_id,
        name: patient.name,
        age: String(patient.age),
        gender: patient.gender,
        phone: patient.phone,
        email: patient.email,
        condition: patient.condition,
        status: patient.status,
        visit_date: patient.visit_date,
        notes: patient.notes || '',
      });
    } else {
      setForm(emptyForm(fixedDoctor?.id ?? doctors[0]?.id ?? ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, patient, fixedDoctor?.id]);

  const set = (key: keyof FormState) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.doctor_id) {
      setError('Please choose the doctor this patient is assigned to.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        age: Number(form.age),
        gender: form.gender,
        phone: form.phone.trim(),
        email: form.email.trim(),
        condition: form.condition.trim(),
        status: form.status,
        visit_date: form.visit_date || undefined,
        notes: form.notes.trim(),
      };

      if (patient) {
        await patientsApi.update(patient.id, { ...payload, doctor_id: form.doctor_id });
      } else if (fixedDoctor) {
        await doctorsApi.addPatient(fixedDoctor.id, payload);
      } else {
        await patientsApi.create({ ...payload, doctor_id: form.doctor_id });
      }
      toast.success(patient ? 'Patient record updated.' : 'Patient added successfully.');
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save patient record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={patient ? 'Edit patient' : 'Add a patient'}
      description={
        fixedDoctor && !patient
          ? `New patient under ${fixedDoctor.name}.`
          : patient
            ? 'Update the patient’s details and care status.'
            : 'Create a patient record and assign a doctor.'
      }
      locked={saving}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="patient-form" loading={saving}>{patient ? 'Save changes' : 'Add patient'}</Button>
        </>
      }
    >
      <form id="patient-form" onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-6">
        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger sm:col-span-6">
            {error}
          </div>
        )}
        <TextField wrapperClassName="sm:col-span-4" label="Full name" required value={form.name} onChange={set('name')} placeholder="Amina Begum" maxLength={100} />
        <TextField wrapperClassName="sm:col-span-2" label="Age" type="number" required min={0} max={130} value={form.age} onChange={set('age')} placeholder="42" inputMode="numeric" />

        <SelectField wrapperClassName="sm:col-span-2" label="Gender" value={form.gender} onChange={set('gender')}>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </SelectField>
        <TextField wrapperClassName="sm:col-span-2" label="Phone" type="tel" required minLength={6} maxLength={30} value={form.phone} onChange={set('phone')} placeholder="+880 1812-000000" />
        <TextField wrapperClassName="sm:col-span-2" label="Email" type="email" required value={form.email} onChange={set('email')} placeholder="name@mail.com" />

        <TextField wrapperClassName="sm:col-span-3" label="Medical condition" required list={`${listId}-cond`} value={form.condition} onChange={set('condition')} placeholder="Hypertension" maxLength={100} />
        <SelectField wrapperClassName="sm:col-span-3" label="Status" value={form.status} onChange={set('status')}>
          {PATIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </SelectField>

        {!fixedDoctor && (
          <SelectField wrapperClassName="sm:col-span-3" label="Assigned doctor" required value={form.doctor_id} onChange={set('doctor_id')}>
            <option value="" disabled>Select a doctor…</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialization}</option>)}
          </SelectField>
        )}
        <TextField wrapperClassName={fixedDoctor ? 'sm:col-span-6' : 'sm:col-span-3'} label="Visit date" type="date" value={form.visit_date} onChange={set('visit_date')} />

        <TextAreaField wrapperClassName="sm:col-span-6" label="Clinical notes" value={form.notes} onChange={set('notes')} placeholder="Optional notes about treatment, follow-ups or observations…" maxLength={500} rows={3} />
        <datalist id={`${listId}-cond`}>{conditions.map((c) => <option key={c} value={c} />)}</datalist>
      </form>
    </Modal>
  );
}
