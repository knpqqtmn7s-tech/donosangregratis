import {
  BLOOD_TYPES,
  canDonate,
  compatibleDonorsFor,
  InvalidBloodTypeError,
} from '../src/domain/bloodTypes';

describe('Compatibilidad de tipos de sangre (CT)', () => {
  test('CT-01: O- dona a AB+ → compatible', () => {
    expect(canDonate('O-', 'AB+')).toBe(true);
  });

  test('CT-02: AB+ dona a O- → no compatible', () => {
    expect(canDonate('AB+', 'O-')).toBe(false);
  });

  test('CT-03: A+ dona a A- (falla el Rh) → no compatible', () => {
    expect(canDonate('A+', 'A-')).toBe(false);
  });

  test('CT-04: B+ dona a B+ (mismo tipo) → compatible', () => {
    expect(canDonate('B+', 'B+')).toBe(true);
  });

  test('CT-05: O+ dona a O- → no compatible', () => {
    expect(canDonate('O+', 'O-')).toBe(false);
  });

  test('CT-06: paciente O- → solo O-', () => {
    expect(compatibleDonorsFor('O-')).toEqual(['O-']);
  });

  test('CT-07: paciente AB+ → los 8 tipos', () => {
    expect(compatibleDonorsFor('AB+')).toHaveLength(8);
    expect([...compatibleDonorsFor('AB+')].sort()).toEqual([...BLOOD_TYPES].sort());
  });

  test('CT-08: tipo inválido («C+») → lanza error, no responde sí ni no', () => {
    expect(() => canDonate('C+', 'A+')).toThrow(InvalidBloodTypeError);
    expect(() => canDonate('A+', 'C+')).toThrow(InvalidBloodTypeError);
    expect(() => compatibleDonorsFor('C+')).toThrow(InvalidBloodTypeError);
  });
});

describe('Compatibilidad: controles adicionales (fuera de los 22 casos)', () => {
  test('control cruzado: la tabla ABO/Rh suma 27 pares compatibles', () => {
    const total = BLOOD_TYPES.reduce((acc, p) => acc + compatibleDonorsFor(p).length, 0);
    expect(total).toBe(27);
  });

  test('acepta minúsculas y espacios', () => {
    expect(canDonate(' o- ', 'ab+')).toBe(true);
  });
});
