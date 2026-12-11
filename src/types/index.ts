export type PatientStatus = 'Active' | 'Follow-Up' | 'Recovered' | 'Critical';
export type PatientGender = 'Male' | 'Female' | 'Other';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthStatus {
  initialized: boolean;
  envOverride: boolean;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  joined_date: string;
  created_at: string;
  patient_count?: number;
}

export interface Patient {
  id: string;
  doctor_id: string;
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  visit_date: string;
  notes: string;
  created_at: string;
  doctor_name?: string;
  doctor_specialization?: string;
  doctor_hospital?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DoctorsResponse {
  data: Doctor[];
  pagination: PaginationMeta;
  filters: {
    specializations: string[];
    hospitals: string[];
  };
}

export interface PatientsResponse {
  data: Patient[];
  pagination: PaginationMeta;
  filters: {
    conditions: string[];
    statuses: PatientStatus[];
    doctors: Pick<Doctor, 'id' | 'name' | 'specialization' | 'hospital'>[];
  };
}

export interface AnalyticsResponse {
  summary: {
    totalDoctors: number;
    totalPatients: number;
    activePatients: number;
    avgPatientsPerDoctor: number;
    recentAdmissions7d: number;
  };
  patientsPerDoctor: {
    doctorId: string;
    name: string;
    specialization: string;
    hospital: string;
    patientCount: number;
  }[];
  dateStats: {
    date: string;
    patients: number;
    doctors: number;
  }[];
  byCondition: {
    condition: string;
    count: number;
  }[];
  bySpecialization: {
    specialization: string;
    doctors: number;
    patients: number;
  }[];
  byStatus: {
    status: PatientStatus;
    count: number;
  }[];
}
