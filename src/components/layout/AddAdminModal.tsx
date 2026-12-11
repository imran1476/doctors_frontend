'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/Field';
import { useToast } from '@/context/toast';
import { authApi } from '@/services/api';

interface AddAdminModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddAdminModal({ open, onClose }: AddAdminModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setEmail('');
    setPassword('');
    setError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await authApi.createUser({ name: name.trim(), email: email.trim(), password });
      toast.success(`Administrator account created for ${res.user.email}.`);
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create administrator.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add administrator"
      description="Give a colleague full access to the portal."
      size="sm"
      locked={saving}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>Cancel</Button>
          <Button type="submit" form="add-admin-form" loading={saving}>Create account</Button>
        </>
      }
    >
      <form id="add-admin-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger">
            {error}
          </div>
        )}
        <TextField label="Full name" required autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. Amina Chowdhury" />
        <TextField label="Email address" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="amina@hospital.org" />
        <TextField label="Password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters." />
      </form>
    </Modal>
  );
}
