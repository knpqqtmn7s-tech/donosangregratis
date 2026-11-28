import { BloodType, canDonate } from './bloodTypes';
import { parseISODate } from './dates';
import { checkEligibility, Clock, DEFAULT_RULES, EligibilityRules } from './eligibility';

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Distancia en km entre dos puntos (fórmula de Haversine). */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface MatchableDonor {
  userId: string;
  bloodType: BloodType;
  birthDate: string;
  weightKg: number;
  lastTattooOrPiercing: string | null;
  lastSurgery: string | null;
  lastDonation: string | null;
  location: GeoPoint;
  available: boolean;
}

export interface DonorMatch<T extends MatchableDonor> {
  donor: T;
  distanceKm: number;
}

/**
 * "Notificaciones con propósito": solo donadores disponibles, compatibles,
 * cercanos y que pasan el cuestionario reciben la alerta.
 */
export function findMatchingDonors<T extends MatchableDonor>(
  patientType: BloodType,
  site: GeoPoint,
  donors: T[],
  clock: Clock,
  options: { radiusKm?: number; rules?: EligibilityRules } = {},
): DonorMatch<T>[] {
  const radiusKm = options.radiusKm ?? 15;
  const rules = options.rules ?? DEFAULT_RULES;

  return donors
    .filter((d) => d.available && canDonate(d.bloodType, patientType))
    .map((d) => ({ donor: d, distanceKm: distanceKm(d.location, site) }))
    .filter((m) => m.distanceKm <= radiusKm)
    .filter((m) => {
      const birthDate = parseISODate(m.donor.birthDate);
      if (!birthDate) return false;
      return checkEligibility(
        {
          birthDate,
          weightKg: m.donor.weightKg,
          lastTattooOrPiercing: parseISODate(m.donor.lastTattooOrPiercing),
          lastSurgery: parseISODate(m.donor.lastSurgery),
          lastDonation: parseISODate(m.donor.lastDonation),
        },
        clock,
        rules,
      ).eligible;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
