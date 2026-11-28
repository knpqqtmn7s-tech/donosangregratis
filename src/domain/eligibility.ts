import { addDays, addMonths, ageOn, startOfDay } from './dates';

/**
 * Cuestionario de elegibilidad del donador.
 *
 * IMPORTANTE: la app solo FILTRA. El resultado no es un diagnóstico; la decisión
 * final siempre la toma el personal médico del banco de sangre.
 */

/** Reloj inyectable: permite fijar "hoy" en las pruebas (mock). */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/**
 * Límites configurables (observación O-05): no se fijan en el código de las reglas
 * para poder ajustarlos con asesoría médica sin reescribir la lógica.
 */
export interface EligibilityRules {
  minAge: number;
  maxAge: number;
  /** La regla pide MÁS de este peso (50 kg no es apto). */
  minWeightKgExclusive: number;
  tattooWaitMonths: number;
  surgeryWaitMonths: number;
  /**
   * Días mínimos entre donaciones (observación O-04). Valor provisional:
   * pendiente de confirmar con asesoría médica.
   */
  donationIntervalDays: number;
}

export const DEFAULT_RULES: EligibilityRules = {
  minAge: 18,
  maxAge: 65,
  minWeightKgExclusive: 50,
  tattooWaitMonths: 12,
  surgeryWaitMonths: 6,
  donationIntervalDays: 90,
};

export type RejectionCode = 'edad' | 'peso' | 'tatuaje' | 'cirugia' | 'intervalo';

export interface RejectionReason {
  code: RejectionCode;
  message: string;
}

export interface QuestionnaireAnswers {
  birthDate: Date;
  weightKg: number;
  lastTattooOrPiercing?: Date | null;
  lastSurgery?: Date | null;
  lastDonation?: Date | null;
}

export interface EligibilityResult {
  eligible: boolean;
  /** Todos los motivos, no solo el primero: el donador sabe exactamente qué le falta. */
  reasons: RejectionReason[];
  /** Si solo hay motivos de espera, la fecha a partir de la cual vuelve a ser apto. */
  nextEligibleDate: Date | null;
}

export function checkEligibility(
  answers: QuestionnaireAnswers,
  clock: Clock,
  rules: EligibilityRules = DEFAULT_RULES,
): EligibilityResult {
  const today = startOfDay(clock.now());
  const reasons: RejectionReason[] = [];
  const waitUntil: Date[] = [];

  const age = ageOn(answers.birthDate, today);
  if (age < rules.minAge || age > rules.maxAge) {
    reasons.push({
      code: 'edad',
      message: `La edad debe estar entre ${rules.minAge} y ${rules.maxAge} años (tienes ${age}).`,
    });
  }

  if (!Number.isFinite(answers.weightKg) || answers.weightKg <= rules.minWeightKgExclusive) {
    reasons.push({
      code: 'peso',
      message: `El peso debe ser mayor a ${rules.minWeightKgExclusive} kg.`,
    });
  }

  // O-03: se asume apto al cumplir el plazo completo (el mismo día cuenta como cumplido).
  const timed: [Date | null | undefined, Date | null, RejectionCode, string][] = [
    [
      answers.lastTattooOrPiercing,
      answers.lastTattooOrPiercing ? addMonths(answers.lastTattooOrPiercing, rules.tattooWaitMonths) : null,
      'tatuaje',
      `Deben pasar ${rules.tattooWaitMonths} meses desde tu último tatuaje o perforación.`,
    ],
    [
      answers.lastSurgery,
      answers.lastSurgery ? addMonths(answers.lastSurgery, rules.surgeryWaitMonths) : null,
      'cirugia',
      `Deben pasar ${rules.surgeryWaitMonths} meses desde tu última cirugía.`,
    ],
    [
      answers.lastDonation,
      answers.lastDonation ? addDays(answers.lastDonation, rules.donationIntervalDays) : null,
      'intervalo',
      `Deben pasar ${rules.donationIntervalDays} días entre donaciones para cuidar tu salud.`,
    ],
  ];

  for (const [eventDate, okFrom, code, message] of timed) {
    if (eventDate && okFrom && okFrom.getTime() > today.getTime()) {
      reasons.push({ code, message });
      waitUntil.push(okFrom);
    }
  }

  const onlyWaiting = reasons.length > 0 && reasons.every((r) => ['tatuaje', 'cirugia', 'intervalo'].includes(r.code));
  const nextEligibleDate = onlyWaiting
    ? new Date(Math.max(...waitUntil.map((d) => d.getTime())))
    : null;

  return { eligible: reasons.length === 0, reasons, nextEligibleDate };
}
