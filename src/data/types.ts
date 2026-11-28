import { BloodType } from '../domain/bloodTypes';
import { GeoPoint } from '../domain/matching';

export type Role = 'donor' | 'requester' | 'institution';

export interface User {
  id: string;
  name: string;
  role: Role;
  /** Solo para usuarios de una institución de salud. */
  institutionId?: string;
}

/** Fechas en formato 'AAAA-MM-DD'; null = nunca. */
export interface DonorProfile {
  userId: string;
  bloodType: BloodType;
  birthDate: string;
  weightKg: number;
  lastTattooOrPiercing: string | null;
  lastSurgery: string | null;
  lastDonation: string | null;
  /** Ubicación aproximada (no exacta) por privacidad. */
  location: GeoPoint;
  available: boolean;
}

export interface Institution {
  id: string;
  name: string;
  kind: 'hospital' | 'banco';
  verified: boolean;
  address: string;
  location: GeoPoint;
}

export type RequestStatus = 'pending' | 'active' | 'fulfilled' | 'rejected' | 'cancelled';
export type Urgency = 'normal' | 'urgente';
export type Component = 'Sangre total' | 'Plaquetas' | 'Plasma';

export type ResponseStatus = 'accepted' | 'cancelled' | 'attended' | 'donated' | 'deferred';

export interface DonorResponse {
  donorId: string;
  status: ResponseStatus;
  updatedAt: string;
}

export interface Report {
  userId: string;
  reason: string;
  createdAt: string;
}

/**
 * Necesidad de sangre publicada por (o validada por) una institución.
 * No es una donación dirigida a un paciente (NOM-253-SSA1-2012, 6.3): la sangre
 * se dona al banco de la institución, que la asigna según criterios médicos.
 */
export interface BloodRequest {
  id: string;
  institutionId: string;
  bloodType: BloodType;
  component: Component;
  unitsNeeded: number;
  urgency: Urgency;
  note: string;
  createdBy: string;
  createdAt: string;
  status: RequestStatus;
  validatedAt?: string;
  responses: DonorResponse[];
  reports: Report[];
}

export interface Donation {
  id: string;
  donorId: string;
  institutionId: string;
  requestId: string | null;
  date: string;
}

export interface AppData {
  users: User[];
  donors: Record<string, DonorProfile>;
  institutions: Institution[];
  requests: BloodRequest[];
  donations: Donation[];
}
