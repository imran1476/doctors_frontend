import { getToken } from '@/lib/session';
import type {
  AnalyticsResponse,
  AuthStatus,
  Doctor,
  DoctorsResponse,
  Patient,
  PatientGender,
  PatientStatus,
  PatientsResponse,
  User,
} from '@/types';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions extends RequestInit {
  /** Skip the global "session expired" handler (used by the login form). */
  skipAuthHandler?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuthHandler, ...init } = options;
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');

  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !skipAuthHandler && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(payload.error || `Request failed (${response.status})`, response.status);
  }
  return payload as T;
}

function toQuery(query: object): string {
  const params = new URLSearchParams();
  Object.entries(query as Record<string, unknown>).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/* ------------------------------ Auth ------------------------------ */
export const authApi = {
  status: () => request<AuthStatus>('/api/auth/status'),
  setup: (data: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuthHandler: true,
    }),
  login: (data: { email?: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuthHandler: true,
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
  createUser: (data: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/api/auth/users', { method: 'POST', body: JSON.stringify(data) }),
};

/* ----------------------------- Doctors ---------------------------- */
export interface DoctorInput {
  name: string;
  specialization: string;
  hospital: string;
  phone: string;
  email: string;
  joined_date?: string;
}

export interface DoctorsQuery {
  search?: string;
  specialization?: string;
  hospital?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PatientInput {
  name: string;
  age: number;
  gender: PatientGender;
  phone: string;
  email: string;
  condition: string;
  status: PatientStatus;
  visit_date?: string;
  notes?: string;
}

export const doctorsApi = {
  list: (query: DoctorsQuery = {}, signal?: AbortSignal) =>
    request<DoctorsResponse>(`/api/doctors${toQuery(query)}`, { signal }),
  create: (data: DoctorInput) =>
    request<{ data: Doctor }>('/api/doctors', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: DoctorInput) =>
    request<{ data: Doctor }>(`/api/doctors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/doctors/${id}`, { method: 'DELETE' }),
  getPatients: (doctorId: string, search = '', signal?: AbortSignal) =>
    request<{ doctor: Doctor; patients: Patient[] }>(
      `/api/doctors/${doctorId}/patients${toQuery({ search: search.trim() })}`,
      { signal }
    ),
  addPatient: (doctorId: string, data: PatientInput) =>
    request<{ data: Patient }>(`/api/doctors/${doctorId}/patients`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  removePatient: (doctorId: string, patientId: string) =>
    request<{ deleted: boolean; id: string }>(`/api/doctors/${doctorId}/patients/${patientId}`, {
      method: 'DELETE',
    }),
};

/* ----------------------------- Patients --------------------------- */
export interface PatientsQuery {
  search?: string;
  condition?: string;
  status?: string;
  doctorId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export const patientsApi = {
  list: (query: PatientsQuery = {}, signal?: AbortSignal) =>
    request<PatientsResponse>(`/api/patients${toQuery(query)}`, { signal }),
  create: (data: PatientInput & { doctor_id: string }) =>
    request<{ data: Patient }>('/api/patients', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: PatientInput & { doctor_id: string }) =>
    request<{ data: Patient }>(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/patients/${id}`, { method: 'DELETE' }),
};

/* ---------------------------- Analytics --------------------------- */
export const analyticsApi = {
  get: (params: { startDate?: string; endDate?: string } = {}, signal?: AbortSignal) =>
    request<AnalyticsResponse>(`/api/analytics${toQuery(params)}`, { signal }),
};
