import { addDays, addMonths, addYears } from '../src/domain/dates';
import { checkEligibility, Clock, QuestionnaireAnswers } from '../src/domain/eligibility';

/** Reloj simulado: "hoy" es el 21/11/2026 en todas las pruebas (sección 3 del documento). */
const TODAY = new Date(2026, 10, 21);
const fixedClock: Clock = { now: jest.fn(() => TODAY) };

const yearsAgo = (n: number) => addYears(TODAY, -n);
const monthsAgo = (n: number) => addMonths(TODAY, -n);

/** Donador base apto; cada caso cambia solo lo que prueba. */
const base = (overrides: Partial<QuestionnaireAnswers> = {}): QuestionnaireAnswers => ({
  birthDate: yearsAgo(30),
  weightKg: 70,
  lastTattooOrPiercing: null,
  lastSurgery: null,
  lastDonation: null,
  ...overrides,
});

const codes = (a: QuestionnaireAnswers) => checkEligibility(a, fixedClock).reasons.map((r) => r.code);

describe('Cuestionario de elegibilidad (CE)', () => {
  test('CE-01: edad 17 → no apto: edad', () => {
    expect(codes(base({ birthDate: yearsAgo(17) }))).toEqual(['edad']);
  });

  test('CE-02: edad 18 (límite inferior) → apto', () => {
    expect(checkEligibility(base({ birthDate: yearsAgo(18) }), fixedClock).eligible).toBe(true);
  });

  test('CE-03: edad 65 (límite superior) → apto', () => {
    expect(checkEligibility(base({ birthDate: yearsAgo(65) }), fixedClock).eligible).toBe(true);
  });

  test('CE-04: edad 66 → no apto: edad', () => {
    expect(codes(base({ birthDate: yearsAgo(66) }))).toEqual(['edad']);
  });

  test('CE-05: peso 50 kg (la regla pide más de 50) → no apto: peso', () => {
    expect(codes(base({ weightKg: 50 }))).toEqual(['peso']);
  });

  test('CE-06: peso 51 kg → apto', () => {
    expect(checkEligibility(base({ weightKg: 51 }), fixedClock).eligible).toBe(true);
  });

  test('CE-07: tatuaje hace 11 meses → no apto: tatuaje', () => {
    expect(codes(base({ lastTattooOrPiercing: monthsAgo(11) }))).toEqual(['tatuaje']);
  });

  test('CE-08: tatuaje hace 12 meses → apto (supuesto O-03)', () => {
    expect(checkEligibility(base({ lastTattooOrPiercing: monthsAgo(12) }), fixedClock).eligible).toBe(true);
  });

  test('CE-09: cirugía hace 5 meses → no apto: cirugía', () => {
    expect(codes(base({ lastSurgery: monthsAgo(5) }))).toEqual(['cirugia']);
  });

  test('CE-10: cirugía hace 6 meses → apto (supuesto O-03)', () => {
    expect(checkEligibility(base({ lastSurgery: monthsAgo(6) }), fixedClock).eligible).toBe(true);
  });

  test('CE-11: edad 17, 45 kg y tatuaje reciente → no apto con los 3 motivos', () => {
    const result = checkEligibility(
      base({ birthDate: yearsAgo(17), weightKg: 45, lastTattooOrPiercing: monthsAgo(1) }),
      fixedClock,
    );
    expect(result.eligible).toBe(false);
    expect(result.reasons.map((r) => r.code).sort()).toEqual(['edad', 'peso', 'tatuaje']);
  });
});

describe('Elegibilidad: controles adicionales (fuera de los 22 casos)', () => {
  test('un día antes de cumplir 18 años → no apto', () => {
    const birth = addDays(yearsAgo(18), 1);
    expect(codes(base({ birthDate: birth }))).toEqual(['edad']);
  });

  test('periodo entre donaciones (O-04, provisional 90 días): 89 días → no apto, 90 → apto', () => {
    expect(codes(base({ lastDonation: addDays(TODAY, -89) }))).toEqual(['intervalo']);
    expect(checkEligibility(base({ lastDonation: addDays(TODAY, -90) }), fixedClock).eligible).toBe(true);
  });

  test('si solo hay motivos de espera, informa la fecha en que vuelve a ser apto', () => {
    const result = checkEligibility(base({ lastSurgery: monthsAgo(5) }), fixedClock);
    expect(result.nextEligibleDate).toEqual(addMonths(monthsAgo(5), 6));
  });

  test('los límites son configurables (O-05)', () => {
    const rules = {
      minAge: 18,
      maxAge: 65,
      minWeightKgExclusive: 50,
      tattooWaitMonths: 4,
      surgeryWaitMonths: 6,
      donationIntervalDays: 90,
    };
    expect(checkEligibility(base({ lastTattooOrPiercing: monthsAgo(5) }), fixedClock, rules).eligible).toBe(true);
  });
});
