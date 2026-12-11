import type { Metadata } from 'next';
import { DoctorDetailView } from '@/components/doctors/DoctorDetailView';

export const metadata: Metadata = { title: 'Doctor profile' };

export default function DoctorDetailPage() {
  return <DoctorDetailView />;
}
