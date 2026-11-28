/**
 * Compatibilidad de glóbulos rojos (sistema ABO y Rh estándar).
 * Función pura, sin dependencias: se prueba de forma exhaustiva (casos CT-01 a CT-08).
 */

export const BLOOD_TYPES = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'] as const;
export type BloodType = (typeof BLOOD_TYPES)[number];

export class InvalidBloodTypeError extends Error {
  constructor(value: string) {
    super(`Tipo de sangre inválido: «${value}»`);
    this.name = 'InvalidBloodTypeError';
  }
}

export function isBloodType(value: string): value is BloodType {
  return (BLOOD_TYPES as readonly string[]).includes(value);
}

/** Normaliza y valida. Lanza InvalidBloodTypeError en lugar de adivinar (CT-08). */
export function parseBloodType(value: string): BloodType {
  const normalized = value.trim().toUpperCase();
  if (!isBloodType(normalized)) throw new InvalidBloodTypeError(value);
  return normalized;
}

function antigens(type: BloodType) {
  const abo = type.slice(0, -1);
  return { A: abo.includes('A'), B: abo.includes('B'), Rh: type.endsWith('+') };
}

/**
 * ¿Puede `donor` donar glóbulos rojos a `recipient`?
 * Regla: el donador no debe tener ningún antígeno (A, B, Rh) que el receptor no tenga.
 */
export function canDonate(donor: string, recipient: string): boolean {
  const d = antigens(parseBloodType(donor));
  const r = antigens(parseBloodType(recipient));
  return (!d.A || r.A) && (!d.B || r.B) && (!d.Rh || r.Rh);
}

/** Tipos de donador que le sirven a un paciente (amplía la búsqueda más allá del mismo tipo). */
export function compatibleDonorsFor(patient: string): BloodType[] {
  const p = parseBloodType(patient);
  return BLOOD_TYPES.filter((d) => canDonate(d, p));
}

/** Tipos de paciente a los que puede ayudar un donador. */
export function compatibleRecipientsFor(donor: string): BloodType[] {
  const d = parseBloodType(donor);
  return BLOOD_TYPES.filter((r) => canDonate(d, r));
}
